import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { CartDrawer } from './components/cart/CartDrawer';
import { CartFeedbackSnackbar } from './components/cart/CartFeedbackSnackbar';
import { MobileCartBar } from './components/cart/MobileCartBar';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { Home } from './pages/Home';
import { Products } from './pages/Products';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLogin } from './pages/AdminLogin';
import { AdminProducts } from './pages/AdminProducts';
import { AdminSales } from './pages/AdminSales';
import { AdminFinance } from './pages/AdminFinance';

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/produtos" element={<Products />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/produtos" element={<AdminProducts />} />
              <Route path="/admin/vendas" element={<AdminSales />} />
              <Route path="/admin/financeiro" element={<AdminFinance />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <MobileCartBar />
        </BrowserRouter>
        <CartDrawer />
        <CartFeedbackSnackbar />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
