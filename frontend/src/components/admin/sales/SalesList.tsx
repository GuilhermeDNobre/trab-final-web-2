import {
  Box, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography,
} from '@mui/material';
import type { SaleSummary } from '../../../types/Sale';
import { formatCents, formatSaleDate } from '../../../utils/sales';
import { SaleStatusChip } from './SaleStatusChip';

interface SalesListProps {
  sales: SaleSummary[];
  onOpen: (id: string) => void;
}

const showItems = (sale: SaleSummary) => sale.items.map(({ quantity, productName }) => `${quantity} × ${productName}`).join(', ');

export const SalesList = ({ sales, onOpen }: SalesListProps) => (
  <>
    <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
      {sales.map((sale) => (
        <Paper key={sale._id} variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={1}>
            <Typography variant="caption" color="text.secondary">{formatSaleDate(sale.date)}</Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{sale.buyer}</Typography>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{showItems(sale)}</Typography>
            <Typography variant="body2">Total: {formatCents(sale.totalCents)} · Saldo: {formatCents(sale.balanceCents)}</Typography>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
              <SaleStatusChip status={sale.status} />
              <Button size="small" onClick={() => onOpen(sale._id)}>Ver detalhes</Button>
            </Stack>
          </Stack>
        </Paper>
      ))}
    </Stack>
    <TableContainer component={Paper} variant="outlined" sx={{ display: { xs: 'none', md: 'block' } }}>
      <Table size="small" aria-label="Vendas registradas">
        <TableHead>
          <TableRow>
            <TableCell>Data</TableCell>
            <TableCell>Comprador</TableCell>
            <TableCell>Produtos</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Saldo</TableCell>
            <TableCell>Pagamento</TableCell>
            <TableCell align="right">Ações</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sales.map((sale) => (
            <TableRow hover key={sale._id}>
              <TableCell>{formatSaleDate(sale.date)}</TableCell>
              <TableCell sx={{ overflowWrap: 'anywhere' }}>{sale.buyer}</TableCell>
              <TableCell><Box sx={{ minWidth: 100, overflowWrap: 'anywhere' }}>{showItems(sale)}</Box></TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{formatCents(sale.totalCents)}</TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{formatCents(sale.balanceCents)}</TableCell>
              <TableCell><SaleStatusChip status={sale.status} /></TableCell>
              <TableCell align="right"><Button size="small" onClick={() => onOpen(sale._id)}>Detalhes</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  </>
);
