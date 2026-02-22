import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Phone, X, Loader2, UserCheck, Percent, Calendar, Printer } from 'lucide-react';
import { getSalesReps, createSalesRep, updateSalesRep, deleteSalesRep } from '../services/api';
import { toast } from 'sonner';
import { generatePrintHeader, generatePrintFooter, formatDate, printDocument } from '../utils/printStyles';

const SalesRepModal = ({ isOpen, onClose, salesRep, onSave }) => {
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', commission_rate: 0, notes: '', entry_date: new Date().toISOString().split('T')[0] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (salesRep) { setFormData({ name: salesRep.name || '', phone: salesRep.phone || '', email: salesRep.email || '', commission_rate: salesRep.commission_rate || 0, notes: salesRep.notes || '', entry_date: salesRep.entry_date || new Date().toISOString().split('T')[0] }); }
    else { setFormData({ name: '', phone: '', email: '', commission_rate: 0, notes: '', entry_date: new Date().toISOString().split('T')[0] }); }
  }, [salesRep]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { toast.error('يرجى إدخال اسم المندوب'); return; }
    setLoading(true);
    try { await onSave(formData); onClose(); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><h2 className="text-xl font-bold text-white">{salesRep ? 'تعديل المندوب' : 'إضافة مندوب جديد'}</h2><button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div><label className="form-label">اسم المندوب *</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="form-input" placeholder="أدخل اسم المندوب" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="form-label">رقم الهاتف</label><input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="form-input" /></div>
              <div><label className="form-label">البريد الإلكتروني</label><input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="form-input" /></div>
            </div>
            <div><label className="form-label">نسبة العمولة (%)</label><input type="number" step="0.1" min="0" max="100" value={formData.commission_rate} onChange={(e) => setFormData({ ...formData, commission_rate: parseFloat(e.target.value) || 0 })} className="form-input" /></div>
            <div><label className="form-label">تاريخ الإدخال</label><input type="date" value={formData.entry_date} onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })} className="form-input" /></div>
            <div><label className="form-label">ملاحظات</label><textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="form-input min-h-[80px] resize-none" /></div>
          </div>
          <div className="modal-footer"><button type="button" onClick={onClose} className="btn-outline">إلغاء</button><button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">{loading && <Loader2 size={18} className="animate-spin" />}{salesRep ? 'تحديث' : 'إضافة'}</button></div>
        </form>
      </div>
    </div>
  );
};

export default function SalesRepsPage() {
  const [salesReps, setSalesReps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRep, setSelectedRep] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, rep: null });

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('ar-SA');
  };

  const handlePrint = () => {
    const printContent = `
      <html dir="rtl">
      <head>
        <title>قائمة المندوبين - MOIN</title>
        <style>
          body { font-family: 'Cairo', Arial, sans-serif; padding: 20px; direction: rtl; }
          h1 { text-align: center; color: #333; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { width: 80px; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
          th { background: #f5f5f5; font-weight: bold; }
          .green { color: green; }
          .red { color: red; }
          .total { margin-top: 20px; font-weight: bold; }
          .print-date { text-align: left; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png" class="logo" />
          <h1>MOIN INTERNATIONAL TRADE</h1>
          <h2>قائمة مندوبي المبيعات</h2>
        </div>
        <table>
          <thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>نسبة العمولة</th><th>إجمالي المبيعات</th><th>إجمالي المرتجعات</th><th>تاريخ الإضافة</th></tr></thead>
          <tbody>
            ${salesReps.map((r, i) => `<tr><td>${i + 1}</td><td>${r.name}</td><td>${r.phone || '-'}</td><td>${r.commission_rate}%</td><td class="green">$${r.total_sales?.toFixed(2) || '0.00'}</td><td class="red">$${r.total_returns?.toFixed(2) || '0.00'}</td><td>${formatDate(r.created_at)}</td></tr>`).join('')}
          </tbody>
        </table>
        <div class="total">إجمالي المندوبين: ${salesReps.length}</div>
        <div class="print-date">تاريخ الطباعة: ${new Date().toLocaleDateString('ar-SA')}</div>
      </body>
      </html>
    `;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  const fetchSalesReps = async () => { try { const data = await getSalesReps(search); setSalesReps(data); } catch (error) { toast.error(error.message); } finally { setLoading(false); } };

  useEffect(() => { fetchSalesReps(); }, [search]);

  const handleSave = async (formData) => {
    if (selectedRep) { await updateSalesRep(selectedRep.id, formData); toast.success('تم تحديث المندوب بنجاح'); }
    else { await createSalesRep(formData); toast.success('تم إضافة المندوب بنجاح'); }
    fetchSalesReps();
  };

  const handleDelete = async () => { try { await deleteSalesRep(deleteModal.rep.id); toast.success('تم حذف المندوب بنجاح'); fetchSalesReps(); } catch (error) { toast.error(error.message); } setDeleteModal({ open: false, rep: null }); };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="sales-reps-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-white">المندوبين</h1><p className="text-zinc-400 mt-1">إدارة مندوبي المبيعات</p></div>
        <div className="flex gap-2">
          <button onClick={() => { setSelectedRep(null); setModalOpen(true); }} className="btn-gold flex items-center gap-2 w-fit" data-testid="add-sales-rep-btn"><Plus size={20} />إضافة مندوب جديد</button>
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2 w-fit" data-testid="print-sales-reps-btn"><Printer size={18} />طباعة</button>
        </div>
      </div>
      <div className="relative max-w-md"><Search className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} /><input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="البحث..." className="search-input pr-10" /></div>
      <div className="stat-card overflow-hidden p-0">
        {loading ? (<div className="flex items-center justify-center py-12"><div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>) : salesReps.length === 0 ? (<div className="text-center py-12"><UserCheck size={24} className="text-zinc-500 mx-auto mb-4" /><p className="text-zinc-400">لا يوجد مندوبين</p></div>) : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>الاسم</th><th>الهاتف</th><th>نسبة العمولة</th><th>إجمالي المبيعات</th><th>إجمالي المرتجعات</th><th>تاريخ الإضافة</th><th>الإجراءات</th></tr></thead><tbody>
            {salesReps.map((rep) => (<tr key={rep.id}><td className="font-medium text-white">{rep.name}</td><td className="text-zinc-300">{rep.phone || '-'}</td><td className="text-yellow-500">{rep.commission_rate}%</td><td className="text-green-500 font-semibold">${rep.total_sales?.toFixed(2) || '0.00'}</td><td className="text-red-500">${rep.total_returns?.toFixed(2) || '0.00'}</td><td><span className="flex items-center gap-1 text-zinc-400 text-sm"><Calendar size={14} />{formatDate(rep.created_at)}</span></td><td><div className="flex items-center gap-2"><button onClick={() => { setSelectedRep(rep); setModalOpen(true); }} className="p-2 text-zinc-400 hover:text-yellow-500"><Edit2 size={18} /></button><button onClick={() => setDeleteModal({ open: true, rep })} className="p-2 text-zinc-400 hover:text-red-500"><Trash2 size={18} /></button></div></td></tr>))}
          </tbody></table></div>)}
      </div>
      <SalesRepModal isOpen={modalOpen} onClose={() => setModalOpen(false)} salesRep={selectedRep} onSave={handleSave} />
      {deleteModal.open && (<div className="modal-overlay" onClick={() => setDeleteModal({ open: false, rep: null })}><div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}><div className="modal-header"><h2 className="text-xl font-bold text-white">تأكيد الحذف</h2></div><div className="modal-body"><p className="text-zinc-300">هل أنت متأكد من حذف <span className="text-yellow-500">{deleteModal.rep?.name}</span>؟</p></div><div className="modal-footer"><button onClick={() => setDeleteModal({ open: false, rep: null })} className="btn-outline">إلغاء</button><button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md">حذف</button></div></div></div>)}
    </div>
  );
}
