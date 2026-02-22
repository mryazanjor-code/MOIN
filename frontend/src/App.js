import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { initializeSystem } from './services/api';

// Layout
import MainLayout from './components/MainLayout';

// Pages
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import SuppliersPage from './pages/SuppliersPage';
import EmployeesPage from './pages/EmployeesPage';
import SalesRepsPage from './pages/SalesRepsPage';
import ProductsPage from './pages/ProductsPage';
import WarehousesPage from './pages/WarehousesPage';
import SaleInvoicesPage from './pages/SaleInvoicesPage';
import PurchaseInvoicesPage from './pages/PurchaseInvoicesPage';
import ExpensesPage from './pages/ExpensesPage';
import VouchersPage from './pages/VouchersPage';
import ReturnsPage from './pages/ReturnsPage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';
import ActivityLogsPage from './pages/ActivityLogsPage';
import SettingsPage from './pages/SettingsPage';

import './App.css';

// Protected Route Component
const ProtectedRoute = ({ children, adminOnly = false, permission = null }) => {
  const { user, loading, isAdmin, hasPermission } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-400">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  // Check specific permission if required
  if (permission && !isAdmin() && !hasPermission(permission)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Public Route Component (redirect to dashboard if logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Analytics placeholder page
const AnalyticsPage = () => (
  <div className="space-y-6 animate-fadeIn" data-testid="analytics-page">
    <h1 className="text-3xl font-bold text-white">التحليلات المتقدمة</h1>
    <p className="text-zinc-400">قريباً - تحليلات متقدمة للبيانات</p>
  </div>
);

function AppContent() {
  useEffect(() => {
    // Initialize system on first load
    const init = async () => {
      try {
        await initializeSystem();
      } catch (error) {
        console.log('System already initialized or error:', error);
      }
    };
    init();
  }, []);

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        } />

        {/* Protected Routes */}
        <Route path="/" element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="suppliers" element={<SuppliersPage />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="sales-reps" element={<SalesRepsPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="warehouses" element={<WarehousesPage />} />
          <Route path="sale-invoices" element={<SaleInvoicesPage />} />
          <Route path="purchase-invoices" element={<PurchaseInvoicesPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="vouchers" element={<VouchersPage />} />
          <Route path="returns" element={<ReturnsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          
          {/* Admin Only Routes */}
          <Route path="users" element={
            <ProtectedRoute adminOnly>
              <UsersPage />
            </ProtectedRoute>
          } />
          <Route path="activity-logs" element={
            <ProtectedRoute adminOnly>
              <ActivityLogsPage />
            </ProtectedRoute>
          } />
          <Route path="settings" element={
            <ProtectedRoute adminOnly>
              <SettingsPage />
            </ProtectedRoute>
          } />
        </Route>

        {/* Catch all - redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>

      {/* Toast notifications */}
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: '#18181b',
            color: '#fafafa',
            border: '1px solid #27272a',
          },
          className: 'rtl',
        }}
        richColors
        closeButton
      />
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
