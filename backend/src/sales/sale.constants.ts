export const PAYMENT_METHODS = ['pix', 'cash', 'card', 'other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SALE_STATUSES = ['pending', 'partial', 'paid'] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const MAX_AMOUNT_CENTS = 999_999_999;
export const MAX_ITEM_QUANTITY = 99_999;
export const MAX_SALE_ITEMS = 50;
export const SALES_PAGE_SIZE = 20;
