export interface DailyAmounts {
  date: string;
  soldCents: number;
  receivedCents: number;
}

export interface FinanceSummary {
  salesCount: number;
  soldCents: number;
  receivedCents: number;
  openCents: number;
  orders: { clicks: number; confirmed: number; discarded: number; pending: number };
  daily: DailyAmounts[];
  topProducts: { productName: string; quantity: number }[];
}
