import { createContext } from 'react';
import type { CartFeedback, CartItem } from '../types/Cart';
import type { Product } from '../types/Product';

export interface CartContextValue {
  items: readonly CartItem[];
  totalItems: number;
  totalPrice: number;
  isOpen: boolean;
  feedback: CartFeedback | null;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  dismissFeedback: () => void;
  undoFeedback: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);
