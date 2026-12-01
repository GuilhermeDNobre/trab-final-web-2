import {
  Button,
  Chip,
  FormControl,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import { CATEGORIES } from '../../constants/categories';
import type { ProductCategory } from '../../types/Product';
import {
  DEFAULT_PRICE_RANGE,
  formatPriceLimit,
  SORT_OPTIONS,
  type SortOption,
} from '../../utils/products';

interface ActiveFiltersBarProps {
  totalResults: number;
  searchTerm: string;
  selectedCategories: ProductCategory[];
  priceRange: [number, number];
  sortBy: SortOption;
  onClearSearch: () => void;
  onRemoveCategory: (category: ProductCategory) => void;
  onResetPriceRange: () => void;
  onResetAllFilters: () => void;
  onChangeSort: (sort: SortOption) => void;
  onOpenMobileFilters: () => void;
}

const getCategoryLabel = (id: ProductCategory): string =>
  CATEGORIES.find((cat) => cat.id === id)?.label ?? id;

export const ActiveFiltersBar = ({
  totalResults,
  searchTerm,
  selectedCategories,
  priceRange,
  sortBy,
  onClearSearch,
  onRemoveCategory,
  onResetPriceRange,
  onResetAllFilters,
  onChangeSort,
  onOpenMobileFilters,
}: ActiveFiltersBarProps) => {
  const trimmedSearch = searchTerm.trim();
  const hasPriceFilter =
    priceRange[0] > DEFAULT_PRICE_RANGE[0] ||
    priceRange[1] < DEFAULT_PRICE_RANGE[1];
  const hasAnyFilter =
    Boolean(trimmedSearch) || selectedCategories.length > 0 || hasPriceFilter;

  return (
    <Stack spacing={1.5} sx={{ mb: 2.5 }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Exibindo <strong>{totalResults}</strong>{' '}
          {totalResults === 1 ? 'resultado' : 'resultados'}
          {trimmedSearch ? ` para "${trimmedSearch}"` : ''}
        </Typography>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}
        >
          <Typography variant="body2" color="text.secondary">
            Ordenar por:
          </Typography>
          <FormControl size="small" sx={{ minWidth: 170 }}>
            <Select
              value={sortBy}
              inputProps={{ 'aria-label': 'Ordenar produtos por' }}
              onChange={(event) => onChangeSort(event.target.value as SortOption)}
              sx={{ bgcolor: 'background.paper' }}
            >
              {SORT_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Button
          variant="outlined"
          size="small"
          color="inherit"
          startIcon={<TuneIcon />}
          onClick={onOpenMobileFilters}
          sx={{ display: { md: 'none' }, borderColor: 'divider' }}
        >
          Filtros
        </Button>
      </Stack>

      {hasAnyFilter && (
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: 'wrap', alignItems: 'center' }}
        >
          {selectedCategories.map((categoryId) => (
            <Chip
              key={categoryId}
              size="small"
              color="primary"
              label={getCategoryLabel(categoryId)}
              onDelete={() => onRemoveCategory(categoryId)}
            />
          ))}

          {hasPriceFilter && (
            <Chip
              size="small"
              label={`Preço: ${formatPriceLimit(priceRange[0], 0)} até ${formatPriceLimit(priceRange[1], 1)}`}
              onDelete={onResetPriceRange}
            />
          )}

          {trimmedSearch && (
            <Chip
              size="small"
              label={`Busca: ${trimmedSearch}`}
              onDelete={onClearSearch}
            />
          )}

          <Button size="small" onClick={onResetAllFilters} sx={{ px: 1 }}>
            Limpar tudo
          </Button>
        </Stack>
      )}
    </Stack>
  );
};
