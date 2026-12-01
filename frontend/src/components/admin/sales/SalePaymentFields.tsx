import { Chip, MenuItem, Stack, TextField } from '@mui/material';
import type { PaymentMethod } from '../../../types/Sale';
import { formatCents, MAX_SALE_AMOUNT_CENTS, PAYMENT_METHOD_LABELS, todayAtStore, type PaymentDraft } from '../../../utils/sales';
import { MoneyAmountField } from '../MoneyAmountField';

interface SalePaymentFieldsProps {
  value: PaymentDraft;
  onChange: (payment: PaymentDraft) => void;
  saleDate: string;
  // Amount still to be received; null while the sale has no total
  balanceCents: number | null;
  disabled: boolean;
}

export const SalePaymentFields = ({ value, onChange, saleDate, balanceCents, disabled }: SalePaymentFieldsProps) => {
  const shortcuts = balanceCents
    ? [
      { label: 'Quitar tudo', cents: balanceCents },
      { label: 'Receber metade', cents: Math.ceil(balanceCents / 2) },
    ]
    : [];

  return (
    <Stack spacing={2}>
      {shortcuts.length > 0 && (
        <Stack direction="row" role="group" aria-label="Preencher valor recebido" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {shortcuts.map(({ label, cents }) => (
            <Chip
              key={label}
              label={`${label} · ${formatCents(cents)}`}
              color="primary"
              variant={value.amountCents === cents ? 'filled' : 'outlined'}
              aria-pressed={value.amountCents === cents}
              disabled={disabled}
              onClick={() => onChange({ ...value, amountCents: cents })}
            />
          ))}
        </Stack>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <MoneyAmountField
          disabled={disabled}
          label="Valor recebido"
          cents={value.amountCents}
          maxCents={MAX_SALE_AMOUNT_CENTS}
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
    </Stack>
  );
};
