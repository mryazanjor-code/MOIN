import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Truck, 
  Package, 
  Warehouse, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  ShoppingCart,
  FileText,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  RefreshCw
} from 'lucide-react';
import { getDashboardStats, getStockAlerts } from '../services/api';
import { useNavigate } from 'react-router-dom';

const StatCard = ({ title, value, icon: Icon, trend, trendValue, color = 'yellow' }) => {
  const colorClasses = {
    yellow: 'text-yellow-500 bg-yellow-500/10',
    green: 'text-green-500 bg-green-500/10',
    red: 'text-red-500 bg-red-500/10',
    blue: 'text-blue-500 bg-blue-500/10'
  };

  return (
    <div className="stat-card animate-fadeIn" data-testid={`stat-${title}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-zinc-400 text-sm mb-1">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {trendValue !== undefined && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
              {trend === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span>{trendValue}%</span>
              <span className="text-zinc-500">من الشهر السابق</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
};

const RecentInvoiceItem = ({ invoice, type }) => {
  const navigate = useNavigate();
  
  return (
    <div 
      className="flex items-center justify-between py-3 border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/30 px-3 rounded-lg cursor-pointer transition-colors"
      onClick={() => navigate(type === 'sale' ? `/sale-invoices` : `/purchase-invoices`)}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${type === 'sale' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'}`}>
          {type === 'sale' ? <FileText size={18} /> : <ShoppingCart size={18} />}
        </div>
        <div>
          <p className="text-white text-sm font-medium">{invoice.invoice_number}</p>
          <p className="text-zinc-500 text-xs">{type === 'sale' ? invoice.customer_name : invoice.supplier_name}</p>
        </div>
      </div>
      <div className="text-left">
        <p className="text-green-500 font-semibold">${invoice.total?.toFixed(2)}</p>
        <p className="text-zinc-600 text-xs">{new Date(invoice.created_at).toLocaleDateString('ar-SA')}</p>
      </div>
    </div>
  );
};

const AlertItem = ({ alert }) => (
  <div className="flex items-center gap-3 py-2 px-3 bg-red-500/5 rounded-lg border border-red-500/20">
    <AlertTriangle size={18} className="text-red-500" />
    <div className="flex-1">
      <p className="text-white text-sm">{alert.product_name}</p>
      <p className="text-zinc-500 text-xs">
        {alert.warehouse_name} - الكمية: <span className="text-red-500">{alert.quantity}</span>
      </p>
    </div>
  </div>
);

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [statsData, alertsData] = await Promise.all([
        getDashboardStats(),
        getStockAlerts()
      ]);
      setStats(statsData);
      setAlerts(alertsData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-400">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn" data-testid="dashboard-page">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">لوحة التحكم</h1>
          <p className="text-zinc-400 mt-1">مرحباً بك في نظام MOIN لإدارة المحاسبة والمستودعات</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-outline flex items-center gap-2"
          data-testid="refresh-dashboard-btn"
        >
          <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
          تحديث
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="إجمالي المبيعات"
          value={`$${stats?.sales?.total?.toFixed(2) || '0.00'}`}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="مبيعات الشهر"
          value={`$${stats?.sales?.month?.toFixed(2) || '0.00'}`}
          icon={DollarSign}
          color="yellow"
        />
        <StatCard
          title="المشتريات"
          value={`$${stats?.purchases?.total?.toFixed(2) || '0.00'}`}
          icon={ShoppingCart}
          color="blue"
        />
        <StatCard
          title="صافي الربح"
          value={`$${stats?.profit?.total?.toFixed(2) || '0.00'}`}
          icon={stats?.profit?.total >= 0 ? TrendingUp : TrendingDown}
          color={stats?.profit?.total >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div 
          className="stat-card cursor-pointer hover:border-yellow-500/50"
          onClick={() => navigate('/customers')}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-500/10 rounded-lg">
              <Users size={20} className="text-yellow-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats?.counts?.customers || 0}</p>
              <p className="text-zinc-500 text-sm">العملاء</p>
            </div>
          </div>
        </div>
        
        <div 
          className="stat-card cursor-pointer hover:border-yellow-500/50"
          onClick={() => navigate('/suppliers')}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Truck size={20} className="text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats?.counts?.suppliers || 0}</p>
              <p className="text-zinc-500 text-sm">الموردين</p>
            </div>
          </div>
        </div>
        
        <div 
          className="stat-card cursor-pointer hover:border-yellow-500/50"
          onClick={() => navigate('/products')}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/10 rounded-lg">
              <Package size={20} className="text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats?.counts?.products || 0}</p>
              <p className="text-zinc-500 text-sm">المنتجات</p>
            </div>
          </div>
        </div>
        
        <div 
          className="stat-card cursor-pointer hover:border-yellow-500/50"
          onClick={() => navigate('/warehouses')}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Warehouse size={20} className="text-purple-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats?.counts?.warehouses || 0}</p>
              <p className="text-zinc-500 text-sm">المستودعات</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Sales */}
        <div className="lg:col-span-2 stat-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">آخر فواتير البيع</h2>
            <button 
              onClick={() => navigate('/sale-invoices')}
              className="text-yellow-500 text-sm hover:underline"
            >
              عرض الكل
            </button>
          </div>
          <div className="space-y-1">
            {stats?.recent_sales?.length > 0 ? (
              stats.recent_sales.map((invoice, index) => (
                <RecentInvoiceItem key={index} invoice={invoice} type="sale" />
              ))
            ) : (
              <p className="text-zinc-500 text-center py-8">لا توجد فواتير بيع حديثة</p>
            )}
          </div>
        </div>

        {/* Stock Alerts */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-500" />
              تنبيهات المخزون
            </h2>
            {alerts.length > 0 && (
              <span className="bg-red-500/20 text-red-500 text-xs px-2 py-1 rounded-full">
                {alerts.length}
              </span>
            )}
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {alerts.length > 0 ? (
              alerts.map((alert, index) => (
                <AlertItem key={index} alert={alert} />
              ))
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Package size={24} className="text-green-500" />
                </div>
                <p className="text-zinc-500">لا توجد تنبيهات</p>
                <p className="text-zinc-600 text-sm">جميع المنتجات في مستويات آمنة</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Purchases */}
      <div className="stat-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">آخر فواتير الشراء</h2>
          <button 
            onClick={() => navigate('/purchase-invoices')}
            className="text-yellow-500 text-sm hover:underline"
          >
            عرض الكل
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats?.recent_purchases?.length > 0 ? (
            stats.recent_purchases.map((invoice, index) => (
              <div key={index} className="bg-zinc-800/30 rounded-lg p-4 border border-zinc-800/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-yellow-500 font-mono text-sm">{invoice.invoice_number}</span>
                  <span className="text-green-500 font-semibold">${invoice.total?.toFixed(2)}</span>
                </div>
                <p className="text-white text-sm">{invoice.supplier_name}</p>
                <p className="text-zinc-500 text-xs mt-1">{new Date(invoice.created_at).toLocaleDateString('ar-SA')}</p>
              </div>
            ))
          ) : (
            <p className="text-zinc-500 col-span-full text-center py-8">لا توجد فواتير شراء حديثة</p>
          )}
        </div>
      </div>
    </div>
  );
}
