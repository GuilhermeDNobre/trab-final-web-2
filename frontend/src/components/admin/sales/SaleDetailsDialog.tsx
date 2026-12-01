import { useEffect, useState, type FormEvent } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  LinearProgress, Stack, Typography,
} from '@mui/material';
import { addSalePayment, getSale, getSalesErrorMessage, isSaleBalanceConflict } from '../../../services/salesService';
import type { Sale } from '../../../types/Sale';
import { formatCents, formatSaleDate, newPaymentDraft, PAYMENT_METHOD_LABELS, validatePayment } from '../../../utils/sales';
import { SalePaymentFields } from './SalePaymentFields';
import { SaleStatusChip } from './SaleStatusChip';

interface SaleDetailsDialogProps {
  saleId: string;
  onClose: () => void;
  onPaymentRecorded: () => void;
  onBalanceRefreshed: () => void;
}

export const SaleDetailsDialog = ({ saleId, onClose, onPaymentRecorded, onBalanceRefreshed }: SaleDetailsDialogProps) => {
  const [sale, setSale] = useState<Sale | null>(null);
  const [reload, setReload] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [payment, setPayment] = useState(() => newPaymentDraft());
  const [paymentError, setPaymentError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getSale(saleId, controller.signal).then(
      (result) => { if (!controller.signal.aborted) setSale(result); },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(getSalesErrorMessage(error, 'Não foi possível carregar a venda.'));
        }
      },
    );
    return () => controller.abort();
  }, [saleId, reload]);

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sale || saving) return;
    const input = validatePayment(payment, sale.date, sale.balanceCents);
    if (typeof input === 'string') return setPaymentError(input);

    setPaymentError('');
    setSaving(true);
    try {
      setSale(await addSalePayment(saleId, input));
      setPayment(newPaymentDraft());
      onPaymentRecorded();
    } catch (error) {
      setPaymentError(getSalesErrorMessage(error, 'Não foi possível registrar o recebimento.'));
      if (isSaleBalanceConflict(error)) {
        setSale(null);
        setReload((previous) => previous + 1);
        onBalanceRefreshed();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" aria-labelledby="sale-details-title">
      <DialogTitle id="sale-details-title">Detalhes da venda</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          {loadError && (
            <Alert severity="error" action={<Button color="inherit" onClick={() => {
              setLoadError('');
              setReload((previous) => previous + 1);
            }}>Tentar novamente</Button>}>
              {loadError}
            </Alert>
          )}
          {!sale && !loadError && <LinearProgress aria-label="Carregando venda" />}
          {paymentError && <Alert severity="error">{paymentError}</Alert>}
          {sale && (
            <>
              <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <Typography variant="h6">{sale.buyer}</Typography>
                  <Typography variant="body2" color="text.secondary">Venda em {formatSaleDate(sale.date)}</Typography>
                </Box>
                <SaleStatusChip status={sale.status} />
              </Stack>
              <Box>
                <Typography variant="subtitle2">Produtos</Typography>
                <Box component="ul" sx={{ m: 0, pl: 3, overflowWrap: 'anywhere' }}>
                  {sale.items.map(({ productName, quantity, unitPriceCents }, index) => (
                    <Typography component="li" variant="body2" key={index}>
                      {quantity} × {productName}
                      {unitPriceCents !== undefined && ` (${formatCents(unitPriceCents)} cada)`}
                    </Typography>
                  ))}
                </Box>
              </Box>
              <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                {([
                  ['Total', sale.totalCents], ['Recebido', sale.paidCents], ['Saldo a receber', sale.balanceCents],
                ] as const).map(([label, cents]) => (
                  <Box key={label}>
                    <Typography variant="caption" color="text.secondary">{label}</Typography>
                    <Typography variant="subtitle2">{formatCents(cents)}</Typography>
                  </Box>
                ))}
              </Stack>
              <Divider />
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Histórico de recebimentos</Typography>
                {sale.payments.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">Nenhum recebimento registrado.</Typography>
                ) : (
                  <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                    {[...sale.payments].reverse().map(({ date, method, amountCents }, index) => (
                      <Stack component="li" key={index} direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
                        <Typography variant="body2">{formatSaleDate(date)} · {PAYMENT_METHOD_LABELS[method]}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatCents(amountCents)}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </Box>
              {sale.balanceCents > 0 && (
                <Box component="form" onSubmit={(event) => void submitPayment(event)}>
                  <Stack spacing={2}>
                    <Typography variant="subtitle2">Novo recebimento</Typography>
                    <SalePaymentFields value={payment} onChange={setPayment} saleDate={sale.date} balanceCents={sale.balanceCents} disabled={saving} />
                    <Button variant="contained" type="submit" loading={saving} sx={{ alignSelf: 'flex-end' }}>
                      Registrar recebimento
                    </Button>
                  </Stack>
                </Box>
              )}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
};
