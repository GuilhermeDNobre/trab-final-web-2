import { InputAdornment, TextField } from '@mui/material';

const formatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MAX_AMOUNT_CENTS = 999_999_999;

interface SaleAmountFieldProps {
  label: string;
  cents: number | null;
  onChange: (cents: number | null) => void;
  disabled: boolean;
}

export const SaleAmountField = ({ label, cents, onChange, disabled }: SaleAmountFieldProps) => (
  <TextField
    fullWidth
    required
    disabled={disabled}
    label={label}
    placeholder="0,00"
    value={cents === null ? '' : formatter.format(cents / 100)}
    onChange={(event) => {
      const digits = event.target.value.replace(/\D/g, '');
      const amount = Number(digits);
      if (amount <= MAX_AMOUNT_CENTS) onChange(amount || null);
    }}
    slotProps={{
      htmlInput: { inputMode: 'numeric' },
      input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
    }}
  />
);
