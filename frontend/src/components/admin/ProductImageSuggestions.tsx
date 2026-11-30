import { useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Button, ButtonBase, Stack, Typography } from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import { searchProductImages, type ProductImageSuggestion } from '../../services/productsService';
import { MAX_PRODUCT_NAME_LENGTH } from '../../utils/productForm';
import { ProductImageCredit } from '../products/ProductImageCredit';

interface ProductImageSuggestionsProps {
  name: string;
  selectedImageUrl: string;
  disabled: boolean;
  onSelect: (imageUrl: string) => void;
}

type SearchState =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'done'; results: ProductImageSuggestion[] };

export const ProductImageSuggestions = ({
  name,
  selectedImageUrl,
  disabled,
  onSelect,
}: ProductImageSuggestionsProps) => {
  const [search, setSearch] = useState<SearchState>({ status: 'idle' });
  const pending = useRef<AbortController | null>(null);
  const canSearch = name.length >= 2 && name.length <= MAX_PRODUCT_NAME_LENGTH;

  useEffect(() => () => pending.current?.abort(), []);

  const handleSearch = async () => {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setSearch({ status: 'loading' });
    try {
      const results = await searchProductImages(name, controller.signal);
      if (!controller.signal.aborted) setSearch({ status: 'done', results });
    } catch {
      if (!controller.signal.aborted) setSearch({ status: 'error' });
    } finally {
      pending.current = null;
    }
  };

  return (
    <Stack spacing={1} sx={{ mt: 1 }}>
      <Button
        type="button"
        variant="outlined"
        size="small"
        startIcon={<SearchOutlinedIcon />}
        loading={search.status === 'loading'}
        disabled={disabled || !canSearch}
        onClick={() => void handleSearch()}
        sx={{ alignSelf: 'flex-start' }}
      >
        Buscar imagens
      </Button>
      {!canSearch && (
        <Typography variant="caption" color="text.secondary">
          Digite um nome de 2 a {MAX_PRODUCT_NAME_LENGTH} caracteres para buscar fotos.
        </Typography>
      )}
      {search.status === 'error' && (
        <Alert severity="warning">
          Não foi possível buscar imagens agora. Tente novamente ou envie uma foto do computador.
        </Alert>
      )}
      {search.status === 'done' && (search.results.length ? (
        <>
          <Typography variant="body2" color="text.secondary">
            Confira a embalagem e escolha uma foto para ver a prévia.
          </Typography>
          <Stack
            role="group"
            aria-label="Imagens sugeridas"
            sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' }, gap: 1 }}
          >
            {search.results.map(({ imageUrl, thumbnailUrl, name: title, quantity }) => {
              const selected = selectedImageUrl === imageUrl;
              return (
                <ButtonBase
                  key={imageUrl}
                  type="button"
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => onSelect(imageUrl)}
                  sx={{
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    minWidth: 0,
                    p: 1,
                    border: 1,
                    borderColor: selected ? 'primary.main' : 'divider',
                    borderRadius: 1,
                    bgcolor: selected ? 'action.selected' : 'background.paper',
                    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
                  }}
                >
                  <Avatar
                    variant="square"
                    src={thumbnailUrl}
                    alt=""
                    sx={{ width: '100%', height: 88, bgcolor: 'background.paper', '& img': { objectFit: 'contain' } }}
                  />
                  <Typography variant="caption" sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>
                    {title}{quantity ? ` · ${quantity}` : ''}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Stack>
          <ProductImageCredit />
        </>
      ) : (
        <Alert severity="info">
          Nenhuma imagem encontrada. Você pode enviar uma foto do computador.
        </Alert>
      ))}
    </Stack>
  );
};
