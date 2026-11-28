import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'
import { LocationProvider } from './context/LocationContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LocationModal from './components/LocationModal'
import CartConflictModal from './components/CartConflictModal'
import ProtectedRoute from './components/ProtectedRoute'

import HomePage from './pages/HomePage'
import RestaurantsPage from './pages/RestaurantsPage'
import RestaurantDetailPage from './pages/RestaurantDetailPage'
import CartCheckoutPage from './pages/CartCheckoutPage'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'
import ProfilePage from './pages/ProfilePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AdminLoginPage from './pages/AdminLoginPage'
import OwnerDashboardPage from './pages/OwnerDashboardPage'
import AdminDashboardPage from './pages/AdminDashboardPage'

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-display font-extrabold text-4xl text-charcoal-900">Page Not Found</h1>
      <p className="text-sm text-charcoal-600">
        The page you’re looking for doesn’t exist or may have moved.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 rounded-xl bg-coral-500 text-white text-sm font-bold"
      >
        Back to Home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <CartProvider>
              <div className="min-h-screen flex flex-col bg-cream-100">
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/restaurants" element={<RestaurantsPage />} />
                    <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
                    <Route path="/cart" element={<CartCheckoutPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/admin/login" element={<AdminLoginPage />} />

                    <Route
                      path="/orders"
                      element={
                        <ProtectedRoute allowedRoles={['customer']}>
                          <OrdersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/orders/:id"
                      element={
                        <ProtectedRoute allowedRoles={['customer', 'owner', 'admin']}>
                          <OrderDetailPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute allowedRoles={['customer']}>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/owner"
                      element={
                        <ProtectedRoute allowedRoles={['owner']}>
                          <OwnerDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </main>
                <Footer />
                <LocationModal />
                <CartConflictModal />
              </div>
            </CartProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
