import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  Link,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import { STORE_INFO } from '../../constants/store';
import { useCart } from '../../hooks/useCart';
import { formatPriceBRL } from '../../utils/products';

const NAV_LINKS = [
  { label: 'Início', to: '/' },
  { label: 'Produtos', to: '/produtos' },
  { label: 'Sobre', to: '/#localizacao' },
] as const;

const isNavLinkActive = (to: string, pathname: string, hash: string): boolean => {
  if (to === '/') return pathname === '/' && hash !== '#localizacao';
  if (to === '/#localizacao') return pathname === '/' && hash === '#localizacao';
  return pathname === to;
};

export const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { totalItems, totalPrice, openCart } = useCart();

  const toggleDrawer = (open: boolean) => () => {
    setMobileOpen(open);
  };

  const handleSearchClick = () => {
    if (pathname === '/produtos') {
      const input = document.getElementById('catalog-search-input');
      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input?.focus();
      return;
    }
    void navigate('/produtos');
  };

  return (
    <AppBar
      position="static"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <IconButton
              aria-label="Abrir menu"
              edge="start"
              onClick={toggleDrawer(true)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Link
              component={RouterLink}
              to="/"
              underline="none"
              color="text.primary"
              variant="h6"
              sx={{ fontWeight: 700 }}
            >
              {STORE_INFO.name}
            </Link>
          </Stack>

          <Stack
            direction="row"
            spacing={3}
            sx={{ display: { xs: 'none', md: 'flex' } }}
          >
            {NAV_LINKS.map((link) => {
              const active = isNavLinkActive(link.to, pathname, hash);
              return (
                <Button
                  key={link.to}
                  component={RouterLink}
                  to={link.to}
                  color={active ? 'primary' : 'inherit'}
                  sx={{ fontWeight: active ? 700 : 500 }}
                >
                  {link.label}
                </Button>
              );
            })}
          </Stack>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <IconButton
              aria-label="Buscar produtos"
              onClick={handleSearchClick}
            >
              <SearchIcon />
            </IconButton>
            <Button
              variant="outlined"
              size="small"
              color="inherit"
              startIcon={<PhoneOutlinedIcon />}
              href={STORE_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                borderColor: 'divider',
              }}
            >
              Contato
            </Button>
            <Button
              aria-label="Abrir carrinho"
              variant={totalItems > 0 ? 'contained' : 'outlined'}
              size="small"
              color={totalItems > 0 ? 'primary' : 'inherit'}
              startIcon={<ShoppingCartOutlinedIcon />}
              onClick={openCart}
              sx={{
                minWidth: 'auto',
                px: { xs: 1.5, sm: 2 },
                ...(totalItems === 0 && { borderColor: 'divider' }),
              }}
            >
              {totalItems > 0 ? (
                <>
                  <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    {totalItems}
                  </Box>
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    {totalItems} {totalItems === 1 ? 'item' : 'itens'} · {formatPriceBRL(totalPrice)}
                  </Box>
                </>
              ) : (
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  Carrinho
                </Box>
              )}
            </Button>
          </Stack>
        </Toolbar>
      </Container>

      <Drawer
        anchor="left"
        open={mobileOpen}
        onClose={toggleDrawer(false)}
        sx={{ display: { md: 'none' } }}
      >
        <Box sx={{ width: 240, pt: 2 }} role="presentation">
          <Typography variant="h6" sx={{ px: 2, pb: 1, fontWeight: 700 }}>
            {STORE_INFO.name}
          </Typography>
          <List>
            {NAV_LINKS.map((link) => (
              <ListItemButton
                key={link.to}
                component={RouterLink}
                to={link.to}
                selected={isNavLinkActive(link.to, pathname, hash)}
                onClick={toggleDrawer(false)}
              >
                <ListItemText primary={link.label} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>
    </AppBar>
  );
};
