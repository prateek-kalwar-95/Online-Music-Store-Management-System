import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { useAuthStore } from '@/stores/authStore';
import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { ProtectedAdminRoute, ProtectedCustomerRoute } from '@/routes/ProtectedRoute';

// Auth pages
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';

// Customer pages
import { HomePage } from '@/pages/customer/HomePage';
import { CatalogPage } from '@/pages/customer/CatalogPage';
import { SearchResultsPage } from '@/pages/customer/SearchResultsPage';
import { MusicDetailsPage } from '@/pages/customer/MusicDetailsPage';
import { AlbumDetailsPage } from '@/pages/customer/AlbumDetailsPage';
import { CartPage } from '@/pages/customer/CartPage';
import { CheckoutPage } from '@/pages/customer/CheckoutPage';
import { DemoPaymentGatewayPage } from '@/pages/customer/DemoPaymentGatewayPage';
import { PaymentSuccessPage } from '@/pages/customer/PaymentSuccessPage';
import { PaymentFailurePage } from '@/pages/customer/PaymentFailurePage';
import { OrderHistoryPage } from '@/pages/customer/OrderHistoryPage';
import { OrderDetailsPage } from '@/pages/customer/OrderDetailsPage';
import { PurchasedLibraryPage } from '@/pages/customer/PurchasedLibraryPage';
import { ProfilePage } from '@/pages/customer/ProfilePage';
import { AboutPage } from '@/pages/customer/AboutPage';
import { NotFoundPage } from '@/pages/customer/NotFoundPage';

// Admin pages
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminMusicListPage } from '@/pages/admin/AdminMusicListPage';
import { AdminMusicFormPage } from '@/pages/admin/AdminMusicFormPage';
import { AdminArtistsPage } from '@/pages/admin/AdminArtistsPage';
import { AdminAlbumsPage } from '@/pages/admin/AdminAlbumsPage';
import { AdminGenresPage } from '@/pages/admin/AdminGenresPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Customer & Public Storefront Routes */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route path="/music/:id" element={<MusicDetailsPage />} />
            <Route path="/albums/:id" element={<AlbumDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Protected Customer Routes */}
            <Route element={<ProtectedCustomerRoute />}>
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/payment/:orderId" element={<DemoPaymentGatewayPage />} />
              <Route path="/payment-success/:orderId" element={<PaymentSuccessPage />} />
              <Route path="/payment-failure/:orderId" element={<PaymentFailurePage />} />
              <Route path="/orders" element={<OrderHistoryPage />} />
              <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
              <Route path="/library" element={<PurchasedLibraryPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Protected Admin Console Routes */}
          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="music" element={<AdminMusicListPage />} />
              <Route path="music/new" element={<AdminMusicFormPage />} />
              <Route path="music/:id/edit" element={<AdminMusicFormPage />} />
              <Route path="artists" element={<AdminArtistsPage />} />
              <Route path="albums" element={<AdminAlbumsPage />} />
              <Route path="genres" element={<AdminGenresPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>

      <Toaster theme="dark" position="top-right" richColors />
    </QueryClientProvider>
  );
}

export default App;
