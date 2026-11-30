import { InputAdornment, TextField } from '@mui/material';

const formatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

interface MoneyAmountFieldProps {
  label: string;
  cents: number | null;
  onChange: (cents: number | null) => void;
  disabled: boolean;
  maxCents?: number;
  error?: boolean;
  helperText?: string;
}

export const MoneyAmountField = ({
  label, cents, onChange, disabled, maxCents = Number.MAX_SAFE_INTEGER, error, helperText,
}: MoneyAmountFieldProps) => (
  <TextField
    fullWidth
    required
    disabled={disabled}
    label={label}
    placeholder="0,00"
    error={error}
    helperText={helperText}
    value={cents === null ? '' : formatter.format(cents / 100)}
    onChange={(event) => {
      const digits = event.target.value.replace(/\D/g, '');
      const amount = Number(digits);
      if (amount <= maxCents) onChange(amount || null);
    }}
    slotProps={{
      htmlInput: { inputMode: 'numeric' },
      input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
    }}
  />
);
