import axios from 'axios';
import type { CreateSaleInput, Sale, SalePayment, SalesPage, SaleStatus } from '../types/Sale';
import { api, getApiErrorMessage } from './api';

export const listSales = async (
  { status, ...filters }: { buyer?: string; status?: SaleStatus[]; from?: string; to?: string; page: number },
  signal?: AbortSignal,
): Promise<SalesPage> => {
  const params = { ...filters, status: status?.join(',') || undefined };
  const { data } = await api.get<SalesPage>('/admin/sales', { params, signal });
  return data;
};

export const getSale = async (id: string, signal?: AbortSignal): Promise<Sale> => {
  const { data } = await api.get<Sale>(`/admin/sales/${id}`, { signal });
  return data;
};

export const createSale = async (input: CreateSaleInput): Promise<Sale> => {
  const { data } = await api.post<Sale>('/admin/sales', input);
  return data;
};

export const addSalePayment = async (id: string, payment: SalePayment): Promise<Sale> => {
  const { data } = await api.post<Sale>(`/admin/sales/${id}/payments`, payment);
  return data;
};

export const isSaleBalanceConflict = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 409;

export const getSalesErrorMessage = (error: unknown, fallback: string): string => {
  if (isSaleBalanceConflict(error)) return 'O recebimento excede o saldo da venda.';
  if (axios.isAxiosError(error) && error.response?.status === 404) return 'Venda não encontrada.';
  return getApiErrorMessage(error, fallback);
};
