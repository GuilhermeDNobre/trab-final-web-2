import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Order, type OrderStatus } from '../orders/order.schema.js';
import { Sale } from '../sales/sale.schema.js';
import type { FinanceQueryDto } from './finance-query.dto.js';

const MAX_PERIOD_DAYS = 366;
const TOP_PRODUCTS = 10;
const DAY_MS = 86_400_000;

export interface DailyAmounts {
  date: string;
  soldCents: number;
  receivedCents: number;
}

@Injectable()
export class FinanceService {
  constructor(
    @InjectModel(Sale.name) private readonly saleModel: Model<Sale>,
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
  ) {}

  async summary({ from, to }: FinanceQueryDto) {
    const days = (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
    if (days < 1) throw new BadRequestException('A data inicial deve ser anterior à data final.');
    if (days > MAX_PERIOD_DAYS) throw new BadRequestException('Escolha um período de até um ano.');

    const range = { $gte: from, $lte: to };
    const inPeriod = (date: string) => date >= from && date <= to;
    // The store is at UTC-3 all year
    const createdAt = {
      $gte: new Date(`${from}T00:00:00-03:00`),
      $lte: new Date(`${to}T23:59:59.999-03:00`),
    };

    const [sales, orderCounts] = await Promise.all([
      // Payments made in the period count even when the sale is older
      this.saleModel
        .find({ $or: [{ date: range }, { 'payments.date': range }] })
        .select('date items totalCents paidCents payments')
        .lean(),
      this.orderModel.aggregate<{ _id: OrderStatus; count: number }>([
        { $match: { createdAt } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const daily = new Map<string, DailyAmounts>();
    const day = (date: string) => {
      const entry = daily.get(date) ?? { date, soldCents: 0, receivedCents: 0 };
      daily.set(date, entry);
      return entry;
    };
    const quantities = new Map<string, number>();
    let salesCount = 0;
    let soldCents = 0;
    let receivedCents = 0;
    let openCents = 0;

    for (const sale of sales) {
      for (const payment of sale.payments) {
        if (!inPeriod(payment.date)) continue;
        receivedCents += payment.amountCents;
        day(payment.date).receivedCents += payment.amountCents;
      }
      if (!inPeriod(sale.date)) continue;
      salesCount += 1;
      soldCents += sale.totalCents;
      openCents += sale.totalCents - sale.paidCents;
      day(sale.date).soldCents += sale.totalCents;
      for (const { productName, quantity } of sale.items) {
        quantities.set(productName, (quantities.get(productName) ?? 0) + quantity);
      }
    }

    const orders = { clicks: 0, confirmed: 0, discarded: 0, pending: 0 };
    for (const { _id, count } of orderCounts) {
      orders[_id] = count;
      orders.clicks += count;
    }

    return {
      salesCount,
      soldCents,
      receivedCents,
      openCents,
      orders,
      daily: [...daily.values()].sort((a, b) => a.date.localeCompare(b.date)),
      topProducts: [...quantities]
        .map(([productName, quantity]) => ({ productName, quantity }))
        .sort((a, b) => b.quantity - a.quantity || a.productName.localeCompare(b.productName))
        .slice(0, TOP_PRODUCTS),
    };
  }
}
