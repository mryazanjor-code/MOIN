import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Loader2, RefreshCw, Package, Printer, Calendar } from 'lucide-react';
import { getReturns, createReturn, getSalesReps, getProducts } from '../services/api';
import { toast } from 'sonner';
import { generatePrintHeader, generatePrintFooter, formatDate, printDocument } from '../utils/printStyles';

const ReturnModal = ({ isOpen, onClose, onSave }) => {
  const [salesReps, setSalesReps] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ 
    sales_rep_id: '', 
    sales_rep_name: '', 
    items: [], 
    total: 0, 
    reason: '', 
    notes: '',
    return_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => { const fetchData = async () => { const [reps, prods] = await Promise.all([getSalesReps(), getProducts()]); setSalesReps(reps); setProducts(prods); }; if (isOpen) fetchData(); }, [isOpen]);

  const addItem = (product) => {
    const existing = formData.items.findIndex(i => i.product_id === product.id);
    if (existing > -1) { const items = [...formData.items]; items[existing].quantity += 1; items[existing].total = items[existing].quantity * items[existing].unit_price; const total = items.reduce((s, i) => s + i.total, 0); setFormData({ ...formData, items, total }); }
    else { const item = { product_id: product.id, product_name: product.name, quantity: 1, unit_price: product.sale_price, total: product.sale_price }; const items = [...formData.items, item]; const total = items.reduce((s, i) => s + i.total, 0); setFormData({ ...formData, items, total }); }
  };

  const removeItem = (index) => { const items = formData.items.filter((_, i) => i !== index); const total = items.reduce((s, i) => s + i.total, 0); setFormData({ ...formData, items, total }); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.sales_rep_id || formData.items.length === 0 || !formData.reason) { toast.error('يرجى تعبئة جميع الحقول'); return; }
    setLoading(true);
    try { await onSave(formData); onClose(); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-3xl max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header sticky top-0 bg-zinc-900 z-10"><h2 className="text-xl font-bold text-white flex items-center gap-2"><RefreshCw size={24} className="text-yellow-500" />إنشاء مرتجع</h2><button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div><label className="form-label">المندوب *</label><select value={formData.sales_rep_id} onChange={(e) => { const r = salesReps.find(x => x.id === e.target.value); setFormData({ ...formData, sales_rep_id: e.target.value, sales_rep_name: r?.name || '' }); }} className="form-input"><option value="">اختر المندوب</option>{salesReps.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}</select></div>
            <div><label className="form-label">المنتجات</label><div className="grid grid-cols-3 gap-2 max-h-32 overflow-y-auto p-2 bg-zinc-800/30 rounded-lg">{products.length > 0 ? products.map((p) => (<button key={p.id} type="button" onClick={() => addItem(p)} className="text-right p-2 rounded border border-zinc-700 hover:border-yellow-500/50"><p className="text-white text-sm truncate">{p.name}</p><p className="text-green-500 text-xs">${p.sale_price}</p></button>)) : <p className="text-zinc-500 text-center col-span-3 py-4">لا توجد منتجات - يرجى إضافة منتجات أولاً</p>}</div></div>
            {formData.items.length > 0 && (<table className="data-table"><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr></thead><tbody>{formData.items.map((item, i) => (<tr key={i}><td className="text-white">{item.product_name}</td><td className="text-zinc-300">{item.quantity}</td><td className="text-zinc-300">${item.unit_price?.toFixed(2)}</td><td className="text-red-500">${item.total?.toFixed(2)}</td><td><button type="button" onClick={() => removeItem(i)} className="text-red-500"><X size={16} /></button></td></tr>))}</tbody></table>)}
            <div className="bg-zinc-800/50 p-3 rounded-lg flex justify-between"><span className="text-zinc-400">الإجمالي:</span><span className="text-red-500 font-bold text-xl">${formData.total?.toFixed(2)}</span></div>
            <div><label className="form-label">تاريخ المرتجع</label><input type="date" value={formData.return_date} onChange={(e) => setFormData({ ...formData, return_date: e.target.value })} className="form-input" /></div>
            <div><label className="form-label">سبب الإرجاع *</label><input type="text" value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} className="form-input" placeholder="سبب إرجاع المنتجات" /></div>
            <div><label className="form-label">ملاحظات</label><textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="form-input min-h-[60px] resize-none" /></div>
          </div>
          <div className="modal-footer sticky bottom-0 bg-zinc-900"><button type="button" onClick={onClose} className="btn-outline">إلغاء</button><button type="submit" disabled={loading} className="btn-gold">{loading ? <Loader2 size={18} className="animate-spin" /> : 'إنشاء'}</button></div>
        </form>
      </div>
    </div>
  );
};

export default function ReturnsPage() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });

  const handlePrint = () => {
    const totalReturns = returns.reduce((sum, r) => sum + (r.total || 0), 0);
    const totalItems = returns.reduce((sum, r) => sum + (r.items?.length || 0), 0);
    
    const tableRows = returns.map((r, i) => `
      <tr>
        <td class="number">${i + 1}</td>
        <td style="font-family: monospace; font-size: 11px;">${r.return_number}</td>
        <td>${r.sales_rep_name || '-'}</td>
        <td>${r.reason}</td>
        <td class="number">${r.items?.length || 0}</td>
        <td class="price" style="color: #dc2626;">$${r.total?.toFixed(2) || '0.00'}</td>
        <td>${formatDate(r.return_date || r.created_at)}</td>
      </tr>
    `).join('');

    const content = `
      ${generatePrintHeader('تقرير المرتجعات', dateFilter.from || dateFilter.to ? `الفترة: ${dateFilter.from || 'البداية'} - ${dateFilter.to || 'النهاية'}` : null)}
      
      <div class="summary-cards">
        <div class="summary-card negative">
          <div class="card-label">إجمالي المرتجعات</div>
          <div class="card-value">$${totalReturns.toFixed(2)}</div>
        </div>
        <div class="summary-card">
          <div class="card-label">عدد المرتجعات</div>
          <div class="card-value">${returns.length}</div>
        </div>
        <div class="summary-card">
          <div class="card-label">إجمالي الأصناف</div>
          <div class="card-value">${totalItems}</div>
        </div>
      </div>

      <table class="items-table">
        <thead>
          <tr>
            <th style="width: 40px;">#</th>
            <th style="width: 120px;">رقم المرتجع</th>
            <th>المندوب</th>
            <th>السبب</th>
            <th style="width: 70px;">الأصناف</th>
            <th style="width: 100px;">المبلغ</th>
            <th style="width: 100px;">التاريخ</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="totals-section">
        <div class="total-row grand-total">
          <span class="label">إجمالي المرتجعات:</span>
          <span class="value" style="color: #dc2626;">$${totalReturns.toFixed(2)}</span>
        </div>
      </div>

      ${generatePrintFooter()}
    `;

    printDocument(content);
  };

  const fetchReturns = async () => { try { const data = await getReturns({ from_date: dateFilter.from, to_date: dateFilter.to }); setReturns(data); } catch (error) { toast.error(error.message); } finally { setLoading(false); } };

  useEffect(() => { fetchReturns(); }, [dateFilter]);

  const handleCreate = async (data) => { await createReturn(data); toast.success('تم إنشاء المرتجع بنجاح'); fetchReturns(); };

  const totalReturns = returns.reduce((sum, r) => sum + (r.total || 0), 0);

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="returns-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-white flex items-center gap-3"><RefreshCw size={32} className="text-yellow-500" />المرتجعات</h1><p className="text-zinc-400 mt-1">إدارة مرتجعات المندوبين</p></div>
        <div className="flex gap-2">
          <button onClick={() => setModalOpen(true)} className="btn-gold flex items-center gap-2" data-testid="add-return-btn"><Plus size={20} />إنشاء مرتجع</button>
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2" data-testid="print-returns-btn"><Printer size={18} />طباعة</button>
        </div>
      </div>

      {/* Date Filter */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 text-zinc-400"><Calendar size={18} />تصفية حسب التاريخ:</div>
        <input type="date" value={dateFilter.from} onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })} className="form-input w-40" placeholder="من" />
        <input type="date" value={dateFilter.to} onChange={(e) => setDateFilter({ ...dateFilter, to: e.target.value })} className="form-input w-40" placeholder="إلى" />
      </div>

      <div className="stat-card flex items-center justify-between">
        <div className="flex items-center gap-3"><div className="p-3 bg-red-500/10 rounded-xl"><RefreshCw size={24} className="text-red-500" /></div><span className="text-zinc-400">إجمالي المرتجعات</span></div>
        <span className="text-2xl font-bold text-red-500">${totalReturns.toFixed(2)}</span>
      </div>

      <div className="stat-card overflow-hidden p-0">
        {loading ? (<div className="flex items-center justify-center py-12"><div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>) : returns.length === 0 ? (<div className="text-center py-12"><RefreshCw size={24} className="text-zinc-500 mx-auto mb-4" /><p className="text-zinc-400">لا توجد مرتجعات</p></div>) : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>رقم المرتجع</th><th>المندوب</th><th>السبب</th><th>المبلغ</th><th>التاريخ</th></tr></thead><tbody>
            {returns.map((r) => (<tr key={r.id}><td className="font-mono text-yellow-500">{r.return_number}</td><td className="text-white">{r.sales_rep_name}</td><td className="text-zinc-300">{r.reason}</td><td className="text-red-500 font-semibold">${r.total?.toFixed(2)}</td><td className="text-zinc-400">{new Date(r.created_at).toLocaleDateString('ar-SA')}</td></tr>))}
          </tbody></table></div>)}
      </div>

      <ReturnModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSave={handleCreate} />
    </div>
  );
}
