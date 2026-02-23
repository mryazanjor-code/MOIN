import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, X, Loader2, Receipt, FolderTree, DollarSign, Printer } from 'lucide-react';
import { getExpenses, createExpense, deleteExpense, getExpenseCategories, createExpenseCategory, deleteExpenseCategory } from '../services/api';
import { toast } from 'sonner';
import { generatePrintHeader, generatePrintFooter, formatDate, printDocument } from '../utils/printStyles';

const CategoryModal = ({ isOpen, onClose, categories, onSave }) => {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('يرجى إدخال اسم الفئة'); return; }
    setLoading(true);
    try { await onSave({ name, parent_id: parentId || null }); onClose(); setName(''); setParentId(''); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><h2 className="text-xl font-bold text-white">إضافة فئة مصاريف</h2><button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div><label className="form-label">اسم الفئة *</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} className="form-input" placeholder="مثال: إيجارات، رواتب..." /></div>
            <div><label className="form-label">الفئة الرئيسية (اختياري)</label><select value={parentId} onChange={(e) => setParentId(e.target.value)} className="form-input"><option value="">بدون (فئة رئيسية)</option>{categories.filter(c => !c.parent_id).map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}</select></div>
          </div>
          <div className="modal-footer"><button type="button" onClick={onClose} className="btn-outline">إلغاء</button><button type="submit" disabled={loading} className="btn-gold">{loading ? <Loader2 size={18} className="animate-spin" /> : 'إضافة'}</button></div>
        </form>
      </div>
    </div>
  );
};

const ExpenseModal = ({ isOpen, onClose, categories, onSave }) => {
  const [formData, setFormData] = useState({ category_id: '', category_name: '', amount: 0, description: '', date: new Date().toISOString().split('T')[0], notes: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category_id || !formData.amount || !formData.description) { toast.error('يرجى تعبئة جميع الحقول المطلوبة'); return; }
    setLoading(true);
    try { await onSave(formData); onClose(); setFormData({ category_id: '', category_name: '', amount: 0, description: '', date: new Date().toISOString().split('T')[0], notes: '' }); } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><h2 className="text-xl font-bold text-white">إضافة مصروف</h2><button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div><label className="form-label">الفئة *</label><select value={formData.category_id} onChange={(e) => { const c = categories.find(x => x.id === e.target.value); setFormData({ ...formData, category_id: e.target.value, category_name: c?.name || '' }); }} className="form-input"><option value="">اختر الفئة</option>{categories.map((c) => (<option key={c.id} value={c.id}>{c.parent_id ? '-- ' : ''}{c.name}</option>))}</select></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="form-label">المبلغ ($) *</label><input type="number" step="0.01" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} className="form-input" /></div>
              <div><label className="form-label">التاريخ *</label><input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="form-input" /></div>
            </div>
            <div><label className="form-label">الوصف *</label><input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="form-input" placeholder="وصف المصروف" /></div>
            <div><label className="form-label">ملاحظات</label><textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="form-input min-h-[60px] resize-none" /></div>
          </div>
          <div className="modal-footer"><button type="button" onClick={onClose} className="btn-outline">إلغاء</button><button type="submit" disabled={loading} className="btn-gold">{loading ? <Loader2 size={18} className="animate-spin" /> : 'إضافة'}</button></div>
        </form>
      </div>
    </div>
  );
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });
  const [categoryFilter, setCategoryFilter] = useState('');

  const handlePrint = () => {
    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    // Group expenses by category
    const expensesByCategory = expenses.reduce((acc, e) => {
      const cat = e.category_name || 'غير مصنف';
      if (!acc[cat]) acc[cat] = { total: 0, count: 0 };
      acc[cat].total += e.amount || 0;
      acc[cat].count += 1;
      return acc;
    }, {});

    const tableRows = expenses.map((e, i) => `
      <tr>
        <td class="number">${i + 1}</td>
        <td>${formatDate(e.date)}</td>
        <td>${e.category_name || '-'}</td>
        <td>${e.description}</td>
        <td class="price" style="color: #dc2626;">$${e.amount?.toFixed(2) || '0.00'}</td>
      </tr>
    `).join('');

    const categoryBreakdown = Object.entries(expensesByCategory).map(([cat, data]) => `
      <div class="info-item">
        <span class="info-label">${cat} (${data.count})</span>
        <span class="info-value" style="color: #dc2626;">$${data.total.toFixed(2)}</span>
      </div>
    `).join('');

    const content = `
      ${generatePrintHeader('تقرير المصاريف', dateFilter.from || dateFilter.to ? `الفترة: ${dateFilter.from || 'البداية'} - ${dateFilter.to || 'النهاية'}` : null)}
      
      <div class="summary-cards">
        <div class="summary-card negative">
          <div class="card-label">إجمالي المصاريف</div>
          <div class="card-value">$${totalExpenses.toFixed(2)}</div>
        </div>
        <div class="summary-card">
          <div class="card-label">عدد المصاريف</div>
          <div class="card-value">${expenses.length}</div>
        </div>
        <div class="summary-card">
          <div class="card-label">عدد الفئات</div>
          <div class="card-value">${Object.keys(expensesByCategory).length}</div>
        </div>
      </div>

      <div class="info-grid" style="margin-bottom: 20px;">
        <div style="grid-column: span 2; font-weight: 600; color: #1e293b; margin-bottom: 10px;">توزيع المصاريف حسب الفئة:</div>
        ${categoryBreakdown}
      </div>

      <table class="items-table">
        <thead>
          <tr>
            <th style="width: 40px;">#</th>
            <th style="width: 100px;">التاريخ</th>
            <th>الفئة</th>
            <th>الوصف</th>
            <th style="width: 100px;">المبلغ</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="totals-section">
        <div class="total-row grand-total">
          <span class="label">إجمالي المصاريف:</span>
          <span class="value" style="color: #dc2626;">$${totalExpenses.toFixed(2)}</span>
        </div>
      </div>

      ${generatePrintFooter()}
    `;

    printDocument(content);
  };

  const fetchData = async () => {
    try {
      const [expData, catData] = await Promise.all([getExpenses({ category_id: categoryFilter, from_date: dateFilter.from, to_date: dateFilter.to }), getExpenseCategories()]);
      setExpenses(expData); setCategories(catData);
    } catch (error) { toast.error(error.message); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [categoryFilter, dateFilter]);

  const handleCreateCategory = async (data) => { await createExpenseCategory(data); toast.success('تم إضافة الفئة بنجاح'); fetchData(); };
  const handleCreateExpense = async (data) => { await createExpense(data); toast.success('تم إضافة المصروف بنجاح'); fetchData(); };
  const handleDeleteExpense = async (id) => { try { await deleteExpense(id); toast.success('تم حذف المصروف'); fetchData(); } catch (error) { toast.error(error.message); } };
  const handleDeleteCategory = async (id) => { try { await deleteExpenseCategory(id); toast.success('تم حذف الفئة'); fetchData(); } catch (error) { toast.error(error.message); } };

  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="expenses-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-white flex items-center gap-3"><Receipt size={32} className="text-yellow-500" />المصاريف</h1><p className="text-zinc-400 mt-1">إدارة مصاريف الشركة</p></div>
        <div className="flex gap-2">
          <button onClick={() => setCategoryModalOpen(true)} className="btn-outline flex items-center gap-2"><FolderTree size={18} />فئة جديدة</button>
          <button onClick={() => setExpenseModalOpen(true)} className="btn-gold flex items-center gap-2" data-testid="add-expense-btn"><Plus size={20} />إضافة مصروف</button>
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2" data-testid="print-expenses-btn"><Printer size={18} />طباعة</button>
        </div>
      </div>

      {/* Categories */}
      <div className="stat-card">
        <h3 className="text-lg font-semibold text-white mb-3">فئات المصاريف</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div key={cat.id} className={`px-3 py-1.5 rounded-full border flex items-center gap-2 ${cat.parent_id ? 'border-zinc-700 bg-zinc-800/50' : 'border-yellow-500/30 bg-yellow-500/10'}`}>
              <span className={cat.parent_id ? 'text-zinc-300' : 'text-yellow-500'}>{cat.name}</span>
              <button onClick={() => handleDeleteCategory(cat.id)} className="text-zinc-500 hover:text-red-500"><X size={14} /></button>
            </div>
          ))}
          {categories.length === 0 && <p className="text-zinc-500 text-sm">لا توجد فئات</p>}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="form-input w-48"><option value="">جميع الفئات</option>{categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}</select>
        <input type="date" value={dateFilter.from} onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })} className="form-input w-40" placeholder="من" />
        <input type="date" value={dateFilter.to} onChange={(e) => setDateFilter({ ...dateFilter, to: e.target.value })} className="form-input w-40" placeholder="إلى" />
      </div>

      {/* Expenses Table */}
      <div className="stat-card overflow-hidden p-0">
        {loading ? (<div className="flex items-center justify-center py-12"><div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>) : expenses.length === 0 ? (<div className="text-center py-12"><Receipt size={24} className="text-zinc-500 mx-auto mb-4" /><p className="text-zinc-400">لا توجد مصاريف</p></div>) : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>التاريخ</th><th>الفئة</th><th>الوصف</th><th>المبلغ</th><th>الإجراءات</th></tr></thead><tbody>
            {expenses.map((exp) => (<tr key={exp.id}><td className="text-zinc-400">{exp.date}</td><td><span className="px-2 py-1 bg-zinc-800 rounded text-xs text-zinc-300">{exp.category_name}</span></td><td className="text-white">{exp.description}</td><td className="text-red-500 font-semibold">${exp.amount?.toFixed(2)}</td><td><button onClick={() => handleDeleteExpense(exp.id)} className="p-2 text-zinc-400 hover:text-red-500"><Trash2 size={18} /></button></td></tr>))}
          </tbody></table></div>)}
      </div>

      {/* Total */}
      <div className="stat-card flex items-center justify-between">
        <span className="text-zinc-400">إجمالي المصاريف:</span>
        <span className="text-2xl font-bold text-red-500">${totalExpenses.toFixed(2)}</span>
      </div>

      <CategoryModal isOpen={categoryModalOpen} onClose={() => setCategoryModalOpen(false)} categories={categories} onSave={handleCreateCategory} />
      <ExpenseModal isOpen={expenseModalOpen} onClose={() => setExpenseModalOpen(false)} categories={categories} onSave={handleCreateExpense} />
    </div>
  );
}
