import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Eye, Trash2, X, Loader2, ShoppingCart, Package, Printer, Calendar
} from 'lucide-react';
import { 
  getPurchaseInvoices, getPurchaseInvoice, createPurchaseInvoice, deletePurchaseInvoice,
  getSuppliers, getWarehouses, getProducts
} from '../services/api';
import { toast } from 'sonner';
import { 
  getPrintStyles, 
  generatePrintHeader, 
  generatePrintFooter, 
  generateSignatures,
  getStatusBadgeClass,
  formatDate,
  formatDateTime,
  printDocument,
  COMPANY_LOGO
} from '../utils/printStyles';

const InvoiceModal = ({ isOpen, onClose, onSave }) => {
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  
  const [formData, setFormData] = useState({
    supplier_id: '', supplier_name: '', warehouse_id: '', warehouse_name: '',
    items: [], subtotal: 0, discount_percent: 0, discount_amount: 0, total: 0, payment_status: 'غير مدفوع', notes: '',
    invoice_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [suppliersData, warehousesData, productsData] = await Promise.all([
          getSuppliers(), getWarehouses(false), getProducts()
        ]);
        setSuppliers(suppliersData); setWarehouses(warehousesData); setProducts(productsData);
      } catch (error) { console.error(error); }
    };
    if (isOpen) {
      fetchData();
      setFormData({
        supplier_id: '', supplier_name: '', warehouse_id: '', warehouse_name: '',
        items: [], subtotal: 0, discount_percent: 0, discount_amount: 0, total: 0, payment_status: 'غير مدفوع', notes: '',
        invoice_date: new Date().toISOString().split('T')[0]
      });
      setProductSearch('');
    }
  }, [isOpen]);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    (p.barcode && p.barcode.includes(productSearch))
  );

  const calculateTotals = (items, discountPercent) => {
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const discountAmount = (subtotal * discountPercent) / 100;
    return { subtotal, discount_amount: discountAmount, total: subtotal - discountAmount };
  };

  const addItem = (product) => {
    const existingIndex = formData.items.findIndex(i => i.product_id === product.id);
    if (existingIndex > -1) {
      const newItems = [...formData.items];
      newItems[existingIndex].quantity += 1;
      newItems[existingIndex].total = newItems[existingIndex].quantity * newItems[existingIndex].unit_price;
      const totals = calculateTotals(newItems, formData.discount_percent);
      setFormData({ ...formData, items: newItems, ...totals });
    } else {
      const newItem = { product_id: product.id, product_name: product.name, quantity: 1, unit_price: product.purchase_price, total: product.purchase_price };
      const newItems = [...formData.items, newItem];
      const totals = calculateTotals(newItems, formData.discount_percent);
      setFormData({ ...formData, items: newItems, ...totals });
    }
  };

  const updateItemQuantity = (index, quantity) => {
    const newItems = [...formData.items];
    newItems[index].quantity = quantity;
    newItems[index].total = quantity * newItems[index].unit_price;
    const totals = calculateTotals(newItems, formData.discount_percent);
    setFormData({ ...formData, items: newItems, ...totals });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    const totals = calculateTotals(newItems, formData.discount_percent);
    setFormData({ ...formData, items: newItems, ...totals });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.supplier_id || !formData.warehouse_id) { toast.error('يرجى تحديد المورد والمستودع'); return; }
    if (formData.items.length === 0) { toast.error('يرجى إضافة منتج واحد على الأقل'); return; }
    setLoading(true);
    try { await onSave(formData); onClose(); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-4xl max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header sticky top-0 bg-zinc-900 z-10">
          <h2 className="text-xl font-bold text-white flex items-center gap-2"><ShoppingCart size={24} className="text-yellow-500" />إنشاء فاتورة شراء</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><label className="form-label">المورد *</label><select value={formData.supplier_id} onChange={(e) => { const s = suppliers.find(x => x.id === e.target.value); setFormData({ ...formData, supplier_id: e.target.value, supplier_name: s?.name || '' }); }} className="form-input"><option value="">اختر المورد</option>{suppliers.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}</select></div>
              <div><label className="form-label">المستودع *</label><select value={formData.warehouse_id} onChange={(e) => { const w = warehouses.find(x => x.id === e.target.value); setFormData({ ...formData, warehouse_id: e.target.value, warehouse_name: w?.name || '' }); }} className="form-input"><option value="">اختر المستودع</option>{warehouses.map((w) => (<option key={w.id} value={w.id}>{w.name}</option>))}</select></div>
              <div><label className="form-label">تاريخ الفاتورة</label><input type="date" value={formData.invoice_date} onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })} className="form-input" /></div>
            </div>
            <div>
              <label className="form-label">اختر المنتجات</label>
              <div className="mb-2">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="ابحث عن منتج بالاسم أو الباركود..."
                  className="form-input w-full"
                  data-testid="product-search-input"
                />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 bg-zinc-800/30 rounded-lg border border-zinc-700">
                {filteredProducts.length === 0 ? (
                  <div className="col-span-full text-center py-4 text-zinc-400">
                    <Package size={24} className="mx-auto mb-2" />
                    <p>لا توجد منتجات</p>
                  </div>
                ) : (
                  filteredProducts.map((p) => (
                    <button 
                      key={p.id} 
                      type="button" 
                      onClick={() => addItem(p)} 
                      className="text-right p-3 rounded border border-zinc-700 hover:border-yellow-500/50 hover:bg-zinc-800/50 transition-all"
                      data-testid={`product-btn-${p.id}`}
                    >
                      <p className="text-white text-sm font-medium truncate">{p.name}</p>
                      <p className="text-green-500 text-xs mt-1">${p.purchase_price?.toFixed(2)}</p>
                      {p.barcode && <p className="text-zinc-500 text-xs font-mono mt-1">{p.barcode}</p>}
                    </button>
                  ))
                )}
              </div>
            </div>
            {formData.items.length > 0 && (<div className="overflow-x-auto"><table className="data-table"><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr></thead><tbody>{formData.items.map((item, i) => (<tr key={i}><td className="text-white">{item.product_name}</td><td><input type="number" min="1" value={item.quantity} onChange={(e) => updateItemQuantity(i, parseInt(e.target.value) || 1)} className="form-input w-20 text-center" /></td><td className="text-zinc-300">${item.unit_price?.toFixed(2)}</td><td className="text-green-500 font-semibold">${item.total?.toFixed(2)}</td><td><button type="button" onClick={() => removeItem(i)} className="text-red-500"><X size={18} /></button></td></tr>))}</tbody></table></div>)}
            <div className="bg-zinc-800/50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between"><span className="text-zinc-400">المجموع:</span><span className="text-white">${formData.subtotal?.toFixed(2)}</span></div>
              <div className="flex justify-between items-center"><span className="text-zinc-400">الخصم (%):</span><div className="flex items-center gap-2"><input type="number" min="0" max="100" step="0.5" value={formData.discount_percent} onChange={(e) => { const d = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)); const t = calculateTotals(formData.items, d); setFormData({ ...formData, discount_percent: d, ...t }); }} className="form-input w-20 text-center" /><span className="text-zinc-500">%</span><span className="text-red-500 text-sm">(-${formData.discount_amount?.toFixed(2)})</span></div></div>
              <div className="flex justify-between border-t border-zinc-700 pt-3"><span className="text-white font-semibold">الإجمالي:</span><span className="text-green-500 font-bold text-xl">${formData.total?.toFixed(2)}</span></div>
            </div>
          </div>
          <div className="modal-footer sticky bottom-0 bg-zinc-900"><button type="button" onClick={onClose} className="btn-outline">إلغاء</button><button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">{loading && <Loader2 size={18} className="animate-spin" />}إنشاء الفاتورة</button></div>
        </form>
      </div>
    </div>
  );
};

export default function PurchaseInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, invoice: null });
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });

  const fetchInvoices = async () => { try { const data = await getPurchaseInvoices({ search, from_date: dateFilter.from, to_date: dateFilter.to }); setInvoices(data); } catch (error) { toast.error(error.message); } finally { setLoading(false); } };

  useEffect(() => { fetchInvoices(); }, [search, dateFilter]);

  const handleCreate = async (formData) => { await createPurchaseInvoice(formData); toast.success('تم إنشاء الفاتورة بنجاح'); fetchInvoices(); };

  const handleDelete = async () => { try { await deletePurchaseInvoice(deleteModal.invoice.id); toast.success('تم حذف الفاتورة بنجاح'); fetchInvoices(); } catch (error) { toast.error(error.message); } setDeleteModal({ open: false, invoice: null }); };

  const viewInvoice = async (invoice) => { try { const full = await getPurchaseInvoice(invoice.id); setSelectedInvoice(full); setViewModalOpen(true); } catch (error) { toast.error(error.message); } };

  const handlePrint = () => {
    const totalPurchases = invoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
    const content = `
      ${generatePrintHeader('تقرير فواتير الشراء')}
      <div class="summary-cards">
        <div class="summary-card"><div class="card-label">عدد الفواتير</div><div class="card-value">${invoices.length}</div></div>
        <div class="summary-card positive"><div class="card-label">إجمالي المشتريات</div><div class="card-value">$${totalPurchases.toFixed(2)}</div></div>
      </div>
      ${dateFilter.from || dateFilter.to ? `<div class="notes-section" style="margin-bottom: 15px;"><div class="notes-title">فترة التقرير</div><div class="notes-content">من ${dateFilter.from || 'البداية'} إلى ${dateFilter.to || 'الآن'}</div></div>` : ''}
      <table class="items-table">
        <thead><tr><th class="number">#</th><th>رقم الفاتورة</th><th>المورد</th><th>المستودع</th><th class="total">الإجمالي</th><th>التاريخ</th></tr></thead>
        <tbody>${invoices.map((inv, i) => `<tr><td class="number">${i + 1}</td><td style="color: #ca8a04; font-weight: 600;">${inv.invoice_number}</td><td>${inv.supplier_name}</td><td>${inv.warehouse_name}</td><td class="total">$${inv.total?.toFixed(2)}</td><td>${formatDate(inv.created_at)}</td></tr>`).join('')}</tbody>
      </table>
      ${generatePrintFooter()}
    `;
    printDocument(content);
  };

  const handlePrintInvoice = (invoice) => {
    const discountPercent = invoice.discount_percent || 0;
    const discountAmount = invoice.discount_amount || invoice.discount || 0;
    const content = `
      ${generatePrintHeader('فاتورة شراء', invoice.invoice_number)}
      <div class="info-grid">
        <div class="info-item"><span class="info-label">المورد</span><span class="info-value">${invoice.supplier_name}</span></div>
        <div class="info-item"><span class="info-label">التاريخ</span><span class="info-value">${formatDate(invoice.created_at)}</span></div>
        <div class="info-item"><span class="info-label">المستودع</span><span class="info-value">${invoice.warehouse_name}</span></div>
        <div class="info-item"><span class="info-label">وقت الطباعة</span><span class="info-value">${formatDateTime()}</span></div>
      </div>
      <table class="items-table">
        <thead><tr><th class="number">#</th><th>المنتج</th><th class="number">الكمية</th><th class="price">السعر</th><th class="total">الإجمالي</th></tr></thead>
        <tbody>${invoice.items?.map((item, index) => `<tr><td class="number">${index + 1}</td><td>${item.product_name}</td><td class="number">${item.quantity}</td><td class="price">$${item.unit_price?.toFixed(2)}</td><td class="total">$${item.total?.toFixed(2)}</td></tr>`).join('')}</tbody>
      </table>
      <div class="totals-section">
        <div class="total-row subtotal"><span class="label">المجموع الفرعي</span><span class="value">$${invoice.subtotal?.toFixed(2)}</span></div>
        ${discountAmount > 0 ? `<div class="total-row discount"><span class="label">الخصم (${discountPercent}%)</span><span class="value">-$${discountAmount?.toFixed(2)}</span></div>` : ''}
        <div class="total-row grand-total"><span class="label">الإجمالي</span><span class="value">$${invoice.total?.toFixed(2)}</span></div>
      </div>
      ${invoice.notes ? `<div class="notes-section"><div class="notes-title">ملاحظات</div><div class="notes-content">${invoice.notes}</div></div>` : ''}
      ${generateSignatures(['المستلم', 'المحاسب', 'المدير'])}
      ${generatePrintFooter()}
    `;
    printDocument(content);
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="purchase-invoices-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-white flex items-center gap-3"><ShoppingCart size={32} className="text-yellow-500" />فواتير الشراء</h1><p className="text-zinc-400 mt-1">إدارة فواتير شراء المنتجات</p></div>
        <div className="flex gap-2">
          <button onClick={() => setCreateModalOpen(true)} className="btn-gold flex items-center gap-2 w-fit" data-testid="create-purchase-invoice-btn"><Plus size={20} />إنشاء فاتورة شراء</button>
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2 w-fit" data-testid="print-purchase-invoices-btn"><Printer size={18} />طباعة</button>
        </div>
      </div>
      
      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative max-w-md flex-1"><Search className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} /><input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث..." className="search-input pr-10" /></div>
        <div className="flex items-center gap-2 text-zinc-400"><Calendar size={18} />من:</div>
        <input type="date" value={dateFilter.from} onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })} className="form-input w-40" />
        <div className="text-zinc-400">إلى:</div>
        <input type="date" value={dateFilter.to} onChange={(e) => setDateFilter({ ...dateFilter, to: e.target.value })} className="form-input w-40" />
      </div>
      
      <div className="stat-card overflow-hidden p-0">
        {loading ? (<div className="flex items-center justify-center py-12"><div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>) : invoices.length === 0 ? (<div className="text-center py-12"><ShoppingCart size={24} className="text-zinc-500 mx-auto mb-4" /><p className="text-zinc-400">لا توجد فواتير شراء</p></div>) : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>رقم الفاتورة</th><th>المورد</th><th>المستودع</th><th>الإجمالي</th><th>التاريخ</th><th>الإجراءات</th></tr></thead><tbody>
            {invoices.map((inv) => (<tr key={inv.id}><td className="font-mono text-yellow-500">{inv.invoice_number}</td><td className="text-white">{inv.supplier_name}</td><td className="text-zinc-300">{inv.warehouse_name}</td><td className="text-green-500 font-semibold">${inv.total?.toFixed(2)}</td><td className="text-zinc-400">{new Date(inv.created_at).toLocaleDateString('ar-SA')}</td><td><div className="flex items-center gap-2"><button onClick={() => viewInvoice(inv)} className="p-2 text-zinc-400 hover:text-yellow-500"><Eye size={18} /></button><button onClick={() => setDeleteModal({ open: true, invoice: inv })} className="p-2 text-zinc-400 hover:text-red-500"><Trash2 size={18} /></button></div></td></tr>))}
          </tbody></table></div>)}
      </div>
      <InvoiceModal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} onSave={handleCreate} />
      {viewModalOpen && selectedInvoice && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="text-xl font-bold text-white">تفاصيل الفاتورة</h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {
                    const printContent = `
                      <html dir="rtl">
                      <head>
                        <title>فاتورة شراء - ${selectedInvoice.invoice_number}</title>
                        <style>
                          body { font-family: 'Cairo', Arial, sans-serif; padding: 20px; direction: rtl; }
                          .header { text-align: center; margin-bottom: 30px; }
                          .logo { width: 80px; }
                          h1 { margin: 10px 0; }
                          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
                          .info-item label { color: #666; font-size: 12px; }
                          .info-item p { margin: 5px 0; font-weight: bold; }
                          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                          th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
                          th { background: #f5f5f5; }
                          .total-section { border-top: 2px solid #333; padding-top: 15px; margin-top: 20px; }
                          .total-row { display: flex; justify-content: space-between; padding: 5px 0; }
                          .grand-total { font-size: 20px; font-weight: bold; color: green; }
                        </style>
                      </head>
                      <body>
                        <div class="header">
                          <img src="${COMPANY_LOGO}" class="logo" />
                          <h1>MOIN INTERNATIONAL TRADE</h1>
                          <p>فاتورة شراء</p>
                        </div>
                        <div class="info-grid">
                          <div class="info-item"><label>رقم الفاتورة:</label><p>${selectedInvoice.invoice_number}</p></div>
                          <div class="info-item"><label>التاريخ:</label><p>${new Date(selectedInvoice.created_at).toLocaleDateString('ar-SA')}</p></div>
                          <div class="info-item"><label>المورد:</label><p>${selectedInvoice.supplier_name}</p></div>
                          <div class="info-item"><label>المستودع:</label><p>${selectedInvoice.warehouse_name}</p></div>
                        </div>
                        <table>
                          <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
                          <tbody>
                            ${selectedInvoice.items?.map(item => `<tr><td>${item.product_name}</td><td>${item.quantity}</td><td>$${item.unit_price?.toFixed(2)}</td><td>$${item.total?.toFixed(2)}</td></tr>`).join('')}
                          </tbody>
                        </table>
                        <div class="total-section">
                          <div class="total-row"><span>المجموع:</span><span>$${selectedInvoice.subtotal?.toFixed(2)}</span></div>
                          ${selectedInvoice.discount > 0 ? `<div class="total-row"><span>الخصم:</span><span>-$${selectedInvoice.discount?.toFixed(2)}</span></div>` : ''}
                          <div class="total-row grand-total"><span>الإجمالي:</span><span>$${selectedInvoice.total?.toFixed(2)}</span></div>
                        </div>
                      </body>
                      </html>
                    `;
                    const printWindow = window.open('', '_blank');
                    printWindow.document.write(printContent);
                    printWindow.document.close();
                    printWindow.print();
                  }} 
                  className="btn-outline flex items-center gap-2"
                >
                  <Printer size={18} />
                  طباعة
                </button>
                <button onClick={() => setViewModalOpen(false)} className="text-zinc-400 hover:text-white"><X size={24} /></button>
              </div>
            </div>
            <div className="modal-body">
              <div className="text-center mb-4"><img src={COMPANY_LOGO} alt="MOIN" className="w-16 h-16 mx-auto mb-2" /><h1 className="text-lg font-bold text-white">MOIN INTERNATIONAL TRADE</h1><p className="text-zinc-500 text-sm">فاتورة شراء</p></div>
              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div><p className="text-zinc-400">رقم الفاتورة:</p><p className="text-yellow-500 font-mono">{selectedInvoice.invoice_number}</p></div>
                <div className="text-left"><p className="text-zinc-400">التاريخ:</p><p className="text-white">{new Date(selectedInvoice.created_at).toLocaleDateString('ar-SA')}</p></div>
                <div><p className="text-zinc-400">المورد:</p><p className="text-white">{selectedInvoice.supplier_name}</p></div>
                <div className="text-left"><p className="text-zinc-400">المستودع:</p><p className="text-white">{selectedInvoice.warehouse_name}</p></div>
              </div>
              <table className="w-full text-sm mb-4">
                <thead><tr className="border-b border-zinc-700"><th className="text-right py-2 text-zinc-400">المنتج</th><th className="text-center py-2 text-zinc-400">الكمية</th><th className="text-center py-2 text-zinc-400">السعر</th><th className="text-left py-2 text-zinc-400">الإجمالي</th></tr></thead>
                <tbody>{selectedInvoice.items?.map((item, i) => (<tr key={i} className="border-b border-zinc-800"><td className="py-2 text-white">{item.product_name}</td><td className="py-2 text-center text-zinc-300">{item.quantity}</td><td className="py-2 text-center text-zinc-300">${item.unit_price?.toFixed(2)}</td><td className="py-2 text-left text-green-500">${item.total?.toFixed(2)}</td></tr>))}</tbody>
              </table>
              <div className="border-t border-zinc-700 pt-4"><div className="flex justify-between text-lg font-bold"><span className="text-white">الإجمالي:</span><span className="text-green-500">${selectedInvoice.total?.toFixed(2)}</span></div></div>
            </div>
          </div>
        </div>
      )}
      {deleteModal.open && (<div className="modal-overlay" onClick={() => setDeleteModal({ open: false, invoice: null })}><div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}><div className="modal-header"><h2 className="text-xl font-bold text-white">تأكيد الحذف</h2></div><div className="modal-body"><p className="text-zinc-300">هل أنت متأكد من حذف الفاتورة <span className="text-yellow-500 font-mono">{deleteModal.invoice?.invoice_number}</span>؟</p></div><div className="modal-footer"><button onClick={() => setDeleteModal({ open: false, invoice: null })} className="btn-outline">إلغاء</button><button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md">حذف</button></div></div></div>)}
    </div>
  );
}
