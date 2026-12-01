import { useEffect, useState } from 'react';
import {
  Alert, Badge, Box, Button, LinearProgress, Pagination, Paper, Snackbar, Stack, ToggleButton, Typography,
} from '@mui/material';
import { AdminLayout } from '../components/admin/AdminLayout';
import { CreateSaleDialog } from '../components/admin/sales/CreateSaleDialog';
import { PendingOrders } from '../components/admin/sales/PendingOrders';
import { SaleDetailsDialog } from '../components/admin/sales/SaleDetailsDialog';
import { SalesList } from '../components/admin/sales/SalesList';
import { discardOrder, listPendingOrders } from '../services/ordersService';
import { getSalesErrorMessage, listSales } from '../services/salesService';
import type { PendingOrder } from '../types/Order';
import type { SalesPage, SaleStatus } from '../types/Sale';

const STATUS_BUTTONS: [SaleStatus, string][] = [['pending', 'Não pago'], ['partial', 'Parcial'], ['paid', 'Pago']];

export const AdminSales = () => {
  const [buyer, setBuyer] = useState('');
  const [statuses, setStatuses] = useState<SaleStatus[]>([]);
  const [showPending, setShowPending] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<SalesPage | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [orders, setOrders] = useState<PendingOrder[] | null>(null);
  const [ordersError, setOrdersError] = useState('');
  const [ordersReload, setOrdersReload] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [confirming, setConfirming] = useState<PendingOrder | null>(null);
  const [openSaleId, setOpenSaleId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ severity: 'success' | 'error'; text: string } | null>(null);

  // Pending orders are not sales yet, so they are listed on their own
  const showSales = !showPending || statuses.length > 0;

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void listSales({ buyer: buyer.trim() || undefined, status: statuses, page }, controller.signal).then(
        (data) => { if (!controller.signal.aborted) setResult(data); },
        (error: unknown) => {
          if (!controller.signal.aborted) setLoadError(getSalesErrorMessage(error, 'Não foi possível carregar as vendas.'));
        },
      );
    }, buyer ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [buyer, statuses, page, reload]);

  useEffect(() => {
    const controller = new AbortController();
    void listPendingOrders(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return;
        setOrders(data);
        setOrdersError('');
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setOrdersError(getSalesErrorMessage(error, 'Não foi possível carregar os pedidos pendentes.'));
        }
      },
    );
    return () => controller.abort();
  }, [ordersReload, showPending]);

  const resetListState = () => {
    setResult(null);
    setLoadError('');
  };

  const refreshList = () => {
    resetListState();
    setPage(1);
    setReload((previous) => previous + 1);
  };

  const refreshOrders = () => setOrdersReload((previous) => previous + 1);

  const toggleStatus = (status: SaleStatus) => {
    resetListState();
    setPage(1);
    setStatuses((previous) => previous.includes(status)
      ? previous.filter((value) => value !== status)
      : [...previous, status]);
  };

  const discard = async (order: PendingOrder) => {
    try {
      await discardOrder(order._id);
      setNotice({ severity: 'success', text: 'Pedido descartado.' });
    } catch (error) {
      setNotice({ severity: 'error', text: getSalesErrorMessage(error, 'Não foi possível descartar o pedido.') });
    }
    refreshOrders();
  };

  const filtering = Boolean(buyer.trim() || statuses.length);

  return (
    <AdminLayout
      searchTerm={buyer}
      searchLabel="Buscar por comprador"
      searchMaxLength={120}
      onSearchChange={(value) => { resetListState(); setBuyer(value); setPage(1); }}
      actionLabel="Nova venda"
      onActionClick={() => setShowCreate(true)}
    >
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Vendas</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Registre vendas e acompanhe o que já foi recebido e o que falta receber.
          </Typography>
        </Box>

        <Stack direction="row" role="group" aria-label="Filtrar vendas" sx={{ flexWrap: 'wrap', gap: 1.5, pt: 0.5 }}>
          {STATUS_BUTTONS.map(([value, label]) => (
            <ToggleButton
              key={value} size="small" color="primary" value={value}
              selected={statuses.includes(value)} onChange={() => toggleStatus(value)}
            >
              {label}
            </ToggleButton>
          ))}
          <Badge badgeContent={orders?.length ?? 0} color="warning">
            <ToggleButton
              size="small" color="primary" value="unconfirmed"
              selected={showPending} onChange={() => setShowPending((previous) => !previous)}
            >
              Pendente de confirmação
            </ToggleButton>
          </Badge>
        </Stack>

        {ordersError && (
          <Alert severity="error" action={<Button color="inherit" onClick={refreshOrders}>Tentar novamente</Button>}>
            {ordersError}
          </Alert>
        )}
        {showPending && !orders && !ordersError && <LinearProgress aria-label="Carregando pedidos" />}
        {showPending && orders && (
          <PendingOrders orders={orders} onConfirm={setConfirming} onDiscard={discard} />
        )}

        {showSales && (
          <>
            {showPending && <Typography variant="h6">Vendas confirmadas</Typography>}
            {!result && !loadError && <LinearProgress aria-label="Carregando vendas" />}
            {loadError && (
              <Alert severity="error" action={<Button color="inherit" onClick={refreshList}>Tentar novamente</Button>}>
                {loadError}
              </Alert>
            )}
            {result && (result.sales.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography>{filtering ? 'Nenhuma venda encontrada com esses filtros.' : 'Nenhuma venda registrada.'}</Typography>
                {!filtering && <Button onClick={() => setShowCreate(true)}>Registrar primeira venda</Button>}
              </Paper>
            ) : (
              <SalesList sales={result.sales} onOpen={setOpenSaleId} />
            ))}
            {result && result.total > result.pageSize && (
              <Pagination
                count={Math.ceil(result.total / result.pageSize)} page={result.page}
                onChange={(_, value) => { if (value !== page) { resetListState(); setPage(value); } }}
                getItemAriaLabel={(type, number) => type === 'page' ? `Página ${number}` : type === 'next' ? 'Próxima página' : 'Página anterior'}
                color="primary"
              />
            )}
          </>
        )}
      </Stack>

      {(showCreate || confirming) && (
        <CreateSaleDialog
          key={confirming?._id ?? 'new'}
          order={confirming ?? undefined}
          onClose={() => { setShowCreate(false); setConfirming(null); refreshOrders(); }}
          onCreated={(sale) => {
            setNotice({ severity: 'success', text: confirming ? 'Pedido confirmado.' : 'Venda registrada.' });
            setShowCreate(false);
            setConfirming(null);
            setOpenSaleId(sale._id);
            refreshList();
            refreshOrders();
          }}
        />
      )}
      {openSaleId && (
        <SaleDetailsDialog key={openSaleId} saleId={openSaleId} onClose={() => setOpenSaleId(null)}
          onPaymentRecorded={() => { setNotice({ severity: 'success', text: 'Recebimento registrado.' }); refreshList(); }}
          onBalanceRefreshed={refreshList}
        />
      )}
      <Snackbar open={Boolean(notice)} autoHideDuration={3500} onClose={() => setNotice(null)}>
        <Alert severity={notice?.severity ?? 'success'} variant="filled" onClose={() => setNotice(null)}>{notice?.text}</Alert>
      </Snackbar>
    </AdminLayout>
  );
};
