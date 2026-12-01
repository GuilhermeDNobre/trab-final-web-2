import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Container, Drawer, Grid } from '@mui/material';
import { CATEGORIES } from '../constants/categories';
import { useCart } from '../hooks/useCart';
import { StoreHeader } from '../components/layout/StoreHeader';
import { Footer } from '../components/layout/Footer';
import { SearchHeader } from '../components/products/SearchHeader';
import { FiltersSidebar } from '../components/products/FiltersSidebar';
import { ActiveFiltersBar } from '../components/products/ActiveFiltersBar';
import { ProductsGrid } from '../components/products/ProductsGrid';
import { MobileMenu } from '../components/products/MobileMenu';
import { useIsMobile } from '../hooks/useIsMobile';
import { getApiErrorMessage } from '../services/api';
import { listPublicProducts } from '../services/productsService';
import type { Product, ProductCategory } from '../types/Product';
import {
  DEFAULT_PRICE_RANGE,
  filterAndSortProducts,
  type ProductFilters,
  type SortOption,
} from '../utils/products';

const ITEMS_PER_PAGE = 9;

const INITIAL_FILTERS: ProductFilters = {
  searchTerm: '',
  categories: [],
  priceRange: [DEFAULT_PRICE_RANGE[0], DEFAULT_PRICE_RANGE[1]],
  sortBy: 'relevance',
};

const isValidCategory = (value: string | null): value is ProductCategory =>
  CATEGORIES.some((cat) => cat.id === value);

export const Products = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('categoria');
  const { items, addItem, updateQuantity } = useCart();
  const isMobile = useIsMobile();

  const [products, setProducts] = useState<readonly Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [filters, setFilters] = useState<ProductFilters>(() => ({
    ...INITIAL_FILTERS,
    categories: isValidCategory(initialCategory) ? [initialCategory] : [],
  }));
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const cartQuantities = useMemo(
    () => new Map(items.map((item) => [item.product._id, item.quantity])),
    [items],
  );

  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      try {
        const data = await listPublicProducts();
        if (isMounted) {
          setProducts(data);
        }
      } catch (error) {
        if (isMounted) {
          setProducts([]);
          setLoadError(
            getApiErrorMessage(
              error,
              'Não foi possível carregar o catálogo de produtos.',
            ),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadProducts();

    return () => {
      isMounted = false;
    };
  }, [reloadCount]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadCount((prev) => prev + 1);
  };

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE),
  );

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, page]);

  const updateFilters = (updater: (prev: ProductFilters) => ProductFilters) => {
    setFilters(updater);
    setPage(1);
  };

  const handleToggleCategory = (category: ProductCategory) => {
    updateFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((item) => item !== category)
        : [...prev.categories, category],
    }));
  };

  const handleSearch = (searchTerm: string) => {
    updateFilters((prev) => ({ ...prev, searchTerm }));
  };

  const handlePriceRangeChange = (priceRange: [number, number]) => {
    updateFilters((prev) => ({ ...prev, priceRange }));
  };

  const handleSortChange = (sortBy: SortOption) => {
    updateFilters((prev) => ({ ...prev, sortBy }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const sidebarContent = (
    <FiltersSidebar
      selectedCategories={filters.categories}
      priceRange={filters.priceRange}
      sortBy={filters.sortBy}
      onToggleCategory={handleToggleCategory}
      onChangePriceRange={handlePriceRangeChange}
      onChangeSort={handleSortChange}
      onResetFilters={handleResetFilters}
    />
  );

  if (isMobile) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
        <StoreHeader />
        <main>
          <MobileMenu
            products={products}
            isLoading={isLoading}
            loadError={loadError}
            onRetry={handleRetry}
            initialCategory={isValidCategory(initialCategory) ? initialCategory : undefined}
          />
        </main>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'grey.50',
      }}
    >
      <StoreHeader />

      <Box sx={{ flexGrow: 1 }}>
        <main>
          <SearchHeader
            value={filters.searchTerm}
            onSearch={handleSearch}
          />

          <Container maxWidth="lg" sx={{ py: { xs: 4, md: 5 } }}>
            <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
              <Grid
                size={{ xs: 12, md: 3 }}
                sx={{
                  display: { xs: 'none', md: 'block' },
                  position: { md: 'sticky' },
                  top: { md: 84 },
                }}
              >
                {sidebarContent}
              </Grid>

              <Grid size={{ xs: 12, md: 9 }}>
                {loadError ? (
                  <Alert
                    severity="error"
                    action={
                      <Button
                        color="inherit"
                        size="small"
                        onClick={handleRetry}
                      >
                        Tentar novamente
                      </Button>
                    }
                  >
                    {loadError}
                  </Alert>
                ) : (
                  <>
                    <ActiveFiltersBar
                      totalResults={filteredProducts.length}
                      searchTerm={filters.searchTerm}
                      selectedCategories={filters.categories}
                      priceRange={filters.priceRange}
                      sortBy={filters.sortBy}
                      onClearSearch={() => handleSearch('')}
                      onRemoveCategory={handleToggleCategory}
                      onResetPriceRange={() =>
                        handlePriceRangeChange([
                          DEFAULT_PRICE_RANGE[0],
                          DEFAULT_PRICE_RANGE[1],
                        ])
                      }
                      onResetAllFilters={handleResetFilters}
                      onChangeSort={handleSortChange}
                      onOpenMobileFilters={() => setMobileFiltersOpen(true)}
                    />

                    <ProductsGrid
                      products={paginatedProducts}
                      isLoading={isLoading}
                      page={page}
                      totalPages={totalPages}
                      cartQuantities={cartQuantities}
                      onPageChange={setPage}
                      onAddToCart={addItem}
                      onUpdateQuantity={updateQuantity}
                      onResetFilters={handleResetFilters}
                    />
                  </>
                )}
              </Grid>
            </Grid>
          </Container>
        </main>
      </Box>

      <Drawer
        anchor="left"
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        sx={{ display: { md: 'none' } }}
      >
        <Box sx={{ width: 290, p: 2 }}>{sidebarContent}</Box>
      </Drawer>

      <Footer />
    </Box>
  );
};
