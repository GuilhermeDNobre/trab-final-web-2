import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Stack, Typography } from '@mui/material';
import heroImage from '../../assets/images/pexels-rodrigo-ortega-2044210904-30553178.jpg';
import { STORE_INFO } from '../../constants/store';

interface HeroSectionProps {
  totalProducts?: number;
}

const formatHeroSubtitle = (totalProducts?: number): string => {
  if (totalProducts === undefined || totalProducts <= 0) {
    return 'Bebidas geladas e praticidade para o seu pedido';
  }
  if (totalProducts >= 20) {
    return 'Mais de 20 produtos para te atender';
  }
  return `${totalProducts} ${totalProducts === 1 ? 'produto disponível' : 'produtos disponíveis'} para te atender`;
};

export const HeroSection = ({ totalProducts }: HeroSectionProps) => (
  <Box
    id="inicio"
    sx={{
      position: 'relative',
      minHeight: { xs: 420, md: 520 },
      display: 'flex',
      alignItems: 'center',
      backgroundImage: `url(${heroImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      color: 'common.white',
    }}
  >
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        inset: 0,
        background:
          'linear-gradient(90deg, rgba(0, 0, 0, 0.78) 0%, rgba(0, 0, 0, 0.45) 100%)',
      }}
    />

    <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, py: 8 }}>
      <Stack spacing={2.5} sx={{ maxWidth: 560 }}>
        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: '2rem', sm: '2.75rem', md: '3.25rem' },
            lineHeight: 1.15,
          }}
        >
          {STORE_INFO.name}
          <br />
          Sua Opção de Bebidas
          <br />
          em Quixadá
        </Typography>

        <Typography variant="subtitle1" sx={{ color: 'grey.200' }}>
          {formatHeroSubtitle(totalProducts)}
        </Typography>

        <Box>
          <Button
            variant="contained"
            size="large"
            component={RouterLink}
            to="/produtos"
          >
            Procurar Produtos
          </Button>
        </Box>
      </Stack>
    </Container>
  </Box>
);
