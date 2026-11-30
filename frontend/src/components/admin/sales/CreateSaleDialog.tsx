import { useEffect, useState, type FormEvent } from 'react';
import {
  Alert, Autocomplete, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, IconButton, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { listAdminProducts } from '../../../services/productsService';
import { createSale, getSalesErrorMessage } from '../../../services/salesService';
import type { Sale } from '../../../types/Sale';
import { MAX_ITEM_QUANTITY, MAX_SALE_ITEMS, newPaymentDraft, parseCents, todayAtStore, validatePayment } from '../../../utils/sales';
import { SalePaymentFields } from './SalePaymentFields';

interface ItemDraft {
  id: number;
  productName: string;
  quantity: string;
}

interface CreateSaleDialogProps {
  onClose: () => void;
  onCreated: (sale: Sale) => void;
}

export const CreateSaleDialog = ({ onClose, onCreated }: CreateSaleDialogProps) => {
  const [buyer, setBuyer] = useState('');
  const [date, setDate] = useState(todayAtStore);
  const [items, setItems] = useState<ItemDraft[]>([{ id: 1, productName: '', quantity: '1' }]);
  const [total, setTotal] = useState('');
  const [hasPayment, setHasPayment] = useState(false);
  const [payment, setPayment] = useState(() => newPaymentDraft());
  const [products, setProducts] = useState<string[]>([]);
  const [catalogError, setCatalogError] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void listAdminProducts().then(
      (result) => { if (active) setProducts([...new Set(result.map(({ name }) => name))]); },
      () => { if (active) setCatalogError(true); },
    );
    return () => { active = false; };
  }, []);

  const updateItem = (id: number, patch: Partial<Omit<ItemDraft, 'id'>>) => {
    setItems((previous) => previous.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const totalCents = parseCents(total);
    const saleItems = items.map(({ productName, quantity }) => ({
      productName: productName.trim(), quantity: Number(quantity),
    }));
    if (!buyer.trim()) return setError('Informe o nome do comprador.');
    if (!date || date > todayAtStore()) return setError('Informe uma data de venda válida.');
    if (totalCents === null) return setError('Informe um valor total maior que zero (ex.: 85,00).');
    if (saleItems.some(({ productName, quantity }) =>
      !productName || productName.length > 120 || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY)) {
      return setError('Informe um nome e uma quantidade inteira válida para cada produto.');
    }
    const initialPayment = hasPayment ? validatePayment(payment, date, totalCents) : undefined;
    if (typeof initialPayment === 'string') return setError(initialPayment);

    setError('');
    setSaving(true);
    try {
      const sale = await createSale({ date, buyer: buyer.trim(), items: saleItems, totalCents, payment: initialPayment });
      onCreated(sale);
    } catch (failure) {
      setError(getSalesErrorMessage(failure, 'Não foi possível registrar a venda. Verifique os dados e tente novamente.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" aria-labelledby="new-sale-title">
      <Box component="form" onSubmit={(event) => void submit(event)} sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <DialogTitle id="new-sale-title">Nova venda</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Data da venda" type="date" required disabled={saving}
                value={date}
                onChange={(event) => {
                  const nextDate = event.target.value;
                  setDate(nextDate);
                  if (payment.date === date || payment.date < nextDate) {
                    setPayment((previous) => ({ ...previous, date: nextDate }));
                  }
                }}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayAtStore() } }}
              />
              <TextField
                label="Comprador" required fullWidth disabled={saving} value={buyer}
                onChange={(event) => setBuyer(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 120 } }}
              />
            </Stack>

            <Typography variant="subtitle2">Itens da venda</Typography>
            {catalogError && <Alert severity="info">O catálogo está indisponível. Você pode digitar os produtos.</Alert>}
            {items.map((item, index) => (
              <Stack key={item.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Autocomplete
                  freeSolo fullWidth disabled={saving}
                  options={products}
                  inputValue={item.productName}
                  onInputChange={(_, value) => updateItem(item.id, { productName: value })}
                  renderInput={(params) => <TextField {...params} required label={`Produto ${index + 1}`} placeholder="Buscar ou digitar" />}
                />
                <TextField
                  label="Qtd." type="number" required disabled={saving} value={item.quantity}
                  onChange={(event) => updateItem(item.id, { quantity: event.target.value })}
                  slotProps={{ htmlInput: { min: 1, max: MAX_ITEM_QUANTITY, step: 1, 'aria-label': `Quantidade do produto ${index + 1}` } }}
                  sx={{ width: { xs: 78, sm: 96 }, flexShrink: 0 }}
                />
                {items.length > 1 && (
                  <IconButton
                    aria-label={`Remover produto ${index + 1}`} disabled={saving}
                    onClick={() => setItems((previous) => previous.filter(({ id }) => id !== item.id))}
                  >
                    <CloseIcon />
                  </IconButton>
                )}
              </Stack>
            ))}
            <Button
              startIcon={<AddIcon />} sx={{ alignSelf: 'flex-start' }}
              disabled={saving || items.length >= MAX_SALE_ITEMS}
              onClick={() => setItems((previous) => [
                ...previous, { id: (previous.at(-1)?.id ?? 0) + 1, productName: '', quantity: '1' },
              ])}
            >
              Adicionar produto
            </Button>

            <TextField
              label="Valor total cobrado (R$)" placeholder="85,00" required disabled={saving}
              value={total} onChange={(event) => setTotal(event.target.value)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
            <FormControlLabel
              control={<Checkbox checked={hasPayment} onChange={(_, checked) => setHasPayment(checked)} disabled={saving} />}
              label="Registrar um recebimento agora"
            />
            {hasPayment ? (
              <SalePaymentFields value={payment} onChange={setPayment} saleDate={date} disabled={saving} />
            ) : (
              <Typography variant="body2" color="text.secondary">A venda ficará pendente até o recebimento.</Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="contained" type="submit" loading={saving}>Salvar venda</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
