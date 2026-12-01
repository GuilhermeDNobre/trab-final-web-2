import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, QueryFilter, Types } from 'mongoose';
import { toStoreDate } from '../common/store-date.js';
import type { AddSalePaymentDto, CreateSaleDto, ListSalesQueryDto } from './dto/sale.dto.js';
import { SALES_PAGE_SIZE, type SaleStatus } from './sale.constants.js';
import { Sale } from './sale.schema.js';

const STATUS_FILTERS: Record<SaleStatus, QueryFilter<Sale>> = {
  pending: { paidCents: 0 },
  partial: { paidCents: { $gt: 0 }, $expr: { $lt: ['$paidCents', '$totalCents'] } },
  paid: { $expr: { $eq: ['$paidCents', '$totalCents'] } },
};

const normalizeBuyer = (value: string) =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

type SummarySource = Pick<Sale, 'date' | 'buyer' | 'items' | 'totalCents' | 'paidCents'> & {
  _id: Types.ObjectId;
};

function summarizeSale({ _id, date, buyer, items, totalCents, paidCents }: SummarySource) {
  const balanceCents = totalCents - paidCents;
  const status: SaleStatus = paidCents === 0 ? 'pending' : balanceCents === 0 ? 'paid' : 'partial';
  return { _id, date, buyer, items, totalCents, paidCents, balanceCents, status };
}

function saleDetail(sale: SummarySource & Pick<Sale, 'payments'>) {
  return { ...summarizeSale(sale), payments: sale.payments };
}

@Injectable()
export class SalesService {
  constructor(@InjectModel(Sale.name) private readonly saleModel: Model<Sale>) {}

  async list({ buyer, status, from, to, page = 1 }: ListSalesQueryDto) {
    const filter: QueryFilter<Sale> = {};
    const search = buyer && normalizeBuyer(buyer);
    if (search) {
      filter.buyerSearch = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') };
    }
    if (status?.length) filter.$or = status.map((value) => STATUS_FILTERS[value]);
    if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };

    const [sales, total] = await Promise.all([
      this.saleModel.find(filter)
        .select('date buyer items totalCents paidCents')
        .sort({ date: -1, _id: -1 })
        .skip((page - 1) * SALES_PAGE_SIZE)
        .limit(SALES_PAGE_SIZE)
        .lean(),
      this.saleModel.countDocuments(filter),
    ]);
    return { sales: sales.map(summarizeSale), total, page, pageSize: SALES_PAGE_SIZE };
  }

  async findOne(id: string) {
    const sale = await this.saleModel.findById(id).lean();
    if (!sale) throw new NotFoundException('Venda não encontrada.');
    return saleDetail(sale);
  }

  async create({ date, buyer, items, totalCents, payment }: CreateSaleDto) {
    const today = toStoreDate(new Date());
    if (date > today) throw new BadRequestException('A data da venda não pode estar no futuro.');
    if (payment && (payment.date < date || payment.date > today)) {
      throw new BadRequestException('A data do recebimento deve estar entre a venda e hoje.');
    }
    if (payment && payment.amountCents > totalCents) {
      throw new ConflictException('O recebimento excede o saldo da venda.');
    }

    const sale = await this.saleModel.create({
      date, buyer, buyerSearch: normalizeBuyer(buyer), items, totalCents,
      paidCents: payment?.amountCents ?? 0,
      payments: payment ? [payment] : [],
    });
    return saleDetail(sale);
  }

  async addPayment(id: string, payment: AddSalePaymentDto) {
    if (payment.date > toStoreDate(new Date())) {
      throw new BadRequestException('A data do recebimento não pode estar no futuro.');
    }

    // Check the remaining balance in the same document update that records the payment.
    const updated = await this.saleModel.findOneAndUpdate(
      {
        _id: id,
        date: { $lte: payment.date },
        $expr: { $lte: [payment.amountCents, { $subtract: ['$totalCents', '$paidCents'] }] },
      },
      { $push: { payments: payment }, $inc: { paidCents: payment.amountCents } },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    if (updated) return saleDetail(updated);

    const sale = await this.saleModel.findById(id).select('date').lean();
    if (!sale) throw new NotFoundException('Venda não encontrada.');
    if (payment.date < sale.date) {
      throw new BadRequestException('A data do recebimento não pode ser anterior à venda.');
    }
    throw new ConflictException('O recebimento excede o saldo da venda.');
  }
}
