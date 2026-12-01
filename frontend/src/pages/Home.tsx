import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useIsMobile } from '../hooks/useIsMobile';
import { Box } from '@mui/material';
import { StoreHeader } from '../components/layout/StoreHeader';
import { Footer } from '../components/layout/Footer';
import { HeroSection } from '../components/home/HeroSection';
import { CategoriesSection } from '../components/home/CategoriesSection';
import { StoreLocationSection } from '../components/home/StoreLocationSection';
import { listPublicProducts } from '../services/productsService';
import type { ProductCategory } from '../types/Product';

export const Home = () => {
  const navigate = useNavigate();
  const { hash, key } = useLocation();
  const isMobile = useIsMobile();
  // 'default' is the key of the page that opened the site, not of in-app navigation
  const goToMenu = isMobile && !hash && key === 'default';
  const [countsByCategory, setCountsByCategory] = useState<
    Partial<Record<ProductCategory, number>> | undefined
  >(undefined);
  const [totalProducts, setTotalProducts] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!hash) return;
    const element = document.querySelector(hash);
    element?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  useEffect(() => {
    let isMounted = true;

    const loadCounts = async () => {
      try {
        const products = await listPublicProducts();
        if (!isMounted) return;

        const availableProducts = products.filter((p) => p.status === 'available');
        const counts: Record<ProductCategory, number> = {
          beers: 0,
          spirits: 0,
          'soft-drinks': 0,
          snacks: 0,
          ice: 0,
        };
        for (const product of availableProducts) {
          counts[product.category] = (counts[product.category] ?? 0) + 1;
        }
        setCountsByCategory(counts);
        setTotalProducts(availableProducts.length);
      } catch {
        // Mantém os cards clicáveis com fallback "Ver produtos"
      }
    };

    void loadCounts();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectCategory = (categoryId: ProductCategory) => {
    void navigate(`/produtos?categoria=${categoryId}`);
  };

  if (goToMenu) return <Navigate to="/produtos" replace />;

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <StoreHeader />

      <Box sx={{ flexGrow: 1 }}>
        <main>
          <HeroSection totalProducts={totalProducts} />
          <CategoriesSection
            countsByCategory={countsByCategory}
            onSelectCategory={handleSelectCategory}
          />
          <StoreLocationSection />
        </main>
      </Box>

      <Footer />
    </Box>
  );
};
