import { Box, Button, Toolbar } from '@mui/material';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { useLocation } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useIsMobile } from '../../hooks/useIsMobile';
import { formatPriceBRL } from '../../utils/products';

// Always visible on the store pages of small screens
export const MobileCartBar = () => {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const { totalItems, totalPrice, openCart } = useCart();

  if (!isMobile || pathname.startsWith('/admin')) return null;

  return (
    <>
      {/* Keeps the end of the page from hiding behind the bar */}
      <Toolbar sx={{ mb: 2 }} />
      <Box
        sx={{
          position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 'appBar',
          bgcolor: 'background.paper', borderTop: 1, borderColor: 'divider',
          px: 2, pt: 1.25, pb: 'calc(10px + env(safe-area-inset-bottom))',
        }}
      >
        <Button
          variant="contained" size="large" fullWidth disabled={totalItems === 0} onClick={openCart}
          startIcon={<ShoppingCartOutlinedIcon />}
          sx={{ borderRadius: 2, justifyContent: 'space-between', '& .MuiButton-startIcon': { mr: 1 } }}
        >
          <Box component="span" sx={{ flexGrow: 1, textAlign: 'left' }}>
            Carrinho
            {totalItems > 0 && ` · ${totalItems} ${totalItems === 1 ? 'item' : 'itens'}`}
          </Box>
          {totalItems > 0 && <span>{formatPriceBRL(totalPrice)}</span>}
        </Button>
      </Box>
    </>
  );
};
