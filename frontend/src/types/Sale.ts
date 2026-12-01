export type SaleStatus = 'pending' | 'partial' | 'paid';
export type PaymentMethod = 'pix' | 'cash' | 'card' | 'other';

export interface SaleItem {
  productName: string;
  quantity: number;
  unitPriceCents?: number;
}

export interface SalePayment {
  date: string;
  method: PaymentMethod;
  amountCents: number;
}

export interface CreateSaleInput {
  date: string;
  buyer: string;
  items: SaleItem[];
  totalCents: number;
  payment?: SalePayment;
}

export interface SaleSummary extends Omit<CreateSaleInput, 'payment'> {
  _id: string;
  paidCents: number;
  balanceCents: number;
  status: SaleStatus;
}

export interface Sale extends SaleSummary {
  payments: SalePayment[];
}

export interface SalesPage {
  sales: SaleSummary[];
  total: number;
  page: number;
  pageSize: number;
}
