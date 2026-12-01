import { useEffect, useState } from 'react';
import { Alert, Box, Button, LinearProgress, Pagination, Paper, Stack, TextField, Typography } from '@mui/material';
import { AdminLayout } from '../components/admin/AdminLayout';
import { RevenueChart, TopProductsChart } from '../components/admin/finance/FinanceCharts';
import { SaleDetailsDialog } from '../components/admin/sales/SaleDetailsDialog';
import { SalesList } from '../components/admin/sales/SalesList';
import { getFinanceSummary } from '../services/financeService';
import { getSalesErrorMessage, listSales } from '../services/salesService';
import type { FinanceSummary } from '../types/Finance';
import type { SalesPage } from '../types/Sale';
import { buildBuckets, shiftDate } from '../utils/finance';
import { formatCents, todayAtStore } from '../utils/sales';

const presets = () => {
  const today = todayAtStore();
  return [
    { label: 'Últimos 7 dias', from: shiftDate(today, -6), to: today },
    { label: 'Últimos 30 dias', from: shiftDate(today, -29), to: today },
    { label: 'Este mês', from: `${today.slice(0, 7)}-01`, to: today },
    { label: 'Este ano', from: `${today.slice(0, 4)}-01-01`, to: today },
  ];
};

const StatTile = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <Paper variant="outlined" sx={{ p: 2 }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="h5" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{value}</Typography>
    {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
  </Paper>
);

const tileGrid = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' } };

export const AdminFinance = () => {
  const [period, setPeriod] = useState(() => presets()[1]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ summary: FinanceSummary; sales: SalesPage } | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [openSaleId, setOpenSaleId] = useState<string | null>(null);

  const { from, to } = period;
  const validPeriod = Boolean(from && to && from <= to && to <= shiftDate(from, 365));

  useEffect(() => {
    if (!validPeriod) return;
    const controller = new AbortController();
    void Promise.all([
      getFinanceSummary(from, to, controller.signal),
      listSales({ from, to, page }, controller.signal),
    ]).then(
      ([summary, sales]) => {
        if (controller.signal.aborted) return;
        setData({ summary, sales });
        setLoadError('');
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(getSalesErrorMessage(error, 'Não foi possível carregar o financeiro.'));
        }
      },
    );
    return () => controller.abort();
  }, [from, to, page, reload, validPeriod]);

  const changePeriod = (next: typeof period) => {
    setPeriod(next);
    setPage(1);
    setData(null);
    setLoadError('');
  };

  const refresh = () => setReload((previous) => previous + 1);
  const summary = data?.summary;

  return (
    <AdminLayout>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Financeiro</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Vendas confirmadas, receita e pedidos enviados ao WhatsApp no período.
          </Typography>
        </Box>

        <Stack spacing={1.5}>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {presets().map((preset) => (
              <Button
                key={preset.label}
                size="small"
                variant={preset.from === from && preset.to === to ? 'contained' : 'outlined'}
                aria-pressed={preset.from === from && preset.to === to}
                onClick={() => changePeriod(preset)}
              >
                {preset.label}
              </Button>
            ))}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            {([['from', 'De'], ['to', 'Até']] as const).map(([field, label]) => (
              <TextField
                key={field} type="date" size="small" label={label} value={period[field]}
                onChange={(event) => changePeriod({ ...period, [field]: event.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ))}
          </Stack>
        </Stack>

        {!validPeriod && <Alert severity="warning">Escolha um período válido, de até um ano.</Alert>}
        {validPeriod && !data && !loadError && <LinearProgress aria-label="Carregando financeiro" />}
        {loadError && (
          <Alert severity="error" action={<Button color="inherit" onClick={refresh}>Tentar novamente</Button>}>
            {loadError}
          </Alert>
        )}

        {validPeriod && data && summary && (
          <>
            <Box sx={tileGrid}>
              <StatTile label="Total vendido" value={formatCents(summary.soldCents)} />
              <StatTile label="Dinheiro recebido" value={formatCents(summary.receivedCents)} hint="Recebimentos feitos no período" />
              <StatTile label="Em aberto" value={formatCents(summary.openCents)} hint="Das vendas do período" />
              <StatTile
                label="Vendas confirmadas" value={String(summary.salesCount)}
                hint={summary.salesCount ? `Média de ${formatCents(Math.round(summary.soldCents / summary.salesCount))}` : undefined}
              />
            </Box>

            <Box>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Pedidos enviados ao WhatsApp</Typography>
              <Box sx={tileGrid}>
                <StatTile label="Cliques" value={String(summary.orders.clicks)} />
                <StatTile
                  label="Confirmados" value={String(summary.orders.confirmed)}
                  hint={summary.orders.clicks ? `${Math.round((summary.orders.confirmed / summary.orders.clicks) * 100)}% dos cliques` : undefined}
                />
                <StatTile label="Descartados" value={String(summary.orders.discarded)} />
                <StatTile label="Aguardando" value={String(summary.orders.pending)} />
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' } }}>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ mb: 1.5 }}>Receita no período</Typography>
                <RevenueChart buckets={buildBuckets(summary.daily, from, to)} />
              </Paper>
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ mb: 1.5 }}>Produtos mais vendidos</Typography>
                <TopProductsChart products={summary.topProducts} />
              </Paper>
            </Box>

            <Box>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Vendas do período</Typography>
              {data.sales.sales.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 3 }}><Typography>Nenhuma venda no período.</Typography></Paper>
              ) : (
                <SalesList sales={data.sales.sales} onOpen={setOpenSaleId} />
              )}
              {data.sales.total > data.sales.pageSize && (
                <Pagination
                  sx={{ mt: 2 }} color="primary" page={page}
                  count={Math.ceil(data.sales.total / data.sales.pageSize)}
                  onChange={(_, value) => setPage(value)}
                />
              )}
            </Box>
          </>
        )}
      </Stack>

      {openSaleId && (
        <SaleDetailsDialog key={openSaleId} saleId={openSaleId} onClose={() => setOpenSaleId(null)}
          onPaymentRecorded={refresh} onBalanceRefreshed={refresh}
        />
      )}
    </AdminLayout>
  );
};
