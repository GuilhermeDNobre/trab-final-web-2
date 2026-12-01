import type { CartItem } from '../types/Cart';
import type { PendingOrder } from '../types/Order';
import type { CreateSaleInput, Sale } from '../types/Sale';
import { api } from './api';

// Best effort: the customer goes to WhatsApp even if this request fails
export const recordCheckout = (items: readonly CartItem[]): void => {
  void api
    .post('/orders', { items: items.map(({ product, quantity }) => ({ productId: product._id, quantity })) })
    .catch((error: unknown) => console.warn('Could not record the order', error));
};

export const listPendingOrders = async (signal?: AbortSignal): Promise<PendingOrder[]> => {
  const { data } = await api.get<PendingOrder[]>('/admin/orders', { signal });
  return data;
};

export const confirmOrder = async (id: string, input: CreateSaleInput): Promise<Sale> => {
  const { data } = await api.post<Sale>(`/admin/orders/${id}/confirm`, input);
  return data;
};

export const discardOrder = async (id: string): Promise<void> => {
  await api.post(`/admin/orders/${id}/discard`);
};
