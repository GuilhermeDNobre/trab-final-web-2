import { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Stack, Typography,
} from '@mui/material';
import type { PendingOrder } from '../../../types/Order';
import { formatCents, formatOrderMoment } from '../../../utils/sales';

interface PendingOrdersProps {
  orders: PendingOrder[];
  onConfirm: (order: PendingOrder) => void;
  onDiscard: (order: PendingOrder) => Promise<void>;
}

export const PendingOrders = ({ orders, onConfirm, onDiscard }: PendingOrdersProps) => {
  const [discarding, setDiscarding] = useState<PendingOrder | null>(null);
  const [saving, setSaving] = useState(false);

  const discard = async () => {
    if (!discarding) return;
    setSaving(true);
    await onDiscard(discarding);
    setSaving(false);
    setDiscarding(null);
  };

  return (
    <Box component="section" aria-labelledby="pending-orders-title">
      <Typography id="pending-orders-title" variant="h6" sx={{ mb: 1.5 }}>Aguardando confirmação</Typography>
      {orders.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography>Nenhum pedido aguardando confirmação.</Typography>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {orders.map((order) => (
            <Paper key={order._id} variant="outlined" sx={{ p: 2, borderLeft: 4, borderLeftColor: 'warning.main' }}>
              <Stack spacing={1}>
                <Typography variant="caption" color="text.secondary">
                  Enviado ao WhatsApp em {formatOrderMoment(order.createdAt)}
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 3, overflowWrap: 'anywhere' }}>
                  {order.items.map(({ productName, quantity, unitPriceCents }, index) => (
                    <Typography component="li" variant="body2" key={index}>
                      {quantity} × {productName} — {formatCents(unitPriceCents * quantity)}
                    </Typography>
                  ))}
                </Box>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Total: {formatCents(order.totalCents)}</Typography>
                  <Stack direction="row" spacing={1}>
                    <Button color="inherit" onClick={() => setDiscarding(order)}>Descartar</Button>
                    <Button variant="contained" onClick={() => onConfirm(order)}>Confirmar</Button>
                  </Stack>
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      <Dialog open={Boolean(discarding)} onClose={saving ? undefined : () => setDiscarding(null)}>
        <DialogTitle>Descartar pedido?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Ele sai desta lista e não vira venda. O clique continua contando no financeiro.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDiscarding(null)} disabled={saving}>Cancelar</Button>
          <Button color="error" variant="contained" loading={saving} onClick={() => void discard()}>Descartar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
