import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Divider, Link, Stack, Typography } from '@mui/material';
import { STORE_INFO } from '../../constants/store';

export const Footer = () => (
  <Box
    component="footer"
    sx={{
      bgcolor: 'background.paper',
      borderTop: 1,
      borderColor: 'divider',
      py: 3,
      mt: 'auto',
    }}
  >
    <Container maxWidth="lg">
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {STORE_INFO.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {STORE_INFO.address} · {STORE_INFO.hours[0].label}: {STORE_INFO.hours[0].time}
          </Typography>
        </Box>

        <Stack direction="row" spacing={2.5} divider={<Divider orientation="vertical" flexItem />}>
          <Link component={RouterLink} to="/" underline="hover" color="text.secondary" variant="body2">
            Início
          </Link>
          <Link component={RouterLink} to="/produtos" underline="hover" color="text.secondary" variant="body2">
            Produtos
          </Link>
          <Link
            href={STORE_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            color="text.secondary"
            variant="body2"
          >
            WhatsApp
          </Link>
        </Stack>
      </Stack>
    </Container>
  </Box>
);
