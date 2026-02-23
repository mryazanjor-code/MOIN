import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Loader2, CreditCard, ArrowDownCircle, ArrowUpCircle, Printer } from 'lucide-react';
import { getVouchers, createVoucher, deleteVoucher } from '../services/api';
import { toast } from 'sonner';
import { generatePrintHeader, generatePrintFooter, formatDate, printDocument } from '../utils/printStyles';

const VoucherModal = ({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({ type: 'قبض', amount: 0, description: '', related_entity: '', related_entity_id: '', date: new Date().toISOString().split('T')[0], notes: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.description) { toast.error('يرجى تعبئة جميع الحقول المطلوبة'); return; }
    setLoading(true);
    try { await onSave(formData); onClose(); setFormData({ type: 'قبض', amount: 0, description: '', related_entity: '', related_entity_id: '', date: new Date().toISOString().split('T')[0], notes: '' }); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><h2 className="text-xl font-bold text-white">إنشاء قيد جديد</h2><button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div><label className="form-label">نوع القيد *</label>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setFormData({ ...formData, type: 'قبض' })} className={`p-4 rounded-lg border flex items-center justify-center gap-2 transition-all ${formData.type === 'قبض' ? 'border-green-500 bg-green-500/10 text-green-500' : 'border-zinc-700 text-zinc-400'}`}><ArrowDownCircle size={24} />قيد قبض</button>
                <button type="button" onClick={() => setFormData({ ...formData, type: 'صرف' })} className={`p-4 rounded-lg border flex items-center justify-center gap-2 transition-all ${formData.type === 'صرف' ? 'border-red-500 bg-red-500/10 text-red-500' : 'border-zinc-700 text-zinc-400'}`}><ArrowUpCircle size={24} />قيد صرف</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="form-label">المبلغ ($) *</label><input type="number" step="0.01" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} className="form-input" /></div>
              <div><label className="form-label">التاريخ *</label><input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="form-input" /></div>
            </div>
            <div><label className="form-label">الوصف *</label><input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="form-input" placeholder="وصف القيد" /></div>
            <div><label className="form-label">الجهة المرتبطة</label><input type="text" value={formData.related_entity} onChange={(e) => setFormData({ ...formData, related_entity: e.target.value })} className="form-input" placeholder="مثال: عميل، مورد..." /></div>
            <div><label className="form-label">ملاحظات</label><textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="form-input min-h-[60px] resize-none" /></div>
          </div>
          <div className="modal-footer"><button type="button" onClick={onClose} className="btn-outline">إلغاء</button><button type="submit" disabled={loading} className="btn-gold">{loading ? <Loader2 size={18} className="animate-spin" /> : 'إنشاء'}</button></div>
        </form>
      </div>
    </div>
  );
};

export default function VouchersPage() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });

  const handlePrint = () => {
    const totalReceipts = vouchers.filter(v => v.type === 'قبض').reduce((sum, v) => sum + (v.amount || 0), 0);
    const totalDisbursements = vouchers.filter(v => v.type === 'صرف').reduce((sum, v) => sum + (v.amount || 0), 0);
    const balance = totalReceipts - totalDisbursements;
    
    const tableRows = vouchers.map((v, i) => `
      <tr>
        <td class="number">${i + 1}</td>
        <td style="font-family: monospace; font-size: 11px;">${v.voucher_number}</td>
        <td>
          <span style="display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 11px; ${v.type === 'قبض' ? 'background: #dcfce7; color: #16a34a;' : 'background: #fee2e2; color: #dc2626;'}">
            ${v.type}
          </span>
        </td>
        <td>${v.description}</td>
        <td>${v.related_entity || '-'}</td>
        <td class="price" style="color: ${v.type === 'قبض' ? '#16a34a' : '#dc2626'};">$${v.amount?.toFixed(2) || '0.00'}</td>
        <td>${formatDate(v.date)}</td>
      </tr>
    `).join('');

    const content = `
      ${generatePrintHeader('قيود القبض والصرف', dateFilter.from || dateFilter.to ? `الفترة: ${dateFilter.from || 'البداية'} - ${dateFilter.to || 'النهاية'}` : null)}
      
      <div class="summary-cards">
        <div class="summary-card positive">
          <div class="card-label">إجمالي القبض</div>
          <div class="card-value">$${totalReceipts.toFixed(2)}</div>
        </div>
        <div class="summary-card negative">
          <div class="card-label">إجمالي الصرف</div>
          <div class="card-value">$${totalDisbursements.toFixed(2)}</div>
        </div>
        <div class="summary-card ${balance >= 0 ? 'positive' : 'negative'}">
          <div class="card-label">الرصيد الصافي</div>
          <div class="card-value">$${balance.toFixed(2)}</div>
        </div>
        <div class="summary-card">
          <div class="card-label">عدد القيود</div>
          <div class="card-value">${vouchers.length}</div>
        </div>
      </div>

      <table class="items-table">
        <thead>
          <tr>
            <th style="width: 40px;">#</th>
            <th style="width: 120px;">رقم القيد</th>
            <th style="width: 70px;">النوع</th>
            <th>الوصف</th>
            <th>الجهة</th>
            <th style="width: 100px;">المبلغ</th>
            <th style="width: 100px;">التاريخ</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="totals-section">
        <div class="total-row subtotal">
          <span class="label">إجمالي القبض:</span>
          <span class="value" style="color: #16a34a;">$${totalReceipts.toFixed(2)}</span>
        </div>
        <div class="total-row discount">
          <span class="label">إجمالي الصرف:</span>
          <span class="value">$${totalDisbursements.toFixed(2)}</span>
        </div>
        <div class="total-row grand-total">
          <span class="label">الرصيد الصافي:</span>
          <span class="value" style="color: ${balance >= 0 ? '#16a34a' : '#dc2626'};">$${balance.toFixed(2)}</span>
        </div>
      </div>

      ${generatePrintFooter()}
    `;

    printDocument(content);
  };

  const fetchVouchers = async () => {
    try { const data = await getVouchers({ voucher_type: typeFilter, from_date: dateFilter.from, to_date: dateFilter.to }); setVouchers(data); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  useEffect(() => { fetchVouchers(); }, [typeFilter, dateFilter]);

  const handleCreate = async (data) => { await createVoucher(data); toast.success('تم إنشاء القيد بنجاح'); fetchVouchers(); };
  const handleDelete = async (id) => { try { await deleteVoucher(id); toast.success('تم حذف القيد'); fetchVouchers(); } catch (error) { toast.error(error.message); } };

  const totalReceipts = vouchers.filter(v => v.type === 'قبض').reduce((sum, v) => sum + (v.amount || 0), 0);
  const totalDisbursements = vouchers.filter(v => v.type === 'صرف').reduce((sum, v) => sum + (v.amount || 0), 0);

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="vouchers-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-white flex items-center gap-3"><CreditCard size={32} className="text-yellow-500" />قيود القبض والصرف</h1><p className="text-zinc-400 mt-1">إدارة قيود القبض والصرف</p></div>
        <div className="flex gap-2">
          <button onClick={() => setModalOpen(true)} className="btn-gold flex items-center gap-2" data-testid="add-voucher-btn"><Plus size={20} />إنشاء قيد جديد</button>
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2" data-testid="print-vouchers-btn"><Printer size={18} />طباعة</button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card"><div className="flex items-center gap-3"><div className="p-3 bg-green-500/10 rounded-xl"><ArrowDownCircle size={24} className="text-green-500" /></div><div><p className="text-zinc-400 text-sm">إجمالي القبض</p><p className="text-2xl font-bold text-green-500">${totalReceipts.toFixed(2)}</p></div></div></div>
        <div className="stat-card"><div className="flex items-center gap-3"><div className="p-3 bg-red-500/10 rounded-xl"><ArrowUpCircle size={24} className="text-red-500" /></div><div><p className="text-zinc-400 text-sm">إجمالي الصرف</p><p className="text-2xl font-bold text-red-500">${totalDisbursements.toFixed(2)}</p></div></div></div>
        <div className="stat-card"><div className="flex items-center gap-3"><div className="p-3 bg-yellow-500/10 rounded-xl"><CreditCard size={24} className="text-yellow-500" /></div><div><p className="text-zinc-400 text-sm">الصافي</p><p className={`text-2xl font-bold ${totalReceipts - totalDisbursements >= 0 ? 'text-green-500' : 'text-red-500'}`}>${(totalReceipts - totalDisbursements).toFixed(2)}</p></div></div></div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="form-input w-40"><option value="">جميع القيود</option><option value="قبض">قيود القبض</option><option value="صرف">قيود الصرف</option></select>
        <input type="date" value={dateFilter.from} onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })} className="form-input w-40" />
        <input type="date" value={dateFilter.to} onChange={(e) => setDateFilter({ ...dateFilter, to: e.target.value })} className="form-input w-40" />
      </div>

      {/* Table */}
      <div className="stat-card overflow-hidden p-0">
        {loading ? (<div className="flex items-center justify-center py-12"><div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>) : vouchers.length === 0 ? (<div className="text-center py-12"><CreditCard size={24} className="text-zinc-500 mx-auto mb-4" /><p className="text-zinc-400">لا توجد قيود</p></div>) : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>رقم القيد</th><th>النوع</th><th>الوصف</th><th>المبلغ</th><th>التاريخ</th><th>الإجراءات</th></tr></thead><tbody>
            {vouchers.map((v) => (<tr key={v.id}><td className="font-mono text-yellow-500">{v.voucher_number}</td><td>{v.type === 'قبض' ? (<span className="px-2 py-1 bg-green-500/20 text-green-500 rounded text-xs">قبض</span>) : (<span className="px-2 py-1 bg-red-500/20 text-red-500 rounded text-xs">صرف</span>)}</td><td className="text-white">{v.description}</td><td className={`font-semibold ${v.type === 'قبض' ? 'text-green-500' : 'text-red-500'}`}>${v.amount?.toFixed(2)}</td><td className="text-zinc-400">{v.date}</td><td><button onClick={() => handleDelete(v.id)} className="p-2 text-zinc-400 hover:text-red-500"><Trash2 size={18} /></button></td></tr>))}
          </tbody></table></div>)}
      </div>

      <VoucherModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSave={handleCreate} />
    </div>
  );
}
