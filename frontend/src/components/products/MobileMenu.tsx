import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, IconButton, InputAdornment, Paper, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';
import fallbackImage from '../../assets/images/pexels-thu-huynh-639083784-17541188 1.png';
import { CATEGORIES } from '../../constants/categories';
import { useCart } from '../../hooks/useCart';
import type { Product, ProductCategory } from '../../types/Product';
import { filterAndSortProducts, formatPriceBRL } from '../../utils/products';
import { ProductImageCredit } from './ProductImageCredit';

// Height of the sticky search and category bar
const HEADER_OFFSET = 112;

const sectionId = (category: ProductCategory) => `categoria-${category}`;

const MenuItemRow = ({ product }: { product: Product }) => {
  const { items, addItem, updateQuantity } = useCart();
  const quantity = items.find((item) => item.product._id === product._id)?.quantity ?? 0;

  return (
    <Paper component="li" variant="outlined" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1, borderRadius: 2 }}>
      <Box
        component="img"
        src={product.imageUrl || fallbackImage}
        alt=""
        loading="lazy"
        onError={({ currentTarget }: { currentTarget: HTMLImageElement }) => {
          if (currentTarget.getAttribute('src') !== fallbackImage) currentTarget.src = fallbackImage;
        }}
        sx={{ width: 72, height: 72, flexShrink: 0, borderRadius: 1.5, objectFit: product.imageUrl ? 'contain' : 'cover' }}
      />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{product.name}</Typography>
        <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700 }}>{formatPriceBRL(product.price)}</Typography>
        {product.imageUrl && <ProductImageCredit imageUrl={product.imageUrl} />}
      </Box>
      <Stack direction="row" sx={{ alignItems: 'center', flexShrink: 0 }}>
        <IconButton
          aria-label={`Diminuir ${product.name}`} disabled={quantity === 0}
          onClick={() => updateQuantity(product._id, quantity - 1)}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
        <Typography
          aria-label={`Quantidade de ${product.name}`}
          sx={{ minWidth: 24, textAlign: 'center', fontWeight: 700, color: quantity ? 'text.primary' : 'text.disabled' }}
        >
          {quantity}
        </Typography>
        <IconButton aria-label={`Adicionar ${product.name}`} color="primary" onClick={() => addItem(product)}>
          <AddIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Paper>
  );
};

interface MobileMenuProps {
  products: readonly Product[];
  isLoading: boolean;
  loadError: string | null;
  onRetry: () => void;
  initialCategory?: ProductCategory;
}

export const MobileMenu = ({ products, isLoading, loadError, onRetry, initialCategory }: MobileMenuProps) => {
  const [searchTerm, setSearchTerm] = useState('');

  const visible = filterAndSortProducts(products, {
    searchTerm, categories: [], priceRange: [0, 300], sortBy: 'relevance',
  });
  const sections = CATEGORIES
    .map((category) => ({ ...category, products: visible.filter((product) => product.category === category.id) }))
    .filter((section) => section.products.length > 0);

  const scrollTo = (category: ProductCategory) => {
    document.getElementById(sectionId(category))?.scrollIntoView({ behavior: 'smooth' });
  };

  // Links such as /produtos?categoria=beers open the menu at that section
  useEffect(() => {
    if (!isLoading && initialCategory) scrollTo(initialCategory);
  }, [isLoading, initialCategory]);

  return (
    <Box>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 'appBar', bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', px: 2, pt: 1.5, pb: 1 }}>
        <TextField
          fullWidth size="small" type="search" placeholder="Buscar no cardápio" value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          slotProps={{
            htmlInput: { 'aria-label': 'Buscar no cardápio' },
            input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> },
          }}
        />
        <Stack component="nav" aria-label="Categorias" direction="row" spacing={1} sx={{ overflowX: 'auto', pt: 1, pb: 0.5, scrollbarWidth: 'none' }}>
          {sections.map(({ id, label, Icon }) => (
            <Chip key={id} icon={<Icon />} label={label} variant="outlined" onClick={() => scrollTo(id)} sx={{ flexShrink: 0 }} />
          ))}
        </Stack>
      </Box>

      <Box sx={{ px: 2, py: 2 }}>
        {loadError ? (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={onRetry}>Tentar novamente</Button>}>
            {loadError}
          </Alert>
        ) : isLoading ? (
          <Stack spacing={1}>
            {[0, 1, 2, 3, 4].map((key) => <Skeleton key={key} variant="rounded" height={90} />)}
          </Stack>
        ) : sections.length === 0 ? (
          <Alert severity="info">Nenhum produto encontrado.</Alert>
        ) : (
          <Stack spacing={3}>
            {sections.map((section) => (
              <Box component="section" key={section.id} id={sectionId(section.id)} sx={{ scrollMarginTop: HEADER_OFFSET }}>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 1 }}>{section.label}</Typography>
                <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                  {section.products.map((product) => <MenuItemRow key={product._id} product={product} />)}
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
};
