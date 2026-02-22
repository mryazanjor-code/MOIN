import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  Truck,
  Building2,
  UserCheck,
  Package,
  Warehouse,
  FileText,
  ShoppingCart,
  Receipt,
  CreditCard,
  BarChart3,
  Settings,
  UserCog,
  Activity,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Bell,
  RefreshCw
} from 'lucide-react';
import { getStockAlerts } from '../services/api';

const COMPANY_LOGO = "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png";

const NavItem = ({ to, icon: Icon, label, onClick }) => {
  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="nav-item w-full text-right"
        data-testid={`nav-${to || 'action'}`}
      >
        <Icon size={20} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <NavLink
      to={to}
      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
      data-testid={`nav-${to}`}
    >
      <Icon size={20} />
      <span>{label}</span>
    </NavLink>
  );
};

const NavSection = ({ title, children }) => (
  <div className="mb-4">
    <p className="text-zinc-600 text-xs font-medium px-4 mb-2 uppercase tracking-wider">{title}</p>
    {children}
  </div>
);

export default function MainLayout() {
  const { user, logout, isAdmin, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stockAlerts, setStockAlerts] = useState([]);
  const [showAlerts, setShowAlerts] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const fetchAlerts = async () => {
    try {
      const alerts = await getStockAlerts();
      setStockAlerts(alerts);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  };

  React.useEffect(() => {
    fetchAlerts();
    // Refresh alerts every 5 minutes
    const interval = setInterval(fetchAlerts, 300000);
    return () => clearInterval(interval);
  }, []);

  // Helper to check if user can access a section
  const canAccess = (permission) => {
    if (isAdmin()) return true;
    return hasPermission(permission);
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-zinc-950/95 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="text-zinc-400 hover:text-yellow-500 p-2 bg-zinc-800 rounded-lg"
          data-testid="mobile-menu-toggle"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <div className="flex items-center gap-2">
          <img src={COMPANY_LOGO} alt="MOIN" className="h-8 w-8 rounded-full" />
          <span className="text-yellow-500 font-bold text-sm">MOIN</span>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowAlerts(!showAlerts)}
            className="text-zinc-400 hover:text-yellow-500 p-2 relative"
            data-testid="alerts-button"
          >
            <Bell size={24} />
            {stockAlerts.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-xs text-white flex items-center justify-center">
                {stockAlerts.length > 9 ? '9+' : stockAlerts.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/60 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed right-0 top-0 h-full w-72 bg-zinc-950/98 backdrop-blur-lg border-l border-zinc-800 z-40 transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'} overflow-y-auto`}>
        {/* Logo Section */}
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <img src={COMPANY_LOGO} alt="MOIN" className="h-12 w-12 rounded-full" />
            <div>
              <h1 className="text-white font-bold">MOIN</h1>
              <p className="text-yellow-500 text-xs">International Trade</p>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div className="p-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center">
              <UserCheck size={20} className="text-yellow-500" />
            </div>
            <div>
              <p className="text-white font-medium text-sm">{user?.full_name || 'مستخدم'}</p>
              <p className="text-zinc-500 text-xs">{user?.role === 'admin' ? 'مسؤول النظام' : 'مستخدم'}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-2 overflow-y-auto h-[calc(100vh-280px)]">
          <NavSection title="الرئيسية">
            <NavItem to="/dashboard" icon={LayoutDashboard} label="لوحة التحكم" />
            {canAccess('reports') && <NavItem to="/analytics" icon={BarChart3} label="التحليلات المتقدمة" />}
          </NavSection>

          <NavSection title="الأطراف">
            {canAccess('customers') && <NavItem to="/customers" icon={Users} label="العملاء" />}
            {canAccess('suppliers') && <NavItem to="/suppliers" icon={Truck} label="الموردين" />}
            {canAccess('employees') && <NavItem to="/employees" icon={Building2} label="الموظفين" />}
            {canAccess('sales_reps') && <NavItem to="/sales-reps" icon={UserCheck} label="المندوبين" />}
          </NavSection>

          <NavSection title="المخزون">
            {canAccess('products') && <NavItem to="/products" icon={Package} label="المنتجات" />}
            {canAccess('warehouses') && <NavItem to="/warehouses" icon={Warehouse} label="المستودعات" />}
          </NavSection>

          <NavSection title="الفواتير">
            {canAccess('sale_invoices') && <NavItem to="/sale-invoices" icon={FileText} label="فواتير البيع" />}
            {canAccess('purchase_invoices') && <NavItem to="/purchase-invoices" icon={ShoppingCart} label="فواتير الشراء" />}
            {canAccess('expenses') && <NavItem to="/expenses" icon={Receipt} label="المصاريف" />}
            {canAccess('vouchers') && <NavItem to="/vouchers" icon={CreditCard} label="قيود القبض والصرف" />}
            {canAccess('returns') && <NavItem to="/returns" icon={RefreshCw} label="المرتجعات" />}
          </NavSection>

          <NavSection title="التقارير">
            {canAccess('reports') && <NavItem to="/reports" icon={BarChart3} label="التقارير" />}
          </NavSection>

          {isAdmin() && (
            <NavSection title="إدارة النظام">
              <NavItem to="/users" icon={UserCog} label="إدارة المستخدمين" />
              <NavItem to="/activity-logs" icon={Activity} label="سجل النشاط" />
              <NavItem to="/settings" icon={Settings} label="الإعدادات" />
            </NavSection>
          )}
        </nav>

        {/* Logout Button */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-zinc-800 bg-zinc-950">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-zinc-400 hover:text-red-500 py-2 transition-colors"
            data-testid="logout-button"
          >
            <LogOut size={20} />
            <span>تسجيل الخروج</span>
          </button>
          <p className="text-center text-zinc-700 text-xs mt-3">Made with Emergent</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:mr-72 min-h-screen pt-16 lg:pt-0 pb-4">
        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-zinc-800 bg-zinc-950/50 backdrop-blur sticky top-0 z-30">
          <div>
            {/* Breadcrumb or page title will be here */}
          </div>
          <div className="flex items-center gap-4">
            {/* Stock Alerts */}
            <div className="relative">
              <button
                onClick={() => setShowAlerts(!showAlerts)}
                className="relative p-2 text-zinc-400 hover:text-yellow-500 transition-colors"
                data-testid="desktop-alerts-button"
              >
                <Bell size={22} />
                {stockAlerts.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
                )}
              </button>

              {/* Alerts Dropdown */}
              {showAlerts && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden z-50">
                  <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                    <h3 className="font-semibold text-white">تنبيهات المخزون</h3>
                    <span className="bg-red-500/20 text-red-500 text-xs px-2 py-1 rounded-full">
                      {stockAlerts.length}
                    </span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {stockAlerts.length === 0 ? (
                      <p className="p-4 text-zinc-500 text-center text-sm">لا توجد تنبيهات</p>
                    ) : (
                      stockAlerts.map((alert, index) => (
                        <div key={index} className="p-3 border-b border-zinc-800/50 hover:bg-zinc-800/50 transition-colors">
                          <p className="text-white text-sm font-medium">{alert.product_name}</p>
                          <p className="text-zinc-500 text-xs mt-1">
                            الكمية: <span className="text-red-500">{alert.quantity}</span> / الحد الأدنى: {alert.min_quantity}
                          </p>
                          <p className="text-zinc-600 text-xs">{alert.warehouse_name}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="flex items-center gap-3 pr-4 border-r border-zinc-800">
              <div className="text-left">
                <p className="text-white text-sm font-medium">{user?.full_name}</p>
                <p className="text-zinc-500 text-xs">{user?.role === 'admin' ? 'مسؤول النظام' : 'مستخدم'}</p>
              </div>
              <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <UserCheck size={20} className="text-yellow-500" />
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-6 lg:p-8">
          <Outlet />
        </div>
      </main>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Click outside to close alerts */}
      {showAlerts && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowAlerts(false)}
        />
      )}
    </div>
  );
}
