import type { FormEvent } from 'react';
import {
  Box,
  Button,
  Container,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';

interface SearchHeaderProps {
  value: string;
  onSearch: (term: string) => void;
}

export const SearchHeader = ({ value, onSearch }: SearchHeaderProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(value);
  };

  return (
    <Box
      sx={{
        py: { xs: 4, md: 5 },
        bgcolor: 'background.default',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1} sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="h4">Pesquisar Produtos</Typography>
          <Typography variant="body1" color="text.secondary">
            Encontre a sua bebida favorita
          </Typography>
        </Stack>

        <form onSubmit={handleSubmit}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ maxWidth: 680, mx: 'auto' }}
          >
            <TextField
              id="catalog-search-input"
              fullWidth
              size="small"
              value={value}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Busque por cervejas, destilados, refrigerantes..."
              slotProps={{
                htmlInput: { 'aria-label': 'Buscar produtos' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                  endAdornment: value ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label="Limpar busca"
                        onClick={() => onSearch('')}
                        edge="end"
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                },
              }}
            />
            <Button
              variant="contained"
              type="submit"
              sx={{ minWidth: { sm: 120 }, borderRadius: 1.5 }}
            >
              Buscar
            </Button>
          </Stack>
        </form>
      </Container>
    </Box>
  );
};
