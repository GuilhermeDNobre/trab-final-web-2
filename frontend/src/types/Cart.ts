import type { Product } from './Product';

export interface CartItem {
  product: Product;
  quantity: number;
}

export type CartFeedbackSeverity = 'success' | 'info' | 'warning';

export interface CartFeedback {
  id: number;
  message: string;
  severity: CartFeedbackSeverity;
  showViewCart?: boolean;
  undoItems?: readonly CartItem[];
}
