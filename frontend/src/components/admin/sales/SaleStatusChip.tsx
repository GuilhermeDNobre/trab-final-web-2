import { Chip } from '@mui/material';
import type { SaleStatus } from '../../../types/Sale';
import { SALE_STATUS_LABELS } from '../../../utils/sales';

export const SaleStatusChip = ({ status }: { status: SaleStatus }) => (
  <Chip
    size="small"
    label={SALE_STATUS_LABELS[status]}
    color={status === 'paid' ? 'success' : status === 'partial' ? 'info' : 'warning'}
    variant="outlined"
  />
);
