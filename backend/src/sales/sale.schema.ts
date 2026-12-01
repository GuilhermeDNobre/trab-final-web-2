import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { MAX_AMOUNT_CENTS, MAX_ITEM_QUANTITY, PAYMENT_METHODS, type PaymentMethod } from './sale.constants.js';

@Schema({ _id: false })
class SaleItem {
  @Prop({ type: String, required: true, maxlength: 120 })
  productName: string;

  @Prop({ type: Number, required: true, min: 1, max: MAX_ITEM_QUANTITY })
  quantity: number;

  // Absent on older sales and on products typed outside the catalog
  @Prop({ type: Number, min: 0, max: MAX_AMOUNT_CENTS })
  unitPriceCents?: number;
}

@Schema({ _id: false })
class SalePayment {
  @Prop({ type: String, required: true })
  date: string;

  @Prop({ type: String, enum: PAYMENT_METHODS, required: true })
  method: PaymentMethod;

  @Prop({ type: Number, required: true, min: 1, max: MAX_AMOUNT_CENTS })
  amountCents: number;
}

@Schema({ timestamps: true })
export class Sale {
  @Prop({ type: String, required: true })
  date: string;

  @Prop({ type: String, required: true, maxlength: 120 })
  buyer: string;

  @Prop({ type: String })
  buyerSearch: string;

  @Prop({ type: [SchemaFactory.createForClass(SaleItem)], required: true })
  items: SaleItem[];

  @Prop({ type: Number, required: true, min: 1, max: MAX_AMOUNT_CENTS })
  totalCents: number;

  @Prop({ type: Number, required: true, min: 0, max: MAX_AMOUNT_CENTS })
  paidCents: number;

  @Prop({ type: [SchemaFactory.createForClass(SalePayment)], default: [] })
  payments: SalePayment[];
}

export const SaleSchema = SchemaFactory.createForClass(Sale);
SaleSchema.index({ date: -1, _id: -1 });
