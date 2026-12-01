import type { FinanceSummary } from '../types/Finance';
import { api } from './api';

export const getFinanceSummary = async (from: string, to: string, signal?: AbortSignal): Promise<FinanceSummary> => {
  const { data } = await api.get<FinanceSummary>('/admin/finance', { params: { from, to }, signal });
  return data;
};
