import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { getFinanceSummary } from '../../services/financeService';
import { listPendingOrders } from '../../services/ordersService';
import { getSalesErrorMessage, listSales } from '../../services/salesService';
import type { FinanceSummary } from '../../types/Finance';
import type { SaleSummary } from '../../types/Sale';
import { shiftDate } from '../../utils/finance';
import { formatCents, todayAtStore } from '../../utils/sales';
import { KpiCard } from './KpiCard';
import { SaleDetailsDialog } from './sales/SaleDetailsDialog';
import { SalesList } from './sales/SalesList';

interface PeriodPreset {
  id: 'today' | '7d' | 'month' | '30d';
  label: string;
  from: string;
  to: string;
}

const getPeriodPresets = (): readonly PeriodPreset[] => {
  const today = todayAtStore();
  return [
    { id: 'today', label: 'Hoje', from: today, to: today },
    { id: '7d', label: '7 dias', from: shiftDate(today, -6), to: today },
    { id: 'month', label: 'Este mês', from: `${today.slice(0, 7)}-01`, to: today },
    { id: '30d', label: '30 dias', from: shiftDate(today, -29), to: today },
  ];
};

const RECENT_SALES_LIMIT = 5;

export const SalesOverviewSection = () => {
  const [presets] = useState<readonly PeriodPreset[]>(() => getPeriodPresets());
  const [selectedPeriodId, setSelectedPeriodId] = useState<PeriodPreset['id']>('30d');
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [recentSales, setRecentSales] = useState<SaleSummary[]>([]);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [openSaleId, setOpenSaleId] = useState<string | null>(null);

  const activePeriod =
    presets.find((preset) => preset.id === selectedPeriodId) ?? presets[3];
  const { from, to } = activePeriod;

  useEffect(() => {
    const controller = new AbortController();

    void Promise.all([
      getFinanceSummary(from, to, controller.signal),
      listSales({ from, to, page: 1 }, controller.signal),
      listPendingOrders(controller.signal),
    ]).then(
      ([financeData, salesPage, pendingOrders]) => {
        if (controller.signal.aborted) return;
        setSummary(financeData);
        setRecentSales(salesPage.sales.slice(0, RECENT_SALES_LIMIT));
        setPendingOrdersCount(pendingOrders.length);
        setLoadError(null);
        setIsLoading(false);
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(
          getSalesErrorMessage(
            error,
            'Não foi possível carregar o resumo de vendas.',
          ),
        );
        setIsLoading(false);
      },
    );

    return () => controller.abort();
  }, [from, to, reloadCount]);

  const handleSelectPeriod = (periodId: PeriodPreset['id']) => {
    if (periodId === selectedPeriodId) return;
    setSelectedPeriodId(periodId);
    setIsLoading(true);
    setLoadError(null);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadCount((prev) => prev + 1);
  };

  const averageTicketCents =
    summary && summary.salesCount > 0
      ? Math.round(summary.soldCents / summary.salesCount)
      : 0;

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        sx={{
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Vendas & Faturamento
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Desempenho comercial no período selecionado.
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: 'wrap', alignItems: 'center' }}
        >
          {presets.map((preset) => (
            <Button
              key={preset.id}
              size="small"
              variant={preset.id === selectedPeriodId ? 'contained' : 'outlined'}
              onClick={() => handleSelectPeriod(preset.id)}
            >
              {preset.label}
            </Button>
          ))}
          <Button
            component={RouterLink}
            to="/admin/financeiro"
            size="small"
            endIcon={<ChevronRightIcon />}
            sx={{ px: 1 }}
          >
            Ver financeiro
          </Button>
        </Stack>
      </Stack>

      {isLoading && <LinearProgress aria-label="Carregando resumo de vendas" />}

      {loadError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={handleRefresh}>
              Tentar novamente
            </Button>
          }
        >
          {loadError}
        </Alert>
      )}

      {pendingOrdersCount > 0 && (
        <Alert
          severity="warning"
          action={
            <Button
              component={RouterLink}
              to="/admin/vendas"
              color="inherit"
              size="small"
              endIcon={<ChevronRightIcon />}
            >
              Ver pedidos
            </Button>
          }
        >
          Há <strong>{pendingOrdersCount}</strong>{' '}
          {pendingOrdersCount === 1
            ? 'pedido enviado ao WhatsApp aguardando confirmação.'
            : 'pedidos enviados ao WhatsApp aguardando confirmação.'}
        </Alert>
      )}

      {summary && (
        <>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <KpiCard
                title="Faturamento"
                value={formatCents(summary.soldCents)}
                subtitle={`${summary.salesCount} ${summary.salesCount === 1 ? 'venda confirmada' : 'vendas confirmadas'}`}
                icon={<TrendingUpIcon fontSize="small" />}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <KpiCard
                title="Dinheiro Recebido"
                value={formatCents(summary.receivedCents)}
                subtitle="recebido no período"
                icon={<PaymentsOutlinedIcon fontSize="small" />}
                accentColor="success.main"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <KpiCard
                title="Em Aberto"
                value={formatCents(summary.openCents)}
                subtitle="saldo a receber"
                icon={<AccountBalanceWalletOutlinedIcon fontSize="small" />}
                accentColor={
                  summary.openCents > 0 ? 'warning.main' : 'text.secondary'
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <KpiCard
                title="Ticket Médio"
                value={formatCents(averageTicketCents)}
                subtitle={`${summary.orders.clicks} ${summary.orders.clicks === 1 ? 'clique no WhatsApp' : 'cliques no WhatsApp'}`}
                icon={<ReceiptLongOutlinedIcon fontSize="small" />}
                accentColor="info.main"
              />
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 2,
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Últimas vendas no período
              </Typography>
              <Button
                component={RouterLink}
                to="/admin/vendas"
                size="small"
                endIcon={<ChevronRightIcon />}
                sx={{ px: 1 }}
              >
                Ver todas
              </Button>
            </Stack>

            {recentSales.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nenhuma venda registrada neste período.
              </Typography>
            ) : (
              <SalesList sales={recentSales} onOpen={setOpenSaleId} />
            )}
          </Paper>
        </>
      )}

      {openSaleId && (
        <SaleDetailsDialog
          key={openSaleId}
          saleId={openSaleId}
          onClose={() => setOpenSaleId(null)}
          onPaymentRecorded={handleRefresh}
          onBalanceRefreshed={handleRefresh}
        />
      )}
    </Stack>
  );
};
