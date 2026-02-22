import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Phone, 
  Mail, 
  MapPin,
  DollarSign,
  X,
  Loader2,
  Calendar,
  Printer
} from 'lucide-react';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../services/api';
import { toast } from 'sonner';
import { 
  generatePrintHeader, 
  generatePrintFooter, 
  formatDate,
  printDocument
} from '../utils/printStyles';

const CustomerModal = ({ isOpen, onClose, customer, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    entry_date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        phone: customer.phone || '',
        email: customer.email || '',
        address: customer.address || '',
        notes: customer.notes || '',
        entry_date: customer.entry_date || new Date().toISOString().split('T')[0]
      });
    } else {
      setFormData({ name: '', phone: '', email: '', address: '', notes: '', entry_date: new Date().toISOString().split('T')[0] });
    }
  }, [customer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('يرجى إدخال اسم العميل');
      return;
    }
    
    setLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white">
            {customer ? 'تعديل العميل' : 'إضافة عميل جديد'}
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div>
              <label className="form-label">اسم العميل *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="form-input"
                placeholder="أدخل اسم العميل"
                data-testid="customer-name-input"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">رقم الهاتف</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="form-input"
                  placeholder="رقم الهاتف"
                  data-testid="customer-phone-input"
                />
              </div>
              <div>
                <label className="form-label">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="form-input"
                  placeholder="البريد الإلكتروني"
                  data-testid="customer-email-input"
                />
              </div>
            </div>
            
            <div>
              <label className="form-label">العنوان</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="form-input"
                placeholder="العنوان"
                data-testid="customer-address-input"
              />
            </div>
            
            <div>
              <label className="form-label">تاريخ الإدخال</label>
              <input
                type="date"
                value={formData.entry_date}
                onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                className="form-input"
                data-testid="customer-date-input"
              />
            </div>
            
            <div>
              <label className="form-label">ملاحظات</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="form-input min-h-[80px] resize-none"
                placeholder="ملاحظات إضافية..."
                data-testid="customer-notes-input"
              />
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">
              إلغاء
            </button>
            <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">
              {loading && <Loader2 size={18} className="animate-spin" />}
              {customer ? 'تحديث' : 'إضافة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, itemName }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white">تأكيد الحذف</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        <div className="modal-body">
          <p className="text-zinc-300">
            هل أنت متأكد من حذف <span className="text-yellow-500 font-semibold">{itemName}</span>؟
          </p>
          <p className="text-zinc-500 text-sm mt-2">هذا الإجراء لا يمكن التراجع عنه.</p>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-outline">إلغاء</button>
          <button onClick={onConfirm} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md font-medium">
            حذف
          </button>
        </div>
      </div>
    </div>
  );
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, customer: null });

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('ar-SA');
  };

  const handlePrint = () => {
    const printContent = `
      <html dir="rtl">
      <head>
        <title>قائمة العملاء - MOIN</title>
        <style>
          body { font-family: 'Cairo', Arial, sans-serif; padding: 20px; direction: rtl; }
          h1 { text-align: center; color: #333; margin-bottom: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { width: 80px; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
          th { background: #f5f5f5; font-weight: bold; }
          .total { margin-top: 20px; text-align: left; font-weight: bold; }
          .print-date { text-align: left; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png" class="logo" />
          <h1>MOIN INTERNATIONAL TRADE</h1>
          <h2>قائمة العملاء</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>الاسم</th>
              <th>رقم الهاتف</th>
              <th>البريد الإلكتروني</th>
              <th>العنوان</th>
              <th>الرصيد</th>
              <th>تاريخ الإضافة</th>
            </tr>
          </thead>
          <tbody>
            ${customers.map((c, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${c.name}</td>
                <td>${c.phone || '-'}</td>
                <td>${c.email || '-'}</td>
                <td>${c.address || '-'}</td>
                <td style="color: ${c.balance > 0 ? 'red' : 'green'}">$${Math.abs(c.balance || 0).toFixed(2)}</td>
                <td>${formatDate(c.created_at)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="total">إجمالي العملاء: ${customers.length}</div>
        <div class="print-date">تاريخ الطباعة: ${new Date().toLocaleDateString('ar-SA')} - ${new Date().toLocaleTimeString('ar-SA')}</div>
      </body>
      </html>
    `;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  const fetchCustomers = async () => {
    try {
      const data = await getCustomers(search);
      setCustomers(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const handleSave = async (formData) => {
    if (selectedCustomer) {
      await updateCustomer(selectedCustomer.id, formData);
      toast.success('تم تحديث العميل بنجاح');
    } else {
      await createCustomer(formData);
      toast.success('تم إضافة العميل بنجاح');
    }
    fetchCustomers();
  };

  const handleDelete = async () => {
    try {
      await deleteCustomer(deleteModal.customer.id);
      toast.success('تم حذف العميل بنجاح');
      fetchCustomers();
    } catch (error) {
      toast.error(error.message);
    }
    setDeleteModal({ open: false, customer: null });
  };

  const openEditModal = (customer) => {
    setSelectedCustomer(customer);
    setModalOpen(true);
  };

  const openCreateModal = () => {
    setSelectedCustomer(null);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="customers-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">العملاء</h1>
          <p className="text-zinc-400 mt-1">إدارة بيانات العملاء</p>
        </div>
        <button
          onClick={openCreateModal}
          className="btn-gold flex items-center gap-2 w-fit"
          data-testid="add-customer-btn"
        >
          <Plus size={20} />
          إضافة عميل جديد
        </button>
        <button
          onClick={handlePrint}
          className="btn-outline flex items-center gap-2 w-fit"
          data-testid="print-customers-btn"
        >
          <Printer size={20} />
          طباعة
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="البحث بالاسم أو رقم الهاتف..."
          className="search-input pr-10"
          data-testid="customer-search-input"
        />
      </div>

      {/* Table */}
      <div className="stat-card overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
          </div>
        ) : customers.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <DollarSign size={24} className="text-zinc-500" />
            </div>
            <p className="text-zinc-400">لا يوجد عملاء</p>
            <p className="text-zinc-600 text-sm mt-1">ابدأ بإضافة عميل جديد</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>رقم الهاتف</th>
                  <th>البريد الإلكتروني</th>
                  <th>العنوان</th>
                  <th>الرصيد</th>
                  <th>تاريخ الإضافة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} data-testid={`customer-row-${customer.id}`}>
                    <td className="font-medium text-white">{customer.name}</td>
                    <td>
                      {customer.phone ? (
                        <span className="flex items-center gap-1 text-zinc-300">
                          <Phone size={14} className="text-zinc-500" />
                          {customer.phone}
                        </span>
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>
                    <td>
                      {customer.email ? (
                        <span className="flex items-center gap-1 text-zinc-300">
                          <Mail size={14} className="text-zinc-500" />
                          {customer.email}
                        </span>
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>
                    <td>
                      {customer.address ? (
                        <span className="flex items-center gap-1 text-zinc-300">
                          <MapPin size={14} className="text-zinc-500" />
                          {customer.address}
                        </span>
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>
                    <td>
                      <span className={`font-semibold ${customer.balance > 0 ? 'text-red-500' : 'text-green-500'}`}>
                        ${Math.abs(customer.balance || 0).toFixed(2)}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-center gap-1 text-zinc-400 text-sm">
                        <Calendar size={14} />
                        {formatDate(customer.created_at)}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(customer)}
                          className="p-2 text-zinc-400 hover:text-yellow-500 transition-colors"
                          data-testid={`edit-customer-${customer.id}`}
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => setDeleteModal({ open: true, customer })}
                          className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                          data-testid={`delete-customer-${customer.id}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Total Count */}
      <div className="text-zinc-500 text-sm">
        إجمالي العملاء: <span className="text-yellow-500 font-semibold">{customers.length}</span>
      </div>

      {/* Modals */}
      <CustomerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={selectedCustomer}
        onSave={handleSave}
      />

      <DeleteConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, customer: null })}
        onConfirm={handleDelete}
        itemName={deleteModal.customer?.name}
      />
    </div>
  );
}
