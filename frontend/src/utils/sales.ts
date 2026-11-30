import type { PaymentMethod, SalePayment, SaleStatus } from '../types/Sale';
import { formatPriceBRL } from './products';

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  pending: 'Pendente',
  partial: 'Parcialmente paga',
  paid: 'Paga',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  cash: 'Dinheiro',
  card: 'Cartão',
  other: 'Outro',
};

export const MAX_ITEM_QUANTITY = 99_999;
export const MAX_SALE_ITEMS = 50;

const storeDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza' });

export const todayAtStore = () => storeDate.format(new Date());
export const formatSaleDate = (date: string) => date.split('-').reverse().join('/');
export const formatCents = (cents: number) => formatPriceBRL(cents / 100);

export const parseCents = (value: string): number | null => {
  const parts = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(value.trim());
  if (!parts) return null;
  const cents = Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'));
  return cents > 0 ? cents : null;
};

export interface PaymentDraft {
  date: string;
  method: PaymentMethod | '';
  amount: string;
}

export const newPaymentDraft = (date = todayAtStore()): PaymentDraft => ({
  date, method: '', amount: '',
});

export function validatePayment(draft: PaymentDraft, saleDate: string, balance: number): SalePayment | string {
  const amountCents = parseCents(draft.amount);
  if (amountCents === null) return 'Informe um valor recebido maior que zero (ex.: 30,00).';
  if (amountCents > balance) return 'O recebimento excede o saldo da venda.';
  if (!draft.date || draft.date < saleDate || draft.date > todayAtStore()) {
    return 'A data do recebimento deve estar entre a data da venda e hoje.';
  }
  if (!draft.method) return 'Selecione a forma de pagamento.';
  return { amountCents, date: draft.date, method: draft.method };
}
