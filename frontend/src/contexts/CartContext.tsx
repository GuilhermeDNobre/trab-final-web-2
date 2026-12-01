import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CartFeedback, CartItem } from '../types/Cart';
import type { Product } from '../types/Product';
import {
  calculateCartItemsCount,
  calculateCartTotal,
  loadCartFromStorage,
  saveCartToStorage,
} from '../utils/cart';
import { CartContext, type CartContextValue } from './cartContextValue';

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => loadCartFromStorage());
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);

  const itemsRef = useRef<CartItem[]>(items);
  const feedbackIdRef = useRef(0);

  useEffect(() => {
    itemsRef.current = items;
    saveCartToStorage(items);
  }, [items]);

  const applyItems = useCallback((nextItems: CartItem[]) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
  }, []);

  const pushFeedback = useCallback((next: Omit<CartFeedback, 'id'>) => {
    feedbackIdRef.current += 1;
    setFeedback({ ...next, id: feedbackIdRef.current });
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const addItem = (product: Product) => {
      if (product.status !== 'available') return;

      const currentItems = itemsRef.current;
      const existing = currentItems.find((item) => item.product._id === product._id);
      const nextQuantity = existing ? existing.quantity + 1 : 1;

      const nextItems = existing
        ? currentItems.map((item) =>
            item.product._id === product._id
              ? { ...item, quantity: nextQuantity }
              : item,
          )
        : [...currentItems, { product, quantity: 1 }];

      applyItems(nextItems);

      if (!isOpen) {
        pushFeedback({
          message:
            nextQuantity === 1
              ? `${product.name} adicionado ao carrinho`
              : `${product.name} (${nextQuantity} no carrinho)`,
          severity: 'success',
          showViewCart: true,
        });
      }
    };

    const removeItem = (productId: string) => {
      const currentItems = itemsRef.current;
      const target = currentItems.find((item) => item.product._id === productId);
      if (!target) return;

      const nextItems = currentItems.filter((item) => item.product._id !== productId);
      applyItems(nextItems);

      pushFeedback({
        message: `${target.product.name} removido do carrinho`,
        severity: 'info',
        undoItems: currentItems,
      });
    };

    const updateQuantity = (productId: string, quantity: number) => {
      const currentItems = itemsRef.current;
      const target = currentItems.find((item) => item.product._id === productId);
      if (!target) return;

      if (quantity <= 0) {
        removeItem(productId);
        return;
      }

      const nextItems = currentItems.map((item) =>
        item.product._id === productId ? { ...item, quantity } : item,
      );
      applyItems(nextItems);

      if (!isOpen && quantity !== target.quantity) {
        pushFeedback({
          message: `${target.product.name} (${quantity} no carrinho)`,
          severity: quantity > target.quantity ? 'success' : 'info',
          showViewCart: true,
        });
      }
    };

    const clearCart = () => {
      const currentItems = itemsRef.current;
      if (currentItems.length === 0) return;

      applyItems([]);
      pushFeedback({
        message: 'Carrinho limpo',
        severity: 'info',
        undoItems: currentItems,
      });
    };

    const dismissFeedback = () => setFeedback(null);

    const undoFeedback = () => {
      if (!feedback?.undoItems) return;
      applyItems([...feedback.undoItems]);
      setFeedback(null);
    };

    return {
      items,
      totalItems: calculateCartItemsCount(items),
      totalPrice: calculateCartTotal(items),
      isOpen,
      feedback,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      dismissFeedback,
      undoFeedback,
    };
  }, [items, isOpen, feedback, applyItems, pushFeedback]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
