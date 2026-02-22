import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X,
  Loader2,
  Warehouse as WarehouseIcon,
  MapPin,
  AlertTriangle,
  ArrowRightLeft,
  Package,
  Printer,
  Eye,
  Calendar
} from 'lucide-react';
import { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse, getStock, transferStock, getProducts, getInventoryReport } from '../services/api';
import { toast } from 'sonner';
import { generatePrintHeader, generatePrintFooter, generateSignatures, formatDate, printDocument } from '../utils/printStyles';

const COMPANY_LOGO = "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png";

const WarehouseModal = ({ isOpen, onClose, warehouse, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    location: '',
    warehouse_type: 'عادي',
    is_damaged: false,
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (warehouse) {
      setFormData({
        name: warehouse.name || '',
        code: warehouse.code || '',
        location: warehouse.location || '',
        warehouse_type: warehouse.warehouse_type || 'عادي',
        is_damaged: warehouse.is_damaged || false,
        notes: warehouse.notes || ''
      });
    } else {
      setFormData({ name: '', code: '', location: '', warehouse_type: 'عادي', is_damaged: false, notes: '' });
    }
  }, [warehouse]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      toast.error('يرجى إدخال اسم ورمز المستودع');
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
            {warehouse ? 'تعديل المستودع' : 'إضافة مستودع جديد'}
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">اسم المستودع *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="أدخل اسم المستودع"
                  data-testid="warehouse-name-input"
                />
              </div>
              <div>
                <label className="form-label">رمز المستودع *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="form-input"
                  placeholder="مثال: WH1"
                  data-testid="warehouse-code-input"
                />
              </div>
            </div>
            
            <div>
              <label className="form-label">الموقع</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="form-input"
                placeholder="موقع المستودع"
              />
            </div>

            <div>
              <label className="form-label">نوع المستودع *</label>
              <select
                value={formData.warehouse_type}
                onChange={(e) => setFormData({ ...formData, warehouse_type: e.target.value })}
                className="form-input"
                data-testid="warehouse-type-select"
              >
                <option value="عادي">مستودع عادي</option>
                <option value="رئيسي">مستودع رئيسي</option>
                <option value="فرعي">مستودع فرعي</option>
                <option value="مؤقت">مستودع مؤقت</option>
                <option value="تبريد">مستودع تبريد</option>
                <option value="تجميد">مستودع تجميد</option>
              </select>
            </div>

            <div className="flex items-center gap-3 bg-zinc-800/50 p-3 rounded-lg">
              <input
                type="checkbox"
                id="is_damaged"
                checked={formData.is_damaged}
                onChange={(e) => setFormData({ ...formData, is_damaged: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-yellow-500 focus:ring-yellow-500"
              />
              <label htmlFor="is_damaged" className="text-zinc-300 text-sm flex items-center gap-2">
                <AlertTriangle size={16} className="text-red-500" />
                مستودع المواد التالفة
              </label>
            </div>
            
            <div>
              <label className="form-label">ملاحظات</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="form-input min-h-[80px] resize-none"
                placeholder="ملاحظات إضافية..."
              />
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">
              إلغاء
            </button>
            <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">
              {loading && <Loader2 size={18} className="animate-spin" />}
              {warehouse ? 'تحديث' : 'إضافة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const TransferModal = ({ isOpen, onClose, warehouses, onTransfer }) => {
  const [formData, setFormData] = useState({
    from_warehouse_id: '',
    to_warehouse_id: '',
    product_id: '',
    quantity: 1,
    reason: ''
  });
  const [products, setProducts] = useState([]);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getProducts();
        setProducts(data);
      } catch (error) {
        console.error(error);
      }
    };
    if (isOpen) fetchProducts();
  }, [isOpen]);

  useEffect(() => {
    const fetchStock = async () => {
      if (formData.from_warehouse_id) {
        try {
          const data = await getStock(formData.from_warehouse_id);
          setStock(data);
        } catch (error) {
          console.error(error);
        }
      }
    };
    fetchStock();
  }, [formData.from_warehouse_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.from_warehouse_id || !formData.to_warehouse_id || !formData.product_id) {
      toast.error('يرجى تعبئة جميع الحقول المطلوبة');
      return;
    }
    if (formData.from_warehouse_id === formData.to_warehouse_id) {
      toast.error('لا يمكن النقل إلى نفس المستودع');
      return;
    }
    
    setLoading(true);
    try {
      await onTransfer(formData);
      onClose();
      setFormData({
        from_warehouse_id: '',
        to_warehouse_id: '',
        product_id: '',
        quantity: 1,
        reason: ''
      });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const availableQty = stock.find(s => s.product_id === formData.product_id)?.quantity || 0;

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ArrowRightLeft size={24} className="text-yellow-500" />
            نقل مخزون
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">من المستودع *</label>
                <select
                  value={formData.from_warehouse_id}
                  onChange={(e) => setFormData({ ...formData, from_warehouse_id: e.target.value, product_id: '' })}
                  className="form-input"
                  data-testid="transfer-from-warehouse"
                >
                  <option value="">اختر المستودع المصدر</option>
                  {warehouses.filter(w => !w.is_damaged).map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">إلى المستودع *</label>
                <select
                  value={formData.to_warehouse_id}
                  onChange={(e) => setFormData({ ...formData, to_warehouse_id: e.target.value })}
                  className="form-input"
                  data-testid="transfer-to-warehouse"
                >
                  <option value="">اختر المستودع الهدف</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} {w.is_damaged && '(تالف)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div>
              <label className="form-label">المنتج *</label>
              <select
                value={formData.product_id}
                onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                className="form-input"
                disabled={!formData.from_warehouse_id}
                data-testid="transfer-product"
              >
                <option value="">اختر المنتج</option>
                {stock.filter(s => s.quantity > 0).map((s) => (
                  <option key={s.product_id} value={s.product_id}>
                    {s.product_name} (متوفر: {s.quantity})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">الكمية * (المتوفر: {availableQty})</label>
              <input
                type="number"
                min="1"
                max={availableQty}
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                className="form-input"
                data-testid="transfer-quantity"
              />
            </div>
            
            <div>
              <label className="form-label">السبب</label>
              <textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="form-input min-h-[80px] resize-none"
                placeholder="سبب النقل (مثال: تلف، نقل بين فروع...)"
              />
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">
              إلغاء
            </button>
            <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">
              {loading && <Loader2 size={18} className="animate-spin" />}
              نقل
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Print Inventory Modal
const PrintInventoryModal = ({ isOpen, onClose, warehouse, stock }) => {
  if (!isOpen) return null;

  const totalItems = stock.reduce((sum, s) => sum + s.quantity, 0);
  const totalValue = stock.reduce((sum, s) => sum + (s.quantity * (s.purchase_price || 0)), 0);

  const handlePrint = () => {
    const tableRows = stock.map((item, index) => `
      <tr>
        <td class="number">${index + 1}</td>
        <td>${item.product_name}</td>
        <td style="font-family: monospace; font-size: 10px;">${item.product_barcode || '-'}</td>
        <td class="number">${item.quantity}</td>
        <td class="price">$${item.purchase_price?.toFixed(2) || '0.00'}</td>
        <td class="price">$${item.sale_price?.toFixed(2) || '0.00'}</td>
        <td class="total">$${(item.quantity * (item.purchase_price || 0)).toFixed(2)}</td>
      </tr>
    `).join('');

    const content = `
      ${generatePrintHeader('تقرير جرد المستودع', `رمز المستودع: ${warehouse?.code}`)}
      
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">اسم المستودع:</span>
          <span class="info-value">${warehouse?.name || '-'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">رمز المستودع:</span>
          <span class="info-value">${warehouse?.code || '-'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">الموقع:</span>
          <span class="info-value">${warehouse?.location || '-'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">تاريخ الجرد:</span>
          <span class="info-value">${formatDate(new Date())}</span>
        </div>
        <div class="info-item">
          <span class="info-label">نوع المستودع:</span>
          <span class="info-value">${warehouse?.warehouse_type || 'عادي'}</span>
        </div>
        <div class="info-item">
          <span class="info-label">الحالة:</span>
          <span class="info-value">${warehouse?.is_damaged ? 'مستودع تالف' : 'نشط'}</span>
        </div>
      </div>

      <div class="summary-cards">
        <div class="summary-card">
          <div class="card-label">عدد المنتجات</div>
          <div class="card-value">${stock.length}</div>
        </div>
        <div class="summary-card warning">
          <div class="card-label">إجمالي القطع</div>
          <div class="card-value">${totalItems}</div>
        </div>
        <div class="summary-card positive">
          <div class="card-label">إجمالي القيمة</div>
          <div class="card-value">$${totalValue.toFixed(2)}</div>
        </div>
      </div>

      ${stock.length > 0 ? `
        <table class="items-table">
          <thead>
            <tr>
              <th style="width: 40px;">#</th>
              <th>المنتج</th>
              <th>الباركود</th>
              <th style="width: 70px;">الكمية</th>
              <th style="width: 90px;">سعر الشراء</th>
              <th style="width: 90px;">سعر البيع</th>
              <th style="width: 100px;">القيمة</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      ` : `
        <div style="text-align: center; padding: 40px; background: #f8fafc; border-radius: 8px; color: #64748b;">
          لا توجد منتجات في هذا المستودع
        </div>
      `}

      <div class="totals-section">
        <div class="total-row subtotal">
          <span class="label">عدد المنتجات:</span>
          <span class="value">${stock.length}</span>
        </div>
        <div class="total-row subtotal">
          <span class="label">إجمالي القطع:</span>
          <span class="value">${totalItems}</span>
        </div>
        <div class="total-row grand-total">
          <span class="label">إجمالي القيمة:</span>
          <span class="value">$${totalValue.toFixed(2)}</span>
        </div>
      </div>

      ${generateSignatures(['أمين المستودع', 'المحاسب', 'المدير'])}
      ${generatePrintFooter()}
    `;

    printDocument(content);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-4xl max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Printer size={24} className="text-yellow-500" />
            طباعة جرد المستودع
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint} className="btn-gold flex items-center gap-2" data-testid="print-inventory-btn">
              <Printer size={18} />
              طباعة
            </button>
            <button onClick={onClose} className="text-zinc-400 hover:text-white">
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="modal-body">
          {/* Preview Header */}
          <div className="text-center mb-6 pb-4 border-b border-zinc-700">
            <img src={COMPANY_LOGO} alt="MOIN" className="w-16 h-16 mx-auto mb-2" />
            <h1 className="text-lg font-bold text-white">MOIN INTERNATIONAL TRADE</h1>
            <p className="text-zinc-400 text-sm">معاينة تقرير جرد المستودع</p>
          </div>

          {/* Warehouse Info Preview */}
          <div className="bg-zinc-800/50 rounded-lg p-4 mb-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-zinc-400">اسم المستودع:</p>
                <p className="text-white font-semibold">{warehouse?.name}</p>
              </div>
              <div className="text-left">
                <p className="text-zinc-400">رمز المستودع:</p>
                <p className="text-yellow-500 font-mono">{warehouse?.code}</p>
              </div>
              <div>
                <p className="text-zinc-400">تاريخ الجرد:</p>
                <p className="text-white">{new Date().toLocaleDateString('ar-SA')}</p>
              </div>
              <div className="text-left">
                <p className="text-zinc-400">الوقت:</p>
                <p className="text-white">{new Date().toLocaleTimeString('ar-SA')}</p>
              </div>
            </div>
          </div>

          {/* Summary Cards Preview */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700 text-center">
              <p className="text-zinc-400 text-sm">عدد المنتجات</p>
              <p className="text-2xl font-bold text-white">{stock.length}</p>
            </div>
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700 text-center">
              <p className="text-zinc-400 text-sm">إجمالي القطع</p>
              <p className="text-2xl font-bold text-yellow-500">{totalItems}</p>
            </div>
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700 text-center">
              <p className="text-zinc-400 text-sm">إجمالي القيمة</p>
              <p className="text-2xl font-bold text-green-500">${totalValue.toFixed(2)}</p>
            </div>
          </div>

          {/* Stock Table Preview */}
          {stock.length === 0 ? (
            <div className="text-center py-12 bg-zinc-800/30 rounded-lg">
              <Package size={48} className="text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-400">لا توجد منتجات في هذا المستودع</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-zinc-700">
                    <th className="text-right py-2 text-zinc-400">#</th>
                    <th className="text-right py-2 text-zinc-400">المنتج</th>
                    <th className="text-right py-2 text-zinc-400">الباركود</th>
                    <th className="text-center py-2 text-zinc-400">الكمية</th>
                    <th className="text-center py-2 text-zinc-400">سعر الشراء</th>
                    <th className="text-center py-2 text-zinc-400">سعر البيع</th>
                    <th className="text-left py-2 text-zinc-400">القيمة</th>
                  </tr>
                </thead>
                <tbody>
                  {stock.map((item, index) => (
                    <tr key={index} className="border-b border-zinc-800">
                      <td className="py-2 text-zinc-400">{index + 1}</td>
                      <td className="py-2 text-white">{item.product_name}</td>
                      <td className="py-2 text-zinc-400 font-mono text-xs">{item.product_barcode || '-'}</td>
                      <td className="py-2 text-center text-white font-semibold">{item.quantity}</td>
                      <td className="py-2 text-center text-zinc-300">${item.purchase_price?.toFixed(2) || '0.00'}</td>
                      <td className="py-2 text-center text-zinc-300">${item.sale_price?.toFixed(2) || '0.00'}</td>
                      <td className="py-2 text-left text-green-500">${(item.quantity * (item.purchase_price || 0)).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer Note */}
          <div className="mt-6 pt-4 border-t border-zinc-800 text-center">
            <p className="text-zinc-500 text-xs">
              اضغط على زر "طباعة" لفتح معاينة الطباعة الاحترافية
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// View Stock Modal
const ViewStockModal = ({ isOpen, onClose, warehouse, stock, onPrint }) => {
  if (!isOpen) return null;

  const totalItems = stock.reduce((sum, s) => sum + s.quantity, 0);
  const totalValue = stock.reduce((sum, s) => sum + (s.quantity * (s.purchase_price || 0)), 0);

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-4xl max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Package size={24} className="text-yellow-500" />
            محتويات المستودع: {warehouse?.name}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={onPrint} className="btn-outline flex items-center gap-2">
              <Printer size={18} />
              طباعة الجرد
            </button>
            <button onClick={onClose} className="text-zinc-400 hover:text-white">
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="modal-body">
          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700">
              <p className="text-zinc-400 text-sm">عدد المنتجات</p>
              <p className="text-2xl font-bold text-white">{stock.length}</p>
            </div>
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700">
              <p className="text-zinc-400 text-sm">إجمالي القطع</p>
              <p className="text-2xl font-bold text-yellow-500">{totalItems}</p>
            </div>
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700">
              <p className="text-zinc-400 text-sm">إجمالي القيمة</p>
              <p className="text-2xl font-bold text-green-500">${totalValue.toFixed(2)}</p>
            </div>
          </div>

          {/* Stock Table */}
          {stock.length === 0 ? (
            <div className="text-center py-12">
              <Package size={48} className="text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-400">لا توجد منتجات في هذا المستودع</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>المنتج</th>
                    <th>الباركود</th>
                    <th>الكمية</th>
                    <th>الحد الأدنى</th>
                    <th>سعر الشراء</th>
                    <th>سعر البيع</th>
                    <th>القيمة</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {stock.map((item, index) => (
                    <tr key={index}>
                      <td className="text-zinc-500">{index + 1}</td>
                      <td className="text-white font-medium">{item.product_name}</td>
                      <td className="text-zinc-400 font-mono text-sm">{item.product_barcode || '-'}</td>
                      <td className="text-white font-semibold">{item.quantity}</td>
                      <td className="text-zinc-400">{item.min_quantity || 0}</td>
                      <td className="text-zinc-300">${item.purchase_price?.toFixed(2) || '0.00'}</td>
                      <td className="text-green-500">${item.sale_price?.toFixed(2) || '0.00'}</td>
                      <td className="text-yellow-500 font-semibold">${(item.quantity * (item.purchase_price || 0)).toFixed(2)}</td>
                      <td>
                        {item.is_low_stock ? (
                          <span className="bg-red-500/20 text-red-500 text-xs px-2 py-1 rounded-full flex items-center gap-1 w-fit">
                            <AlertTriangle size={12} />
                            منخفض
                          </span>
                        ) : (
                          <span className="bg-green-500/20 text-green-500 text-xs px-2 py-1 rounded-full">
                            طبيعي
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, warehouse: null });
  
  // View Stock Modal States
  const [viewStockModal, setViewStockModal] = useState({ open: false, warehouse: null, stock: [] });
  const [printModal, setPrintModal] = useState({ open: false, warehouse: null, stock: [] });

  const fetchWarehouses = async () => {
    try {
      const data = await getWarehouses();
      setWarehouses(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStock = async (warehouse) => {
    try {
      const data = await getStock(warehouse.id);
      return data;
    } catch (error) {
      toast.error(error.message);
      return [];
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const handleSave = async (formData) => {
    if (selectedWarehouse) {
      await updateWarehouse(selectedWarehouse.id, formData);
      toast.success('تم تحديث المستودع بنجاح');
    } else {
      await createWarehouse(formData);
      toast.success('تم إضافة المستودع بنجاح');
    }
    fetchWarehouses();
  };

  const handleDelete = async () => {
    try {
      await deleteWarehouse(deleteModal.warehouse.id);
      toast.success('تم حذف المستودع بنجاح');
      fetchWarehouses();
    } catch (error) {
      toast.error(error.message);
    }
    setDeleteModal({ open: false, warehouse: null });
  };

  const handleTransfer = async (data) => {
    await transferStock(data);
    toast.success('تم نقل المخزون بنجاح');
    // Refresh view stock modal if open
    if (viewStockModal.open) {
      const stock = await fetchStock(viewStockModal.warehouse);
      setViewStockModal({ ...viewStockModal, stock });
    }
  };

  const openEditModal = (warehouse) => {
    setSelectedWarehouse(warehouse);
    setModalOpen(true);
  };

  const openCreateModal = () => {
    setSelectedWarehouse(null);
    setModalOpen(true);
  };

  const openViewStockModal = async (warehouse) => {
    const stock = await fetchStock(warehouse);
    setViewStockModal({ open: true, warehouse, stock });
  };

  const openPrintModal = async (warehouse) => {
    const stock = viewStockModal.stock.length > 0 && viewStockModal.warehouse?.id === warehouse.id 
      ? viewStockModal.stock 
      : await fetchStock(warehouse);
    setViewStockModal({ open: false, warehouse: null, stock: [] });
    setPrintModal({ open: true, warehouse, stock });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('ar-SA');
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="warehouses-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">المستودعات</h1>
          <p className="text-zinc-400 mt-1">إدارة المستودعات والمخزون</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setTransferModalOpen(true)}
            className="btn-outline flex items-center gap-2"
            data-testid="transfer-stock-btn"
          >
            <ArrowRightLeft size={20} />
            نقل مخزون
          </button>
          <button
            onClick={openCreateModal}
            className="btn-gold flex items-center gap-2"
            data-testid="add-warehouse-btn"
          >
            <Plus size={20} />
            إضافة مستودع
          </button>
        </div>
      </div>

      {/* Warehouses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
          </div>
        ) : warehouses.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <WarehouseIcon size={24} className="text-zinc-500" />
            </div>
            <p className="text-zinc-400">لا يوجد مستودعات</p>
            <p className="text-zinc-600 text-sm mt-1">ابدأ بإضافة مستودع جديد</p>
          </div>
        ) : (
          warehouses.map((warehouse) => (
            <div 
              key={warehouse.id} 
              className={`stat-card ${warehouse.is_damaged ? 'border-red-500/30' : ''}`}
              data-testid={`warehouse-card-${warehouse.id}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl ${warehouse.is_damaged ? 'bg-red-500/10' : 'bg-yellow-500/10'}`}>
                    {warehouse.is_damaged ? (
                      <AlertTriangle size={24} className="text-red-500" />
                    ) : (
                      <WarehouseIcon size={24} className="text-yellow-500" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{warehouse.name}</h3>
                    <p className="text-yellow-500 text-sm font-mono">{warehouse.code}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openViewStockModal(warehouse)}
                    className="p-2 text-zinc-400 hover:text-green-500 transition-colors"
                    title="عرض المحتويات"
                    data-testid={`view-warehouse-${warehouse.id}`}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => openPrintModal(warehouse)}
                    className="p-2 text-zinc-400 hover:text-blue-500 transition-colors"
                    title="طباعة الجرد"
                    data-testid={`print-warehouse-${warehouse.id}`}
                  >
                    <Printer size={16} />
                  </button>
                  <button
                    onClick={() => openEditModal(warehouse)}
                    className="p-2 text-zinc-400 hover:text-yellow-500 transition-colors"
                    data-testid={`edit-warehouse-${warehouse.id}`}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => setDeleteModal({ open: true, warehouse })}
                    className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                    data-testid={`delete-warehouse-${warehouse.id}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              {warehouse.location && (
                <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
                  <MapPin size={14} />
                  {warehouse.location}
                </div>
              )}

              {/* Date */}
              <div className="flex items-center gap-2 text-zinc-500 text-xs mb-2">
                <Calendar size={12} />
                تاريخ الإنشاء: {formatDate(warehouse.created_at)}
              </div>
              
              {warehouse.is_damaged && (
                <div className="bg-red-500/10 text-red-500 text-xs px-2 py-1 rounded inline-block">
                  مستودع المواد التالفة
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-4 pt-4 border-t border-zinc-800 flex gap-2">
                <button
                  onClick={() => openViewStockModal(warehouse)}
                  className="flex-1 btn-outline text-sm py-2 flex items-center justify-center gap-2"
                >
                  <Eye size={16} />
                  عرض المحتويات
                </button>
                <button
                  onClick={() => openPrintModal(warehouse)}
                  className="flex-1 btn-outline text-sm py-2 flex items-center justify-center gap-2"
                >
                  <Printer size={16} />
                  طباعة الجرد
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modals */}
      <WarehouseModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        warehouse={selectedWarehouse}
        onSave={handleSave}
      />

      <TransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        warehouses={warehouses}
        onTransfer={handleTransfer}
      />

      <ViewStockModal
        isOpen={viewStockModal.open}
        onClose={() => setViewStockModal({ open: false, warehouse: null, stock: [] })}
        warehouse={viewStockModal.warehouse}
        stock={viewStockModal.stock}
        onPrint={() => openPrintModal(viewStockModal.warehouse)}
      />

      <PrintInventoryModal
        isOpen={printModal.open}
        onClose={() => setPrintModal({ open: false, warehouse: null, stock: [] })}
        warehouse={printModal.warehouse}
        stock={printModal.stock}
      />

      <DeleteConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, warehouse: null })}
        onConfirm={handleDelete}
        itemName={deleteModal.warehouse?.name}
      />
    </div>
  );
}
