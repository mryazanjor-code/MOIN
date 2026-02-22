import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X,
  Loader2,
  Package,
  Barcode,
  AlertTriangle,
  Calendar,
  Printer,
  ScanLine,
  Tag
} from 'lucide-react';
import { getProducts, createProduct, updateProduct, deleteProduct, getWarehouses } from '../services/api';
import { toast } from 'sonner';
import { generatePrintHeader, generatePrintFooter, formatDate, printDocument } from '../utils/printStyles';
import BarcodeScanner from '../components/BarcodeScanner';
import BarcodePrintModal from '../components/BarcodePrintModal';

const ProductModal = ({ isOpen, onClose, product, onSave, warehouses }) => {
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    category: '',
    unit: 'قطعة',
    purchase_price: 0,
    sale_price: 0,
    min_quantity: 10,
    initial_quantity: 0,
    warehouse_id: '',
    notes: '',
    entry_date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        barcode: product.barcode || '',
        category: product.category || '',
        unit: product.unit || 'قطعة',
        purchase_price: product.purchase_price || 0,
        sale_price: product.sale_price || 0,
        min_quantity: product.min_quantity || 10,
        initial_quantity: 0,
        warehouse_id: '',
        notes: product.notes || '',
        entry_date: product.entry_date || new Date().toISOString().split('T')[0]
      });
    } else {
      setFormData({
        name: '',
        barcode: '',
        category: '',
        unit: 'قطعة',
        purchase_price: 0,
        sale_price: 0,
        min_quantity: 10,
        initial_quantity: 0,
        warehouse_id: '',
        notes: '',
        entry_date: new Date().toISOString().split('T')[0]
      });
    }
  }, [product]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('يرجى إدخال اسم المنتج');
      return;
    }
    
    // Validation for new products
    if (!product) {
      if (formData.initial_quantity <= 0) {
        toast.error('يرجى إدخال الكمية المبدئية');
        return;
      }
      if (!formData.warehouse_id) {
        toast.error('يرجى اختيار المستودع للكمية المبدئية');
        return;
      }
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
      <div className="modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white">
            {product ? 'تعديل المنتج' : 'إضافة منتج جديد'}
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">اسم المنتج *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="أدخل اسم المنتج"
                  data-testid="product-name-input"
                />
              </div>
              <div>
                <label className="form-label">الباركود</label>
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  className="form-input"
                  placeholder="رقم الباركود"
                  data-testid="product-barcode-input"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">التصنيف</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="form-input"
                  placeholder="تصنيف المنتج"
                />
              </div>
              <div>
                <label className="form-label">وحدة القياس</label>
                <select
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="form-input"
                >
                  <option value="قطعة">قطعة</option>
                  <option value="كيلو">كيلو</option>
                  <option value="لتر">لتر</option>
                  <option value="متر">متر</option>
                  <option value="علبة">علبة</option>
                  <option value="كرتون">كرتون</option>
                  <option value="طن">طن</option>
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="form-label">سعر الشراء ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.purchase_price}
                  onChange={(e) => setFormData({ ...formData, purchase_price: parseFloat(e.target.value) || 0 })}
                  className="form-input"
                  placeholder="0.00"
                  data-testid="product-purchase-price-input"
                />
              </div>
              <div>
                <label className="form-label">سعر البيع ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.sale_price}
                  onChange={(e) => setFormData({ ...formData, sale_price: parseFloat(e.target.value) || 0 })}
                  className="form-input"
                  placeholder="0.00"
                  data-testid="product-sale-price-input"
                />
              </div>
              <div>
                <label className="form-label">الحد الأدنى للمخزون</label>
                <input
                  type="number"
                  value={formData.min_quantity}
                  onChange={(e) => setFormData({ ...formData, min_quantity: parseInt(e.target.value) || 0 })}
                  className="form-input"
                  placeholder="10"
                />
              </div>
            </div>

            {/* Initial Quantity - Only for new products */}
            {!product && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <h4 className="text-yellow-500 font-semibold mb-3 flex items-center gap-2">
                  <Package size={18} />
                  الكمية المبدئية (مطلوب)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">الكمية المبدئية *</label>
                    <input
                      type="number"
                      min="1"
                      value={formData.initial_quantity}
                      onChange={(e) => setFormData({ ...formData, initial_quantity: parseInt(e.target.value) || 0 })}
                      className="form-input"
                      placeholder="أدخل الكمية"
                      data-testid="product-initial-quantity-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">المستودع *</label>
                    <select
                      value={formData.warehouse_id}
                      onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                      className="form-input"
                      data-testid="product-warehouse-select"
                    >
                      <option value="">اختر المستودع</option>
                      {warehouses.filter(w => !w.is_damaged).map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Profit margin display */}
            {formData.purchase_price > 0 && formData.sale_price > 0 && (
              <div className="bg-zinc-800/50 rounded-lg p-3 border border-zinc-700">
                <p className="text-sm text-zinc-400">
                  هامش الربح: 
                  <span className={`font-semibold mr-2 ${formData.sale_price > formData.purchase_price ? 'text-green-500' : 'text-red-500'}`}>
                    ${(formData.sale_price - formData.purchase_price).toFixed(2)}
                  </span>
                  <span className="text-zinc-500">
                    ({(((formData.sale_price - formData.purchase_price) / formData.purchase_price) * 100).toFixed(1)}%)
                  </span>
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">تاريخ الإدخال</label>
                <input
                  type="date"
                  value={formData.entry_date}
                  onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                  className="form-input"
                  data-testid="product-entry-date-input"
                />
              </div>
              <div>
                <label className="form-label">ملاحظات</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="form-input min-h-[60px] resize-none"
                  placeholder="ملاحظات إضافية..."
                />
              </div>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">
              إلغاء
            </button>
            <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">
              {loading && <Loader2 size={18} className="animate-spin" />}
              {product ? 'تحديث' : 'إضافة'}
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

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, product: null });
  const [scannerOpen, setScannerOpen] = useState(false);
  const [labelPrintOpen, setLabelPrintOpen] = useState(false);

  const categories = [...new Set(products.map(p => p.category).filter(Boolean))];

  const fetchData = async () => {
    try {
      const [productsData, warehousesData] = await Promise.all([
        getProducts(search, categoryFilter),
        getWarehouses(false)
      ]);
      setProducts(productsData);
      setWarehouses(warehousesData);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, categoryFilter]);

  const handleSave = async (formData) => {
    if (selectedProduct) {
      await updateProduct(selectedProduct.id, formData);
      toast.success('تم تحديث المنتج بنجاح');
    } else {
      await createProduct(formData);
      toast.success('تم إضافة المنتج بنجاح');
    }
    fetchData();
  };

  const handleDelete = async () => {
    try {
      await deleteProduct(deleteModal.product.id);
      toast.success('تم حذف المنتج بنجاح');
      fetchData();
    } catch (error) {
      toast.error(error.message);
    }
    setDeleteModal({ open: false, product: null });
  };

  const handleBarcodeScan = (barcode) => {
    setSearch(barcode);
    toast.success(`تم مسح الباركود: ${barcode}`);
  };

  const openEditModal = (product) => {
    setSelectedProduct(product);
    setModalOpen(true);
  };

  const openCreateModal = () => {
    setSelectedProduct(null);
    setModalOpen(true);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('ar-SA');
  };

  const handlePrint = () => {
    const printContent = `
      <html dir="rtl">
      <head>
        <title>قائمة المنتجات - MOIN</title>
        <style>
          body { font-family: 'Cairo', Arial, sans-serif; padding: 20px; direction: rtl; }
          h1 { text-align: center; color: #333; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { width: 80px; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          th { background: #f5f5f5; font-weight: bold; }
          .green { color: green; }
          .total { margin-top: 20px; font-weight: bold; }
          .print-date { text-align: left; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png" class="logo" />
          <h1>MOIN INTERNATIONAL TRADE</h1>
          <h2>قائمة المنتجات</h2>
        </div>
        <table>
          <thead><tr><th>#</th><th>المنتج</th><th>الباركود</th><th>التصنيف</th><th>الوحدة</th><th>سعر الشراء</th><th>سعر البيع</th><th>الحد الأدنى</th></tr></thead>
          <tbody>
            ${products.map((p, i) => `<tr><td>${i + 1}</td><td>${p.name}</td><td>${p.barcode || '-'}</td><td>${p.category || '-'}</td><td>${p.unit}</td><td>$${p.purchase_price?.toFixed(2)}</td><td class="green">$${p.sale_price?.toFixed(2)}</td><td>${p.min_quantity}</td></tr>`).join('')}
          </tbody>
        </table>
        <div class="total">إجمالي المنتجات: ${products.length}</div>
        <div class="print-date">تاريخ الطباعة: ${new Date().toLocaleDateString('ar-SA')}</div>
      </body>
      </html>
    `;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="products-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">المنتجات</h1>
          <p className="text-zinc-400 mt-1">إدارة المنتجات والأصناف</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setScannerOpen(true)}
            className="btn-outline flex items-center gap-2"
            data-testid="scan-barcode-btn"
          >
            <ScanLine size={18} />
            مسح باركود
          </button>
          <button
            onClick={() => setLabelPrintOpen(true)}
            className="btn-outline flex items-center gap-2"
            data-testid="print-labels-btn"
          >
            <Tag size={18} />
            طباعة ملصقات
          </button>
          <button
            onClick={openCreateModal}
            className="btn-gold flex items-center gap-2"
            data-testid="add-product-btn"
          >
            <Plus size={20} />
            إضافة منتج
          </button>
          <button
            onClick={handlePrint}
            className="btn-outline flex items-center gap-2"
            data-testid="print-products-btn"
          >
            <Printer size={18} />
            طباعة
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="البحث بالاسم أو الباركود..."
            className="search-input pr-10"
            data-testid="product-search-input"
          />
        </div>
        {categories.length > 0 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="form-input w-48"
          >
            <option value="">جميع التصنيفات</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="stat-card overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package size={24} className="text-zinc-500" />
            </div>
            <p className="text-zinc-400">لا يوجد منتجات</p>
            <p className="text-zinc-600 text-sm mt-1">ابدأ بإضافة منتج جديد</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>الباركود</th>
                  <th>التصنيف</th>
                  <th>الوحدة</th>
                  <th>سعر الشراء</th>
                  <th>سعر البيع</th>
                  <th>الحد الأدنى</th>
                  <th>تاريخ الإضافة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} data-testid={`product-row-${product.id}`}>
                    <td className="font-medium text-white">{product.name}</td>
                    <td>
                      {product.barcode ? (
                        <span className="flex items-center gap-1 text-zinc-300 font-mono text-sm">
                          <Barcode size={14} className="text-zinc-500" />
                          {product.barcode}
                        </span>
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>
                    <td>
                      {product.category ? (
                        <span className="bg-zinc-800 px-2 py-1 rounded text-xs text-zinc-300">
                          {product.category}
                        </span>
                      ) : (
                        <span className="text-zinc-600">-</span>
                      )}
                    </td>
                    <td className="text-zinc-300">{product.unit}</td>
                    <td className="text-zinc-300">${product.purchase_price?.toFixed(2)}</td>
                    <td className="text-green-500 font-semibold">${product.sale_price?.toFixed(2)}</td>
                    <td>
                      <span className="flex items-center gap-1">
                        {product.min_quantity}
                        {product.min_quantity > 0 && (
                          <AlertTriangle size={14} className="text-yellow-500" />
                        )}
                      </span>
                    </td>
                    <td>
                      <span className="flex items-center gap-1 text-zinc-400 text-sm">
                        <Calendar size={14} />
                        {formatDate(product.created_at)}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-2 text-zinc-400 hover:text-yellow-500 transition-colors"
                          data-testid={`edit-product-${product.id}`}
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => setDeleteModal({ open: true, product })}
                          className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                          data-testid={`delete-product-${product.id}`}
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
        إجمالي المنتجات: <span className="text-yellow-500 font-semibold">{products.length}</span>
      </div>

      {/* Modals */}
      <ProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={selectedProduct}
        onSave={handleSave}
        warehouses={warehouses}
      />

      <DeleteConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, product: null })}
        onConfirm={handleDelete}
        itemName={deleteModal.product?.name}
      />

      <BarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
      />

      <BarcodePrintModal
        isOpen={labelPrintOpen}
        onClose={() => setLabelPrintOpen(false)}
        products={products}
      />
    </div>
  );
}
