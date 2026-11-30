import { useEffect, useState } from 'react';
import { Alert, Box, Button, LinearProgress, MenuItem, Pagination, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { AdminLayout } from '../components/admin/AdminLayout';
import { CreateSaleDialog } from '../components/admin/sales/CreateSaleDialog';
import { SaleDetailsDialog } from '../components/admin/sales/SaleDetailsDialog';
import { SalesList } from '../components/admin/sales/SalesList';
import { getSalesErrorMessage, listSales } from '../services/salesService';
import type { SalesPage, SaleStatus } from '../types/Sale';
import { SALE_STATUS_LABELS } from '../utils/sales';

export const AdminSales = () => {
  const [buyer, setBuyer] = useState('');
  const [status, setStatus] = useState<SaleStatus | ''>('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<SalesPage | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [openSaleId, setOpenSaleId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void listSales({ buyer: buyer.trim() || undefined, status: status || undefined, page }, controller.signal).then(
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
  }, [buyer, status, page, reload]);

  const resetListState = () => {
    setResult(null);
    setLoadError('');
  };

  const refreshList = () => {
    resetListState();
    setPage(1);
    setReload((previous) => previous + 1);
  };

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
        <TextField
          select size="small" label="Situação do pagamento" value={status}
          onChange={(event) => { resetListState(); setStatus(event.target.value as SaleStatus | ''); setPage(1); }}
          sx={{ width: { xs: '100%', sm: 240 } }}
          slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
        >
          <MenuItem value="">Todas</MenuItem>
          {Object.entries(SALE_STATUS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>

        {!result && !loadError && <LinearProgress aria-label="Carregando vendas" />}
        {loadError && (
          <Alert severity="error" action={<Button color="inherit" onClick={refreshList}>Tentar novamente</Button>}>
            {loadError}
          </Alert>
        )}
        {result && (result.sales.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography>{buyer.trim() || status ? 'Nenhuma venda encontrada com esses filtros.' : 'Nenhuma venda registrada.'}</Typography>
            {!buyer.trim() && !status && <Button onClick={() => setShowCreate(true)}>Registrar primeira venda</Button>}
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
      </Stack>

      {showCreate && (
        <CreateSaleDialog onClose={() => setShowCreate(false)} onCreated={(sale) => {
          setShowCreate(false);
          setOpenSaleId(sale._id);
          setNotice('Venda registrada.');
          refreshList();
        }} />
      )}
      {openSaleId && (
        <SaleDetailsDialog key={openSaleId} saleId={openSaleId} onClose={() => setOpenSaleId(null)}
          onPaymentRecorded={() => { setNotice('Recebimento registrado.'); refreshList(); }}
          onBalanceRefreshed={refreshList}
        />
      )}
      <Snackbar open={Boolean(notice)} autoHideDuration={3500} onClose={() => setNotice('')}>
        <Alert severity="success" variant="filled" onClose={() => setNotice('')}>{notice}</Alert>
      </Snackbar>
    </AdminLayout>
  );
};
