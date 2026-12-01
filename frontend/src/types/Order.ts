export interface OrderItem {
  productName: string;
  quantity: number;
  unitPriceCents: number;
}

export interface PendingOrder {
  _id: string;
  createdAt: string;
  date: string;
  items: OrderItem[];
  totalCents: number;
}
