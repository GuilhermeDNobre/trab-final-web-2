import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { toStoreDate } from '../common/store-date.js';
import { Product } from '../products/schemas/product.schema.js';
import type { CreateSaleDto } from '../sales/dto/sale.dto.js';
import { MAX_AMOUNT_CENTS } from '../sales/sale.constants.js';
import { SalesService } from '../sales/sales.service.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import { Order, type OrderStatus } from './order.schema.js';

const MAX_PENDING_LISTED = 200;

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    private readonly salesService: SalesService,
  ) {}

  // Prices always come from the catalog, never from the client
  async create({ items }: CreateOrderDto): Promise<void> {
    const products = await this.productModel
      .find({ _id: { $in: items.map(({ productId }) => productId) } })
      .select('name price')
      .lean();
    const byId = new Map(products.map((product) => [String(product._id), product]));

    // A cart can still hold a product that was removed from the catalog
    const orderItems = items.flatMap(({ productId, quantity }) => {
      const product = byId.get(productId.toLowerCase());
      if (!product) return [];
      const unitPriceCents = Math.round(product.price * 100);
      return [{ productName: product.name.slice(0, 120), quantity, unitPriceCents }];
    });
    if (orderItems.length === 0) throw new BadRequestException('Nenhum produto válido no pedido.');

    const totalCents = orderItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
    if (totalCents > MAX_AMOUNT_CENTS) throw new BadRequestException('O total do pedido é alto demais.');

    await this.orderModel.create({ items: orderItems, totalCents });
  }

  async listPending() {
    const orders = await this.orderModel
      .find({ status: 'pending' })
      .sort({ createdAt: -1, _id: -1 })
      .limit(MAX_PENDING_LISTED)
      .lean();
    return orders.map(({ _id, createdAt, items, totalCents }) => ({
      _id,
      createdAt,
      date: toStoreDate(createdAt),
      items,
      totalCents,
    }));
  }

  async confirm(id: string, sale: CreateSaleDto) {
    // Claiming the order first keeps two requests from creating two sales
    await this.moveFromPending(id, 'confirmed');
    try {
      return await this.salesService.create(sale);
    } catch (error) {
      await this.orderModel.updateOne({ _id: id }, { status: 'pending' });
      throw error;
    }
  }

  async discard(id: string): Promise<void> {
    await this.moveFromPending(id, 'discarded');
  }

  private async moveFromPending(id: string, status: OrderStatus): Promise<void> {
    const { modifiedCount } = await this.orderModel.updateOne({ _id: id, status: 'pending' }, { status });
    if (modifiedCount) return;
    if (!(await this.orderModel.exists({ _id: id }))) {
      throw new NotFoundException('Pedido não encontrado.');
    }
    throw new ConflictException('Este pedido já foi confirmado ou descartado.');
  }
}
