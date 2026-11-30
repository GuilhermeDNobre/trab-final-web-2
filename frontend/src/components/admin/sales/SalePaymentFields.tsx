import { MenuItem, Stack, TextField } from '@mui/material';
import type { PaymentMethod } from '../../../types/Sale';
import { PAYMENT_METHOD_LABELS, todayAtStore, type PaymentDraft } from '../../../utils/sales';
import { SaleAmountField } from './SaleAmountField';

interface SalePaymentFieldsProps {
  value: PaymentDraft;
  onChange: (payment: PaymentDraft) => void;
  saleDate: string;
  disabled: boolean;
}

export const SalePaymentFields = ({ value, onChange, saleDate, disabled }: SalePaymentFieldsProps) => (
  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
    <SaleAmountField
      disabled={disabled}
      label="Valor recebido"
      cents={value.amountCents}
      onChange={(amountCents) => onChange({ ...value, amountCents })}
    />
    <TextField
      fullWidth required disabled={disabled}
      label="Data do recebimento"
      type="date"
      value={value.date}
      onChange={(event) => onChange({ ...value, date: event.target.value })}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: saleDate, max: todayAtStore() } }}
    />
    <TextField
      fullWidth select required disabled={disabled}
      label="Forma de pagamento"
      value={value.method}
      onChange={(event) => onChange({ ...value, method: event.target.value as PaymentMethod })}
    >
      {Object.entries(PAYMENT_METHOD_LABELS).map(([method, label]) => (
        <MenuItem key={method} value={method}>{label}</MenuItem>
      ))}
    </TextField>
  </Stack>
);
