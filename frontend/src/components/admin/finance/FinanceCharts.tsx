import { Box, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import type { FinanceSummary } from '../../../types/Finance';
import type { RevenueBucket } from '../../../utils/finance';
import { formatCents } from '../../../utils/sales';

const SERIES = [
  { key: 'soldCents', label: 'Total vendido', color: '#2a78d6' },
  { key: 'receivedCents', label: 'Dinheiro recebido', color: '#eb6834' },
] as const;

const CHART_HEIGHT = 200;

export const RevenueChart = ({ buckets }: { buckets: RevenueBucket[] }) => {
  const max = Math.max(1, ...buckets.flatMap(({ soldCents, receivedCents }) => [soldCents, receivedCents]));
  // Only some labels are shown so they do not collide
  const labelEvery = Math.ceil(buckets.length / 6);

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
        {SERIES.map(({ key, label, color }) => (
          <Stack key={key} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: color }} />
            <Typography variant="body2">{label}</Typography>
          </Stack>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary">Maior valor: {formatCents(max === 1 ? 0 : max)}</Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Box sx={{ display: 'flex', gap: { xs: '2px', sm: '4px' }, minWidth: buckets.length * 8 }}>
          {buckets.map((bucket, index) => (
            <Tooltip
              key={bucket.key}
              title={
                <>
                  {bucket.label}
                  {SERIES.map(({ key, label }) => <div key={key}>{label}: {formatCents(bucket[key])}</div>)}
                </>
              }
            >
              <Box tabIndex={0} sx={{ flex: 1, minWidth: 0, '&:hover, &:focus-visible': { bgcolor: 'action.hover' } }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: CHART_HEIGHT, borderBottom: 1, borderColor: 'divider' }}>
                  {SERIES.map(({ key, color }) => (
                    <Box
                      key={key}
                      sx={{
                        flex: 1, maxWidth: 24, mx: 'auto', bgcolor: color, borderRadius: '4px 4px 0 0',
                        height: bucket[key] ? Math.max(2, (bucket[key] / max) * CHART_HEIGHT) : 0,
                      }}
                    />
                  ))}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', height: 20, whiteSpace: 'nowrap' }}>
                  {index % labelEvery === 0 ? bucket.shortLabel : ''}
                </Typography>
              </Box>
            </Tooltip>
          ))}
        </Box>
      </Box>
      <Box component="details">
        <Typography component="summary" variant="body2" sx={{ cursor: 'pointer' }}>Ver em tabela</Typography>
        <TableContainer sx={{ maxHeight: 280, mt: 1 }}>
          <Table size="small" stickyHeader aria-label="Valores por data">
            <TableHead>
              <TableRow>
                <TableCell>Período</TableCell>
                {SERIES.map(({ key, label }) => <TableCell key={key} align="right">{label}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {buckets.filter((bucket) => bucket.soldCents || bucket.receivedCents).map((bucket) => (
                <TableRow key={bucket.key}>
                  <TableCell>{bucket.label}</TableCell>
                  {SERIES.map(({ key }) => <TableCell key={key} align="right">{formatCents(bucket[key])}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Stack>
  );
};

export const TopProductsChart = ({ products }: { products: FinanceSummary['topProducts'] }) => {
  const max = Math.max(1, ...products.map(({ quantity }) => quantity));
  if (products.length === 0) {
    return <Typography variant="body2" color="text.secondary">Nenhum produto vendido no período.</Typography>;
  }
  return (
    <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {products.map(({ productName, quantity }) => (
        <Box component="li" key={productName}>
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{productName}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{quantity} un.</Typography>
          </Stack>
          <Box sx={{ height: 8, mt: 0.5, width: `${(quantity / max) * 100}%`, bgcolor: SERIES[0].color, borderRadius: '0 4px 4px 0' }} />
        </Box>
      ))}
    </Stack>
  );
};
