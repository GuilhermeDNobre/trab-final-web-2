import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { MAX_AMOUNT_CENTS, MAX_ITEM_QUANTITY } from '../sales/sale.constants.js';

export const ORDER_STATUSES = ['pending', 'confirmed', 'discarded'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

@Schema({ _id: false })
class OrderItem {
  @Prop({ type: String, required: true, maxlength: 120 })
  productName: string;

  @Prop({ type: Number, required: true, min: 1, max: MAX_ITEM_QUANTITY })
  quantity: number;

  @Prop({ type: Number, required: true, min: 0, max: MAX_AMOUNT_CENTS })
  unitPriceCents: number;
}

// One record per checkout click. Records are never deleted so the click count stays correct.
@Schema({ timestamps: true })
export class Order {
  @Prop({ type: [SchemaFactory.createForClass(OrderItem)], required: true })
  items: OrderItem[];

  @Prop({ type: Number, required: true, min: 0, max: MAX_AMOUNT_CENTS })
  totalCents: number;

  @Prop({ type: String, enum: ORDER_STATUSES, default: 'pending' })
  status: OrderStatus;

  createdAt: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ createdAt: 1 });
