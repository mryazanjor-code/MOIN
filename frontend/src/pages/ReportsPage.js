import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, TrendingDown, DollarSign, Package, Users, Warehouse, FileText, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { getSalesReport, getPurchasesReport, getExpensesReport, getSalesRepsReport, getInventoryReport, getProfitLossReport, getWarehouses } from '../services/api';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

const COMPANY_LOGO = "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png";

// Print Report Function
const printReport = (title, content, dateRange) => {
  const printWindow = window.open('', '_blank');
  const dateFrom = dateRange?.from ? new Date(dateRange.from).toLocaleDateString('ar-SA') : 'غير محدد';
  const dateTo = dateRange?.to ? new Date(dateRange.to).toLocaleDateString('ar-SA') : 'غير محدد';
  const currentDate = new Date().toLocaleDateString('ar-SA');
  const currentTime = new Date().toLocaleTimeString('ar-SA');
  
  printWindow.document.write(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>${title} - MOIN International Trade</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Cairo', sans-serif; 
          direction: rtl; 
          padding: 20px; 
          background: #fff;
          color: #1a1a1a;
        }
        .header { 
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          border-bottom: 3px solid #eab308; 
          padding-bottom: 20px; 
          margin-bottom: 30px; 
        }
        .logo { height: 70px; }
        .company-info { text-align: left; }
        .company-name { font-size: 24px; font-weight: 700; color: #1a1a1a; }
        .company-subtitle { font-size: 14px; color: #666; }
        .report-title { 
          text-align: center; 
          font-size: 28px; 
          font-weight: 700; 
          color: #1a1a1a; 
          margin-bottom: 20px;
          padding: 15px;
          background: linear-gradient(135deg, #fef3c7, #fde68a);
          border-radius: 10px;
        }
        .date-range { 
          text-align: center; 
          color: #666; 
          margin-bottom: 30px; 
          font-size: 14px;
          padding: 10px;
          background: #f9fafb;
          border-radius: 8px;
        }
        .summary-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin-bottom: 30px;
        }
        .summary-card {
          background: linear-gradient(135deg, #f8fafc, #f1f5f9);
          padding: 20px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          text-align: center;
        }
        .summary-card .label { font-size: 12px; color: #64748b; margin-bottom: 5px; }
        .summary-card .value { font-size: 24px; font-weight: 700; color: #1e293b; }
        .summary-card.positive .value { color: #16a34a; }
        .summary-card.negative .value { color: #dc2626; }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-top: 20px;
          font-size: 13px;
        }
        th { 
          background: linear-gradient(135deg, #1e293b, #334155); 
          color: white; 
          padding: 12px 8px; 
          text-align: right;
          font-weight: 600;
        }
        td { 
          padding: 10px 8px; 
          border-bottom: 1px solid #e2e8f0; 
          text-align: right;
        }
        tr:nth-child(even) { background: #f8fafc; }
        tr:hover { background: #fef3c7; }
        .text-green { color: #16a34a; font-weight: 600; }
        .text-red { color: #dc2626; font-weight: 600; }
        .text-yellow { color: #ca8a04; font-weight: 600; }
        .footer { 
          margin-top: 40px; 
          padding-top: 20px; 
          border-top: 2px solid #e2e8f0; 
          text-align: center; 
          color: #64748b;
          font-size: 12px;
        }
        .profit-loss-table { margin-top: 20px; }
        .profit-loss-table .row {
          display: flex;
          justify-content: space-between;
          padding: 12px 15px;
          border-bottom: 1px solid #e2e8f0;
        }
        .profit-loss-table .row.total {
          background: linear-gradient(135deg, #fef3c7, #fde68a);
          font-weight: 700;
          font-size: 16px;
          border-radius: 8px;
          margin-top: 10px;
        }
        .profit-loss-table .row.subtotal {
          background: #f1f5f9;
          font-weight: 600;
        }
        @media print {
          body { padding: 10px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <img src="${COMPANY_LOGO}" alt="Logo" class="logo" />
        <div class="company-info">
          <div class="company-name">MOIN International Trade</div>
          <div class="company-subtitle">نظام إدارة المحاسبة والمستودعات</div>
        </div>
      </div>
      <div class="report-title">${title}</div>
      <div class="date-range">
        <strong>الفترة:</strong> من ${dateFrom} إلى ${dateTo} | 
        <strong>تاريخ الطباعة:</strong> ${currentDate} - ${currentTime}
      </div>
      ${content}
      <div class="footer">
        <p>تم إنشاء هذا التقرير بواسطة نظام MOIN للتجارة الدولية</p>
        <p>© ${new Date().getFullYear()} جميع الحقوق محفوظة</p>
      </div>
    </body>
    </html>
  `);
  printWindow.document.close();
  setTimeout(() => { printWindow.print(); }, 500);
};

const ReportCard = ({ title, icon: Icon, value, subtitle, color = 'yellow', trend }) => (
  <div className="stat-card">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-zinc-400 text-sm mb-1">{title}</p>
        <p className={`text-2xl font-bold text-${color}-500`}>{value}</p>
        {subtitle && <p className="text-zinc-500 text-xs mt-1">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl bg-${color}-500/10`}><Icon size={24} className={`text-${color}-500`} /></div>
    </div>
    {trend !== undefined && (
      <div className={`flex items-center gap-1 mt-2 text-sm ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
        {trend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
        <span>{Math.abs(trend).toFixed(1)}%</span>
      </div>
    )}
  </div>
);

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  
  const [salesReport, setSalesReport] = useState(null);
  const [purchasesReport, setPurchasesReport] = useState(null);
  const [expensesReport, setExpensesReport] = useState(null);
  const [salesRepsReport, setSalesRepsReport] = useState([]);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [profitLossReport, setProfitLossReport] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = { from_date: dateRange.from, to_date: dateRange.to };
      const [sales, purchases, expenses, reps, profit, whs] = await Promise.all([
        getSalesReport(params), getPurchasesReport(params), getExpensesReport(params),
        getSalesRepsReport(params), getProfitLossReport(params), getWarehouses()
      ]);
      setSalesReport(sales); setPurchasesReport(purchases); setExpensesReport(expenses);
      setSalesRepsReport(reps); setProfitLossReport(profit); setWarehouses(whs);
    } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  const fetchInventory = async () => {
    try { const data = await getInventoryReport(selectedWarehouse); setInventoryReport(data); }
    catch (error) { toast.error(error.message); }
  };

  useEffect(() => { fetchReports(); }, [dateRange]);
  useEffect(() => { fetchInventory(); }, [selectedWarehouse]);

  const exportToExcel = (data, filename, headers) => {
    try {
      // Prepare data for Excel
      let excelData = [];
      
      if (Array.isArray(data)) {
        excelData = data.map(item => {
          const row = {};
          headers.forEach(h => {
            row[h.label] = item[h.key] !== undefined ? item[h.key] : '';
          });
          return row;
        });
      } else {
        excelData = [data];
      }
      
      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'التقرير');
      
      // Set RTL direction and column widths
      ws['!cols'] = headers.map(() => ({ wch: 20 }));
      
      // Generate Excel file
      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(blob, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast.success('تم تصدير التقرير إلى Excel بنجاح');
    } catch (error) {
      toast.error('حدث خطأ أثناء التصدير');
      console.error(error);
    }
  };

  const exportSalesReport = () => {
    if (!salesReport?.invoices?.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    const headers = [
      { key: 'invoice_number', label: 'رقم الفاتورة' },
      { key: 'customer_name', label: 'العميل' },
      { key: 'sales_rep_name', label: 'المندوب' },
      { key: 'total', label: 'الإجمالي' },
      { key: 'created_at', label: 'التاريخ' }
    ];
    const data = salesReport.invoices.map(inv => ({
      ...inv,
      created_at: new Date(inv.created_at).toLocaleDateString('ar-SA')
    }));
    exportToExcel(data, 'تقرير_المبيعات', headers);
  };

  const exportPurchasesReport = () => {
    if (!purchasesReport?.invoices?.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    const headers = [
      { key: 'invoice_number', label: 'رقم الفاتورة' },
      { key: 'supplier_name', label: 'المورد' },
      { key: 'warehouse_name', label: 'المستودع' },
      { key: 'total', label: 'الإجمالي' },
      { key: 'created_at', label: 'التاريخ' }
    ];
    const data = purchasesReport.invoices.map(inv => ({
      ...inv,
      created_at: new Date(inv.created_at).toLocaleDateString('ar-SA')
    }));
    exportToExcel(data, 'تقرير_المشتريات', headers);
  };

  const exportSalesRepsReport = () => {
    if (!salesRepsReport?.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    const headers = [
      { key: 'name', label: 'المندوب' },
      { key: 'sales_count', label: 'عدد الفواتير' },
      { key: 'total_sales', label: 'إجمالي المبيعات' },
      { key: 'total_returns', label: 'إجمالي المرتجعات' },
      { key: 'net_sales', label: 'صافي المبيعات' },
      { key: 'commission_amount', label: 'العمولة' }
    ];
    exportToExcel(salesRepsReport, 'تقرير_المندوبين', headers);
  };

  const exportInventoryReport = () => {
    if (!inventoryReport?.stock?.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    const headers = [
      { key: 'product_name', label: 'المنتج' },
      { key: 'product_barcode', label: 'الباركود' },
      { key: 'warehouse_name', label: 'المستودع' },
      { key: 'quantity', label: 'الكمية' },
      { key: 'purchase_price', label: 'سعر الشراء' },
      { key: 'sale_price', label: 'سعر البيع' },
      { key: 'total_value', label: 'القيمة الإجمالية' }
    ];
    exportToExcel(inventoryReport.stock, 'تقرير_المخزون', headers);
  };

  const exportProfitLossReport = () => {
    if (!profitLossReport) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    const data = [
      { البند: 'إجمالي المبيعات', القيمة: profitLossReport.revenue?.sales || 0 },
      { البند: 'المرتجعات', القيمة: -(profitLossReport.revenue?.returns || 0) },
      { البند: 'صافي المبيعات', القيمة: profitLossReport.revenue?.net_sales || 0 },
      { البند: 'تكلفة البضاعة المباعة', القيمة: -(profitLossReport.costs?.purchases || 0) },
      { البند: 'مجمل الربح', القيمة: profitLossReport.costs?.gross_profit || 0 },
      { البند: 'المصاريف التشغيلية', القيمة: -(profitLossReport.expenses?.total || 0) },
      { البند: 'صافي الربح/الخسارة', القيمة: profitLossReport.net_profit || 0 }
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'الأرباح والخسائر');
    ws['!cols'] = [{ wch: 25 }, { wch: 15 }];
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `تقرير_الأرباح_والخسائر_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('تم تصدير التقرير إلى Excel بنجاح');
  };

  // Print Functions
  const printProfitLossReport = () => {
    if (!profitLossReport) {
      toast.error('لا توجد بيانات للطباعة');
      return;
    }
    const content = `
      <div class="summary-cards">
        <div class="summary-card positive"><div class="label">إجمالي المبيعات</div><div class="value">$${profitLossReport.revenue?.net_sales?.toFixed(2) || '0.00'}</div></div>
        <div class="summary-card"><div class="label">إجمالي المشتريات</div><div class="value">$${profitLossReport.costs?.purchases?.toFixed(2) || '0.00'}</div></div>
        <div class="summary-card negative"><div class="label">إجمالي المصاريف</div><div class="value">$${profitLossReport.expenses?.total?.toFixed(2) || '0.00'}</div></div>
        <div class="summary-card ${profitLossReport.net_profit >= 0 ? 'positive' : 'negative'}"><div class="label">صافي الربح</div><div class="value">$${profitLossReport.net_profit?.toFixed(2) || '0.00'}</div></div>
      </div>
      <div class="profit-loss-table">
        <div class="row"><span>إجمالي المبيعات</span><span class="text-green">$${profitLossReport.revenue?.sales?.toFixed(2)}</span></div>
        <div class="row"><span>المرتجعات</span><span class="text-red">-$${profitLossReport.revenue?.returns?.toFixed(2)}</span></div>
        <div class="row subtotal"><span>صافي المبيعات</span><span class="text-green">$${profitLossReport.revenue?.net_sales?.toFixed(2)}</span></div>
        <div class="row"><span>تكلفة البضاعة المباعة</span><span class="text-red">-$${profitLossReport.costs?.purchases?.toFixed(2)}</span></div>
        <div class="row subtotal"><span>مجمل الربح</span><span class="${profitLossReport.costs?.gross_profit >= 0 ? 'text-green' : 'text-red'}">$${profitLossReport.costs?.gross_profit?.toFixed(2)}</span></div>
        <div class="row"><span>المصاريف التشغيلية</span><span class="text-red">-$${profitLossReport.expenses?.total?.toFixed(2)}</span></div>
        <div class="row total"><span>صافي الربح/الخسارة</span><span class="${profitLossReport.net_profit >= 0 ? 'text-green' : 'text-red'}">$${profitLossReport.net_profit?.toFixed(2)}</span></div>
      </div>
    `;
    printReport('تقرير الأرباح والخسائر', content, dateRange);
  };

  const printSalesReport = () => {
    if (!salesReport?.invoices?.length) {
      toast.error('لا توجد بيانات للطباعة');
      return;
    }
    const content = `
      <div class="summary-cards">
        <div class="summary-card"><div class="label">عدد الفواتير</div><div class="value">${salesReport.summary?.count || 0}</div></div>
        <div class="summary-card positive"><div class="label">إجمالي المبيعات</div><div class="value">$${salesReport.summary?.total?.toFixed(2) || '0.00'}</div></div>
        <div class="summary-card negative"><div class="label">إجمالي الخصومات</div><div class="value">$${salesReport.summary?.discount?.toFixed(2) || '0.00'}</div></div>
      </div>
      <table>
        <thead><tr><th>رقم الفاتورة</th><th>العميل</th><th>المندوب</th><th>الإجمالي</th><th>التاريخ</th></tr></thead>
        <tbody>
          ${salesReport.invoices.map(inv => `
            <tr>
              <td class="text-yellow">${inv.invoice_number}</td>
              <td>${inv.customer_name}</td>
              <td>${inv.sales_rep_name}</td>
              <td class="text-green">$${inv.total?.toFixed(2)}</td>
              <td>${new Date(inv.created_at).toLocaleDateString('ar-SA')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('تقرير المبيعات', content, dateRange);
  };

  const printPurchasesReport = () => {
    if (!purchasesReport?.invoices?.length) {
      toast.error('لا توجد بيانات للطباعة');
      return;
    }
    const content = `
      <div class="summary-cards">
        <div class="summary-card"><div class="label">عدد الفواتير</div><div class="value">${purchasesReport.summary?.count || 0}</div></div>
        <div class="summary-card"><div class="label">إجمالي المشتريات</div><div class="value">$${purchasesReport.summary?.total?.toFixed(2) || '0.00'}</div></div>
      </div>
      <table>
        <thead><tr><th>رقم الفاتورة</th><th>المورد</th><th>المستودع</th><th>الإجمالي</th><th>التاريخ</th></tr></thead>
        <tbody>
          ${purchasesReport.invoices.map(inv => `
            <tr>
              <td class="text-yellow">${inv.invoice_number}</td>
              <td>${inv.supplier_name}</td>
              <td>${inv.warehouse_name}</td>
              <td class="text-green">$${inv.total?.toFixed(2)}</td>
              <td>${new Date(inv.created_at).toLocaleDateString('ar-SA')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('تقرير المشتريات', content, dateRange);
  };

  const printExpensesReport = () => {
    if (!expensesReport) {
      toast.error('لا توجد بيانات للطباعة');
      return;
    }
    const categoriesRows = Object.entries(expensesReport.by_category || {}).map(([cat, amount]) => `
      <tr><td>${cat || 'غير مصنف'}</td><td class="text-red">$${amount?.toFixed(2)}</td></tr>
    `).join('');
    
    const content = `
      <div class="summary-cards">
        <div class="summary-card"><div class="label">عدد المصاريف</div><div class="value">${expensesReport.summary?.count || 0}</div></div>
        <div class="summary-card negative"><div class="label">إجمالي المصاريف</div><div class="value">$${expensesReport.summary?.total?.toFixed(2) || '0.00'}</div></div>
      </div>
      <h3 style="font-size: 18px; margin: 20px 0 10px; color: #1e293b;">المصاريف حسب الفئة</h3>
      <table>
        <thead><tr><th>الفئة</th><th>المبلغ</th></tr></thead>
        <tbody>${categoriesRows}</tbody>
      </table>
    `;
    printReport('تقرير المصاريف', content, dateRange);
  };

  const printSalesRepsReport = () => {
    if (!salesRepsReport?.length) {
      toast.error('لا توجد بيانات للطباعة');
      return;
    }
    const content = `
      <table>
        <thead><tr><th>المندوب</th><th>عدد الفواتير</th><th>إجمالي المبيعات</th><th>المرتجعات</th><th>صافي المبيعات</th><th>العمولة</th></tr></thead>
        <tbody>
          ${salesRepsReport.map(rep => `
            <tr>
              <td>${rep.name}</td>
              <td>${rep.sales_count}</td>
              <td class="text-green">$${rep.total_sales?.toFixed(2)}</td>
              <td class="text-red">$${rep.total_returns?.toFixed(2)}</td>
              <td class="${rep.net_sales >= 0 ? 'text-green' : 'text-red'}">$${rep.net_sales?.toFixed(2)}</td>
              <td class="text-yellow">$${rep.commission_amount?.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('تقرير أداء المندوبين', content, dateRange);
  };

  const printInventoryReport = () => {
    if (!inventoryReport?.stock?.length) {
      toast.error('لا توجد بيانات للطباعة');
      return;
    }
    const content = `
      <div class="summary-cards">
        <div class="summary-card"><div class="label">إجمالي المنتجات</div><div class="value">${inventoryReport.summary?.products_count || 0}</div></div>
        <div class="summary-card"><div class="label">إجمالي القطع</div><div class="value">${inventoryReport.summary?.total_items || 0}</div></div>
        <div class="summary-card positive"><div class="label">قيمة المخزون</div><div class="value">$${inventoryReport.summary?.total_value?.toFixed(2) || '0.00'}</div></div>
      </div>
      <table>
        <thead><tr><th>المنتج</th><th>الباركود</th><th>المستودع</th><th>الكمية</th><th>سعر الشراء</th><th>سعر البيع</th><th>القيمة</th></tr></thead>
        <tbody>
          ${inventoryReport.stock.map(item => `
            <tr>
              <td>${item.product_name}</td>
              <td>${item.product_barcode || '-'}</td>
              <td>${item.warehouse_name}</td>
              <td>${item.quantity}</td>
              <td>$${item.purchase_price?.toFixed(2)}</td>
              <td class="text-green">$${item.sale_price?.toFixed(2)}</td>
              <td class="text-yellow">$${item.total_value?.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    printReport('تقرير المخزون', content, dateRange);
  };

  const tabs = [
    { id: 'overview', label: 'نظرة عامة', icon: BarChart3 },
    { id: 'sales', label: 'المبيعات', icon: TrendingUp },
    { id: 'purchases', label: 'المشتريات', icon: TrendingDown },
    { id: 'expenses', label: 'المصاريف', icon: DollarSign },
    { id: 'sales-reps', label: 'المندوبين', icon: Users },
    { id: 'inventory', label: 'المخزون', icon: Package }
  ];

  if (loading) return (<div className="flex items-center justify-center h-96"><div className="w-12 h-12 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>);

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="reports-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-white flex items-center gap-3"><BarChart3 size={32} className="text-yellow-500" />التقارير</h1><p className="text-zinc-400 mt-1">تقارير تفصيلية عن أداء الشركة</p></div>
      </div>

      {/* Date Filters */}
      <div className="stat-card flex flex-wrap items-center gap-4">
        <span className="text-zinc-400">الفترة:</span>
        <input type="date" value={dateRange.from} onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })} className="form-input w-40" />
        <span className="text-zinc-500">إلى</span>
        <input type="date" value={dateRange.to} onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })} className="form-input w-40" />
        <button onClick={fetchReports} className="btn-outline">تحديث</button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
        {tabs.map((tab) => (<button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${activeTab === tab.id ? 'bg-yellow-500 text-black font-semibold' : 'text-zinc-400 hover:bg-zinc-800'}`}><tab.icon size={18} />{tab.label}</button>))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && profitLossReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <ReportCard title="إجمالي المبيعات" icon={TrendingUp} value={`$${profitLossReport.revenue?.net_sales?.toFixed(2) || '0.00'}`} color="green" />
            <ReportCard title="إجمالي المشتريات" icon={TrendingDown} value={`$${profitLossReport.costs?.purchases?.toFixed(2) || '0.00'}`} color="blue" />
            <ReportCard title="إجمالي المصاريف" icon={DollarSign} value={`$${profitLossReport.expenses?.total?.toFixed(2) || '0.00'}`} color="red" />
            <ReportCard title="صافي الربح" icon={profitLossReport.net_profit >= 0 ? TrendingUp : TrendingDown} value={`$${profitLossReport.net_profit?.toFixed(2) || '0.00'}`} subtitle={`هامش الربح: ${profitLossReport.profit_margin?.toFixed(1) || 0}%`} color={profitLossReport.net_profit >= 0 ? 'green' : 'red'} />
          </div>
          {/* Profit/Loss Statement */}
          <div className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">قائمة الأرباح والخسائر</h3>
              <div className="flex gap-2">
                <button onClick={printProfitLossReport} className="btn-outline flex items-center gap-2"><Printer size={16} />طباعة</button>
                <button onClick={exportProfitLossReport} className="btn-outline flex items-center gap-2"><FileSpreadsheet size={16} />تصدير Excel</button>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-zinc-800"><span className="text-zinc-400">إجمالي المبيعات</span><span className="text-green-500">${profitLossReport.revenue?.sales?.toFixed(2)}</span></div>
              <div className="flex justify-between py-2 border-b border-zinc-800"><span className="text-zinc-400">المرتجعات</span><span className="text-red-500">-${profitLossReport.revenue?.returns?.toFixed(2)}</span></div>
              <div className="flex justify-between py-2 border-b border-zinc-800 font-semibold"><span className="text-white">صافي المبيعات</span><span className="text-green-500">${profitLossReport.revenue?.net_sales?.toFixed(2)}</span></div>
              <div className="flex justify-between py-2 border-b border-zinc-800"><span className="text-zinc-400">تكلفة البضاعة المباعة</span><span className="text-red-500">-${profitLossReport.costs?.purchases?.toFixed(2)}</span></div>
              <div className="flex justify-between py-2 border-b border-zinc-800 font-semibold"><span className="text-white">مجمل الربح</span><span className={profitLossReport.costs?.gross_profit >= 0 ? 'text-green-500' : 'text-red-500'}>${profitLossReport.costs?.gross_profit?.toFixed(2)}</span></div>
              <div className="flex justify-between py-2 border-b border-zinc-800"><span className="text-zinc-400">المصاريف التشغيلية</span><span className="text-red-500">-${profitLossReport.expenses?.total?.toFixed(2)}</span></div>
              <div className="flex justify-between py-3 bg-zinc-800/50 rounded-lg px-3 text-lg font-bold"><span className="text-white">صافي الربح/الخسارة</span><span className={profitLossReport.net_profit >= 0 ? 'text-green-500' : 'text-red-500'}>${profitLossReport.net_profit?.toFixed(2)}</span></div>
            </div>
          </div>
        </div>
      )}

      {/* Sales Tab */}
      {activeTab === 'sales' && salesReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ReportCard title="عدد الفواتير" icon={FileText} value={salesReport.summary?.count || 0} color="yellow" />
            <ReportCard title="إجمالي المبيعات" icon={TrendingUp} value={`$${salesReport.summary?.total?.toFixed(2) || '0.00'}`} color="green" />
            <ReportCard title="إجمالي الخصومات" icon={DollarSign} value={`$${salesReport.summary?.discount?.toFixed(2) || '0.00'}`} color="red" />
          </div>
          <div className="stat-card overflow-hidden p-0">
            <div className="p-4 border-b border-zinc-800 flex justify-between"><h3 className="text-lg font-semibold text-white">فواتير البيع</h3><div className="flex gap-2"><button onClick={printSalesReport} className="btn-outline flex items-center gap-2"><Printer size={16} />طباعة</button><button onClick={exportSalesReport} className="btn-outline flex items-center gap-2"><FileSpreadsheet size={16} />تصدير Excel</button></div></div>
            {salesReport.invoices?.length > 0 ? (<div className="overflow-x-auto"><table className="data-table"><thead><tr><th>الفاتورة</th><th>العميل</th><th>المندوب</th><th>الإجمالي</th><th>التاريخ</th></tr></thead><tbody>{salesReport.invoices.slice(0, 20).map((inv, i) => (<tr key={i}><td className="font-mono text-yellow-500">{inv.invoice_number}</td><td className="text-white">{inv.customer_name}</td><td className="text-zinc-300">{inv.sales_rep_name}</td><td className="text-green-500">${inv.total?.toFixed(2)}</td><td className="text-zinc-400">{new Date(inv.created_at).toLocaleDateString('ar-SA')}</td></tr>))}</tbody></table></div>) : (<p className="text-zinc-500 text-center py-8">لا توجد بيانات</p>)}
          </div>
        </div>
      )}

      {/* Purchases Tab */}
      {activeTab === 'purchases' && purchasesReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ReportCard title="عدد الفواتير" icon={FileText} value={purchasesReport.summary?.count || 0} color="yellow" />
            <ReportCard title="إجمالي المشتريات" icon={TrendingDown} value={`$${purchasesReport.summary?.total?.toFixed(2) || '0.00'}`} color="blue" />
          </div>
          <div className="stat-card overflow-hidden p-0">
            <div className="p-4 border-b border-zinc-800 flex justify-between"><h3 className="text-lg font-semibold text-white">فواتير الشراء</h3><div className="flex gap-2"><button onClick={printPurchasesReport} className="btn-outline flex items-center gap-2"><Printer size={16} />طباعة</button><button onClick={exportPurchasesReport} className="btn-outline flex items-center gap-2"><FileSpreadsheet size={16} />تصدير Excel</button></div></div>
            {purchasesReport.invoices?.length > 0 ? (<div className="overflow-x-auto"><table className="data-table"><thead><tr><th>الفاتورة</th><th>المورد</th><th>المستودع</th><th>الإجمالي</th><th>التاريخ</th></tr></thead><tbody>{purchasesReport.invoices.slice(0, 20).map((inv, i) => (<tr key={i}><td className="font-mono text-yellow-500">{inv.invoice_number}</td><td className="text-white">{inv.supplier_name}</td><td className="text-zinc-300">{inv.warehouse_name}</td><td className="text-green-500">${inv.total?.toFixed(2)}</td><td className="text-zinc-400">{new Date(inv.created_at).toLocaleDateString('ar-SA')}</td></tr>))}</tbody></table></div>) : (<p className="text-zinc-500 text-center py-8">لا توجد بيانات</p>)}
          </div>
        </div>
      )}

      {/* Expenses Tab */}
      {activeTab === 'expenses' && expensesReport && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ReportCard title="عدد المصاريف" icon={DollarSign} value={expensesReport.summary?.count || 0} color="yellow" />
            <ReportCard title="إجمالي المصاريف" icon={TrendingDown} value={`$${expensesReport.summary?.total?.toFixed(2) || '0.00'}`} color="red" />
          </div>
          <div className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">المصاريف حسب الفئة</h3>
              <button onClick={printExpensesReport} className="btn-outline flex items-center gap-2"><Printer size={16} />طباعة</button>
            </div>
            <div className="space-y-3">{Object.entries(expensesReport.by_category || {}).map(([cat, amount]) => (<div key={cat} className="flex justify-between items-center py-2 border-b border-zinc-800"><span className="text-zinc-300">{cat || 'غير مصنف'}</span><span className="text-red-500 font-semibold">${amount?.toFixed(2)}</span></div>))}</div>
          </div>
        </div>
      )}

      {/* Sales Reps Tab */}
      {activeTab === 'sales-reps' && (
        <div className="stat-card overflow-hidden p-0">
          <div className="p-4 border-b border-zinc-800 flex justify-between"><h3 className="text-lg font-semibold text-white">أداء المندوبين</h3><div className="flex gap-2"><button onClick={printSalesRepsReport} className="btn-outline flex items-center gap-2"><Printer size={16} />طباعة</button><button onClick={exportSalesRepsReport} className="btn-outline flex items-center gap-2"><FileSpreadsheet size={16} />تصدير Excel</button></div></div>
          {salesRepsReport?.length > 0 ? (<div className="overflow-x-auto"><table className="data-table"><thead><tr><th>المندوب</th><th>الفواتير</th><th>المبيعات</th><th>المرتجعات</th><th>الصافي</th><th>العمولة</th></tr></thead><tbody>{salesRepsReport.map((rep, i) => (<tr key={i}><td className="text-white font-medium">{rep.name}</td><td className="text-zinc-300">{rep.sales_count}</td><td className="text-green-500">${rep.total_sales?.toFixed(2)}</td><td className="text-red-500">${rep.total_returns?.toFixed(2)}</td><td className={rep.net_sales >= 0 ? 'text-green-500' : 'text-red-500'}>${rep.net_sales?.toFixed(2)}</td><td className="text-yellow-500">${rep.commission_amount?.toFixed(2)}</td></tr>))}</tbody></table></div>) : (<p className="text-zinc-500 text-center py-8">لا توجد بيانات</p>)}
        </div>
      )}

      {/* Inventory Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="flex gap-4 items-center">
            <select value={selectedWarehouse} onChange={(e) => setSelectedWarehouse(e.target.value)} className="form-input w-64"><option value="">جميع المستودعات</option>{warehouses.map((w) => (<option key={w.id} value={w.id}>{w.name}</option>))}</select>
          </div>
          {inventoryReport && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <ReportCard title="إجمالي المنتجات" icon={Package} value={inventoryReport.summary?.products_count || 0} color="yellow" />
                <ReportCard title="إجمالي القطع" icon={Warehouse} value={inventoryReport.summary?.total_items || 0} color="blue" />
                <ReportCard title="قيمة المخزون" icon={DollarSign} value={`$${inventoryReport.summary?.total_value?.toFixed(2) || '0.00'}`} color="green" />
              </div>
              <div className="stat-card overflow-hidden p-0">
                <div className="p-4 border-b border-zinc-800 flex justify-between"><h3 className="text-lg font-semibold text-white">تفاصيل المخزون</h3><div className="flex gap-2"><button onClick={printInventoryReport} className="btn-outline flex items-center gap-2"><Printer size={16} />طباعة</button><button onClick={exportInventoryReport} className="btn-outline flex items-center gap-2"><FileSpreadsheet size={16} />تصدير Excel</button></div></div>
                {inventoryReport.stock?.length > 0 ? (<div className="overflow-x-auto"><table className="data-table"><thead><tr><th>المنتج</th><th>الباركود</th><th>المستودع</th><th>الكمية</th><th>سعر الشراء</th><th>سعر البيع</th><th>القيمة</th></tr></thead><tbody>{inventoryReport.stock.slice(0, 50).map((item, i) => (<tr key={i} className={item.is_damaged_warehouse ? 'bg-red-500/5' : ''}><td className="text-white">{item.product_name}</td><td className="text-zinc-400 font-mono text-sm">{item.product_barcode || '-'}</td><td className="text-zinc-300">{item.warehouse_name}</td><td className="text-white font-semibold">{item.quantity}</td><td className="text-zinc-300">${item.purchase_price?.toFixed(2)}</td><td className="text-green-500">${item.sale_price?.toFixed(2)}</td><td className="text-yellow-500 font-semibold">${item.total_value?.toFixed(2)}</td></tr>))}</tbody></table></div>) : (<p className="text-zinc-500 text-center py-8">لا توجد بيانات</p>)}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
