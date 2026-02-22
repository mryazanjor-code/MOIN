import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Eye,
  Trash2, 
  X,
  Loader2,
  FileText,
  Printer,
  Download,
  User,
  Truck as TruckIcon,
  Warehouse,
  Package,
  Calendar
} from 'lucide-react';
import { 
  getSaleInvoices, 
  getSaleInvoice,
  createSaleInvoice, 
  deleteSaleInvoice,
  getCustomers,
  getSalesReps,
  getWarehouses,
  getProducts,
  getStock,
  getProductByBarcode,
  getSettings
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
  const [customers, setCustomers] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  
  const [formData, setFormData] = useState({
    customer_id: '',
    customer_name: '',
    sales_rep_id: '',
    sales_rep_name: '',
    warehouse_id: '',
    warehouse_name: '',
    items: [],
    subtotal: 0,
    discount_percent: 0,
    discount_amount: 0,
    total: 0,
    payment_status: 'غير مدفوع',
    notes: '',
    invoice_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [customersData, repsData, warehousesData, productsData] = await Promise.all([
          getCustomers(),
          getSalesReps(),
          getWarehouses(false),
          getProducts()
        ]);
        setCustomers(customersData);
        setSalesReps(repsData);
        setWarehouses(warehousesData);
        setProducts(productsData);
      } catch (error) {
        console.error(error);
      }
    };
    if (isOpen) fetchData();
  }, [isOpen]);

  useEffect(() => {
    const fetchStock = async () => {
      if (formData.warehouse_id) {
        try {
          const data = await getStock(formData.warehouse_id);
          setStock(data);
        } catch (error) {
          console.error(error);
        }
      }
    };
    fetchStock();
  }, [formData.warehouse_id]);

  const calculateTotals = (items, discountPercent) => {
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const discountAmount = (subtotal * discountPercent) / 100;
    return {
      subtotal,
      discount_amount: discountAmount,
      total: subtotal - discountAmount
    };
  };

  const addItem = (product, quantity = 1) => {
    const stockItem = stock.find(s => s.product_id === product.id);
    const availableQty = stockItem?.quantity || 0;
    
    const existingIndex = formData.items.findIndex(i => i.product_id === product.id);
    
    if (existingIndex > -1) {
      const newQty = formData.items[existingIndex].quantity + quantity;
      if (newQty > availableQty) {
        toast.error(`الكمية المتوفرة: ${availableQty}`);
        return;
      }
      const newItems = [...formData.items];
      newItems[existingIndex].quantity = newQty;
      newItems[existingIndex].total = newQty * newItems[existingIndex].unit_price;
      const totals = calculateTotals(newItems, formData.discount_percent);
      setFormData({ ...formData, items: newItems, ...totals });
    } else {
      if (quantity > availableQty) {
        toast.error(`الكمية المتوفرة: ${availableQty}`);
        return;
      }
      const newItem = {
        product_id: product.id,
        product_name: product.name,
        quantity,
        unit_price: product.sale_price,
        total: quantity * product.sale_price
      };
      const newItems = [...formData.items, newItem];
      const totals = calculateTotals(newItems, formData.discount_percent);
      setFormData({ ...formData, items: newItems, ...totals });
    }
  };

  const updateItemQuantity = (index, quantity) => {
    const item = formData.items[index];
    const stockItem = stock.find(s => s.product_id === item.product_id);
    const availableQty = stockItem?.quantity || 0;
    
    if (quantity > availableQty) {
      toast.error(`الكمية المتوفرة: ${availableQty}`);
      return;
    }
    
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

  const handleBarcodeSubmit = async (e) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    
    try {
      const product = await getProductByBarcode(barcodeInput);
      addItem(product);
      setBarcodeInput('');
    } catch (error) {
      toast.error('المنتج غير موجود');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.customer_id || !formData.sales_rep_id || !formData.warehouse_id) {
      toast.error('يرجى تحديد العميل والمندوب والمستودع');
      return;
    }
    if (formData.items.length === 0) {
      toast.error('يرجى إضافة منتج واحد على الأقل');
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
      <div className="modal-content max-w-4xl max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header sticky top-0 bg-zinc-900 z-10">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText size={24} className="text-yellow-500" />
            إنشاء فاتورة بيع جديدة
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-6">
            {/* Customer, Sales Rep, Warehouse Selection */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="form-label flex items-center gap-2">
                  <User size={16} className="text-zinc-500" />
                  العميل *
                </label>
                <select
                  value={formData.customer_id}
                  onChange={(e) => {
                    const customer = customers.find(c => c.id === e.target.value);
                    setFormData({ 
                      ...formData, 
                      customer_id: e.target.value,
                      customer_name: customer?.name || ''
                    });
                  }}
                  className="form-input"
                  data-testid="invoice-customer-select"
                >
                  <option value="">اختر العميل</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="form-label flex items-center gap-2">
                  <TruckIcon size={16} className="text-zinc-500" />
                  المندوب *
                </label>
                <select
                  value={formData.sales_rep_id}
                  onChange={(e) => {
                    const rep = salesReps.find(r => r.id === e.target.value);
                    setFormData({ 
                      ...formData, 
                      sales_rep_id: e.target.value,
                      sales_rep_name: rep?.name || ''
                    });
                  }}
                  className="form-input"
                  data-testid="invoice-sales-rep-select"
                >
                  <option value="">اختر المندوب</option>
                  {salesReps.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="form-label flex items-center gap-2">
                  <Warehouse size={16} className="text-zinc-500" />
                  المستودع *
                </label>
                <select
                  value={formData.warehouse_id}
                  onChange={(e) => {
                    const warehouse = warehouses.find(w => w.id === e.target.value);
                    setFormData({ 
                      ...formData, 
                      warehouse_id: e.target.value,
                      warehouse_name: warehouse?.name || '',
                      items: []
                    });
                  }}
                  className="form-input"
                  data-testid="invoice-warehouse-select"
                >
                  <option value="">اختر المستودع</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="form-label">تاريخ الفاتورة</label>
                <input
                  type="date"
                  value={formData.invoice_date}
                  onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                  className="form-input"
                  data-testid="invoice-date-input"
                />
              </div>
            </div>

            {/* Barcode Input */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      handleBarcodeSubmit(e);
                    }
                  }}
                  placeholder="امسح الباركود أو أدخله يدوياً..."
                  className="form-input flex-1"
                  disabled={!formData.warehouse_id}
                  data-testid="barcode-input"
                />
                <button type="button" onClick={handleBarcodeSubmit} className="btn-outline" disabled={!formData.warehouse_id}>
                  إضافة
                </button>
              </div>
            </div>

            {/* Products Selection */}
            {formData.warehouse_id && (
              <div>
                <label className="form-label">اختر المنتجات</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-40 overflow-y-auto p-2 bg-zinc-800/30 rounded-lg">
                  {products.map((product) => {
                    const stockItem = stock.find(s => s.product_id === product.id);
                    const available = stockItem?.quantity || 0;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => addItem(product)}
                        disabled={available === 0}
                        className={`text-right p-2 rounded border transition-colors ${
                          available > 0 
                            ? 'border-zinc-700 hover:border-yellow-500/50 hover:bg-zinc-800/50' 
                            : 'border-zinc-800 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <p className="text-white text-sm truncate">{product.name}</p>
                        <p className="text-green-500 text-xs">${product.sale_price}</p>
                        <p className="text-zinc-500 text-xs">متوفر: {available}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Items Table */}
            {formData.items.length > 0 && (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>المنتج</th>
                      <th>الكمية</th>
                      <th>السعر</th>
                      <th>الإجمالي</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.items.map((item, index) => (
                      <tr key={index}>
                        <td className="text-white">{item.product_name}</td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItemQuantity(index, parseInt(e.target.value) || 1)}
                            className="form-input w-20 text-center"
                          />
                        </td>
                        <td className="text-zinc-300">${item.unit_price.toFixed(2)}</td>
                        <td className="text-green-500 font-semibold">${item.total.toFixed(2)}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="text-red-500 hover:text-red-400"
                          >
                            <X size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totals */}
            <div className="bg-zinc-800/50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between">
                <span className="text-zinc-400">المجموع الفرعي:</span>
                <span className="text-white">${formData.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">الخصم (%):</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={formData.discount_percent}
                    onChange={(e) => {
                      const discountPercent = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                      const totals = calculateTotals(formData.items, discountPercent);
                      setFormData({ ...formData, discount_percent: discountPercent, ...totals });
                    }}
                    className="form-input w-20 text-center"
                  />
                  <span className="text-zinc-500">%</span>
                  <span className="text-red-500 text-sm">(-${formData.discount_amount.toFixed(2)})</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-zinc-700 pt-3">
                <span className="text-white font-semibold">الإجمالي:</span>
                <span className="text-green-500 font-bold text-xl">${formData.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Status & Notes */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">حالة الدفع</label>
                <select
                  value={formData.payment_status}
                  onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
                  className="form-input"
                >
                  <option value="غير مدفوع">غير مدفوع</option>
                  <option value="مدفوع جزئياً">مدفوع جزئياً</option>
                  <option value="مدفوع">مدفوع</option>
                </select>
              </div>
              <div>
                <label className="form-label">ملاحظات</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="form-input"
                  placeholder="ملاحظات..."
                />
              </div>
            </div>
          </div>
          
          <div className="modal-footer sticky bottom-0 bg-zinc-900">
            <button type="button" onClick={onClose} className="btn-outline">
              إلغاء
            </button>
            <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">
              {loading && <Loader2 size={18} className="animate-spin" />}
              إنشاء الفاتورة
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ViewInvoiceModal = ({ isOpen, onClose, invoice }) => {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getSettings();
        setSettings(data);
      } catch (error) {
        console.error(error);
      }
    };
    if (isOpen) fetchSettings();
  }, [isOpen]);

  const handlePrint = () => {
    const discountPercent = invoice.discount_percent || 0;
    const discountAmount = invoice.discount_amount || invoice.discount || 0;
    
    const content = `
      ${generatePrintHeader('فاتورة بيع', invoice.invoice_number)}
      
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">العميل</span>
          <span class="info-value">${invoice.customer_name}</span>
        </div>
        <div class="info-item">
          <span class="info-label">التاريخ</span>
          <span class="info-value">${formatDate(invoice.created_at)}</span>
        </div>
        <div class="info-item">
          <span class="info-label">المندوب</span>
          <span class="info-value">${invoice.sales_rep_name}</span>
        </div>
        <div class="info-item">
          <span class="info-label">المستودع</span>
          <span class="info-value">${invoice.warehouse_name}</span>
        </div>
        <div class="info-item">
          <span class="info-label">حالة الدفع</span>
          <span class="info-value"><span class="status-badge ${getStatusBadgeClass(invoice.payment_status)}">${invoice.payment_status}</span></span>
        </div>
        <div class="info-item">
          <span class="info-label">وقت الطباعة</span>
          <span class="info-value">${formatDateTime()}</span>
        </div>
      </div>
      
      <table class="items-table">
        <thead>
          <tr>
            <th class="number">#</th>
            <th>المنتج</th>
            <th class="number">الكمية</th>
            <th class="price">السعر</th>
            <th class="total">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${invoice.items?.map((item, index) => `
            <tr>
              <td class="number">${index + 1}</td>
              <td>${item.product_name}</td>
              <td class="number">${item.quantity}</td>
              <td class="price">$${item.unit_price?.toFixed(2)}</td>
              <td class="total">$${item.total?.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div class="totals-section">
        <div class="total-row subtotal">
          <span class="label">المجموع الفرعي</span>
          <span class="value">$${invoice.subtotal?.toFixed(2)}</span>
        </div>
        ${discountAmount > 0 ? `
          <div class="total-row discount">
            <span class="label">الخصم (${discountPercent}%)</span>
            <span class="value">-$${discountAmount?.toFixed(2)}</span>
          </div>
        ` : ''}
        <div class="total-row grand-total">
          <span class="label">الإجمالي</span>
          <span class="value">$${invoice.total?.toFixed(2)}</span>
        </div>
      </div>
      
      ${invoice.notes ? `
        <div class="notes-section">
          <div class="notes-title">ملاحظات</div>
          <div class="notes-content">${invoice.notes}</div>
        </div>
      ` : ''}
      
      ${generateSignatures(['المستلم', 'المحاسب', 'المدير'])}
      ${generatePrintFooter()}
    `;
    
    printDocument(content);
  };

  if (!isOpen || !invoice) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <h2 className="text-xl font-bold text-white">تفاصيل الفاتورة</h2>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint} className="btn-outline flex items-center gap-2">
              <Printer size={18} />
              طباعة
            </button>
            <button onClick={onClose} className="text-zinc-400 hover:text-white">
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="modal-body print-content" id="invoice-print">
          {/* Print Header */}
          <div className="text-center mb-6 print-header">
            <img src={COMPANY_LOGO} alt="MOIN" className="w-20 h-20 mx-auto mb-2 print-logo" />
            <h1 className="text-xl font-bold text-white print:text-black">MOIN INTERNATIONAL TRADE</h1>
            <p className="text-zinc-400 text-sm print:text-gray-600">فاتورة بيع</p>
          </div>

          {/* Invoice Info */}
          <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
            <div className="space-y-1">
              <p className="text-zinc-400 print:text-gray-600">رقم الفاتورة:</p>
              <p className="text-yellow-500 font-mono print:text-black">{invoice.invoice_number}</p>
            </div>
            <div className="space-y-1 text-left">
              <p className="text-zinc-400 print:text-gray-600">التاريخ:</p>
              <p className="text-white print:text-black">{new Date(invoice.created_at).toLocaleDateString('ar-SA')}</p>
            </div>
            <div className="space-y-1">
              <p className="text-zinc-400 print:text-gray-600">العميل:</p>
              <p className="text-white print:text-black">{invoice.customer_name}</p>
            </div>
            <div className="space-y-1 text-left">
              <p className="text-zinc-400 print:text-gray-600">المندوب:</p>
              <p className="text-white print:text-black">{invoice.sales_rep_name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-zinc-400 print:text-gray-600">المستودع:</p>
              <p className="text-white print:text-black">{invoice.warehouse_name}</p>
            </div>
            <div className="space-y-1 text-left">
              <p className="text-zinc-400 print:text-gray-600">حالة الدفع:</p>
              <p className={`font-semibold ${invoice.payment_status === 'مدفوع' ? 'text-green-500' : 'text-red-500'} print:text-black`}>
                {invoice.payment_status}
              </p>
            </div>
          </div>

          {/* Items */}
          <div className="overflow-x-auto mb-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-700 print:border-gray-300">
                  <th className="text-right py-2 text-zinc-400 print:text-gray-600">المنتج</th>
                  <th className="text-center py-2 text-zinc-400 print:text-gray-600">الكمية</th>
                  <th className="text-center py-2 text-zinc-400 print:text-gray-600">السعر</th>
                  <th className="text-left py-2 text-zinc-400 print:text-gray-600">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items?.map((item, index) => (
                  <tr key={index} className="border-b border-zinc-800 print:border-gray-200">
                    <td className="py-2 text-white print:text-black">{item.product_name}</td>
                    <td className="py-2 text-center text-zinc-300 print:text-black">{item.quantity}</td>
                    <td className="py-2 text-center text-zinc-300 print:text-black">${item.unit_price?.toFixed(2)}</td>
                    <td className="py-2 text-left text-green-500 print:text-black">${item.total?.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border-t border-zinc-700 print:border-gray-300 pt-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-zinc-400 print:text-gray-600">المجموع الفرعي:</span>
              <span className="text-white print:text-black">${invoice.subtotal?.toFixed(2)}</span>
            </div>
            {(invoice.discount_percent > 0 || invoice.discount > 0) && (
              <div className="flex justify-between">
                <span className="text-zinc-400 print:text-gray-600">الخصم ({invoice.discount_percent || 0}%):</span>
                <span className="text-red-500 print:text-black">-${(invoice.discount_amount || invoice.discount || 0)?.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t border-zinc-700 print:border-gray-300 pt-2">
              <span className="text-white print:text-black">الإجمالي:</span>
              <span className="text-green-500 print:text-black">${invoice.total?.toFixed(2)}</span>
            </div>
          </div>

          {invoice.notes && (
            <div className="mt-4 p-3 bg-zinc-800/50 rounded print:bg-gray-100">
              <p className="text-zinc-400 text-sm print:text-gray-600">ملاحظات: {invoice.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, invoiceNumber }) => {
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
            هل أنت متأكد من حذف الفاتورة <span className="text-yellow-500 font-mono">{invoiceNumber}</span>؟
          </p>
          <p className="text-zinc-500 text-sm mt-2">سيتم إرجاع الكميات للمستودع.</p>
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

export default function SaleInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, invoice: null });
  const [dateFilter, setDateFilter] = useState({ from: '', to: '' });

  const fetchInvoices = async () => {
    try {
      const data = await getSaleInvoices({ search, from_date: dateFilter.from, to_date: dateFilter.to });
      setInvoices(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [search, dateFilter]);

  const handleCreate = async (formData) => {
    await createSaleInvoice(formData);
    toast.success('تم إنشاء الفاتورة بنجاح');
    fetchInvoices();
  };

  const handleDelete = async () => {
    try {
      await deleteSaleInvoice(deleteModal.invoice.id);
      toast.success('تم حذف الفاتورة بنجاح');
      fetchInvoices();
    } catch (error) {
      toast.error(error.message);
    }
    setDeleteModal({ open: false, invoice: null });
  };

  const viewInvoice = async (invoice) => {
    try {
      const fullInvoice = await getSaleInvoice(invoice.id);
      setSelectedInvoice(fullInvoice);
      setViewModalOpen(true);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handlePrintList = () => {
    const totalSales = invoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
    const printContent = `
      <html dir="rtl">
      <head>
        <title>تقرير فواتير البيع - MOIN</title>
        <style>
          body { font-family: 'Cairo', Arial, sans-serif; padding: 20px; direction: rtl; }
          h1, h2 { text-align: center; color: #333; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { width: 80px; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
          th { background: #f5f5f5; font-weight: bold; }
          .green { color: green; }
          .red { color: red; }
          .total { margin-top: 20px; font-weight: bold; font-size: 18px; }
          .print-date { text-align: left; color: #666; font-size: 12px; margin-top: 20px; }
          .filter-info { margin-bottom: 20px; padding: 10px; background: #f9f9f9; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${COMPANY_LOGO}" class="logo" />
          <h1>MOIN INTERNATIONAL TRADE</h1>
          <h2>تقرير فواتير البيع</h2>
        </div>
        ${dateFilter.from || dateFilter.to ? `<div class="filter-info">الفترة: ${dateFilter.from || 'البداية'} - ${dateFilter.to || 'النهاية'}</div>` : ''}
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>رقم الفاتورة</th>
              <th>العميل</th>
              <th>المندوب</th>
              <th>المستودع</th>
              <th>الإجمالي</th>
              <th>حالة الدفع</th>
              <th>التاريخ</th>
            </tr>
          </thead>
          <tbody>
            ${invoices.map((inv, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${inv.invoice_number}</td>
                <td>${inv.customer_name}</td>
                <td>${inv.sales_rep_name}</td>
                <td>${inv.warehouse_name}</td>
                <td class="green">$${inv.total?.toFixed(2)}</td>
                <td class="${inv.payment_status === 'مدفوع' ? 'green' : 'red'}">${inv.payment_status}</td>
                <td>${new Date(inv.created_at).toLocaleDateString('ar-SA')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="total">
          إجمالي الفواتير: ${invoices.length} | 
          إجمالي المبيعات: $${totalSales.toFixed(2)}
        </div>
        <div class="print-date">تاريخ الطباعة: ${new Date().toLocaleDateString('ar-SA')} - ${new Date().toLocaleTimeString('ar-SA')}</div>
      </body>
      </html>
    `;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="sale-invoices-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <FileText size={32} className="text-yellow-500" />
            فواتير البيع
          </h1>
          <p className="text-zinc-400 mt-1">إدارة فواتير بيع المنتجات</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCreateModalOpen(true)}
            className="btn-gold flex items-center gap-2 w-fit"
            data-testid="create-sale-invoice-btn"
          >
            <Plus size={20} />
            إنشاء فاتورة بيع
          </button>
          <button
            onClick={handlePrintList}
            className="btn-outline flex items-center gap-2 w-fit"
            data-testid="print-sale-invoices-btn"
          >
            <Printer size={18} />
            طباعة
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative max-w-md flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالرقم أو العميل أو المندوب..."
            className="search-input pr-10"
            data-testid="invoice-search-input"
          />
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <Calendar size={18} />
          من:
        </div>
        <input 
          type="date" 
          value={dateFilter.from} 
          onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })} 
          className="form-input w-40" 
        />
        <div className="text-zinc-400">إلى:</div>
        <input 
          type="date" 
          value={dateFilter.to} 
          onChange={(e) => setDateFilter({ ...dateFilter, to: e.target.value })} 
          className="form-input w-40" 
        />
      </div>

      {/* Table */}
      <div className="stat-card overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
          </div>
        ) : invoices.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText size={24} className="text-zinc-500" />
            </div>
            <p className="text-zinc-400">لا توجد فواتير بيع</p>
            <p className="text-zinc-600 text-sm mt-1">ابدأ بإنشاء فاتورة جديدة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>رقم الفاتورة</th>
                  <th>العميل</th>
                  <th>المندوب</th>
                  <th>المستودع</th>
                  <th>الإجمالي</th>
                  <th>التاريخ</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} data-testid={`invoice-row-${invoice.id}`}>
                    <td className="font-mono text-yellow-500">{invoice.invoice_number}</td>
                    <td className="text-white">{invoice.customer_name}</td>
                    <td className="text-zinc-300">{invoice.sales_rep_name}</td>
                    <td className="text-zinc-300">{invoice.warehouse_name}</td>
                    <td className="text-green-500 font-semibold">${invoice.total?.toFixed(2)}</td>
                    <td className="text-zinc-400">{new Date(invoice.created_at).toLocaleDateString('ar-SA')}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => viewInvoice(invoice)}
                          className="p-2 text-zinc-400 hover:text-yellow-500 transition-colors"
                          data-testid={`view-invoice-${invoice.id}`}
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          onClick={() => setDeleteModal({ open: true, invoice })}
                          className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                          data-testid={`delete-invoice-${invoice.id}`}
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

      {/* Total Stats */}
      <div className="flex gap-4 text-sm">
        <div className="text-zinc-500">
          إجمالي الفواتير: <span className="text-yellow-500 font-semibold">{invoices.length}</span>
        </div>
        <div className="text-zinc-500">
          إجمالي المبيعات: <span className="text-green-500 font-semibold">
            ${invoices.reduce((sum, inv) => sum + (inv.total || 0), 0).toFixed(2)}
          </span>
        </div>
      </div>

      {/* Modals */}
      <InvoiceModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSave={handleCreate}
      />

      <ViewInvoiceModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        invoice={selectedInvoice}
      />

      <DeleteConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, invoice: null })}
        onConfirm={handleDelete}
        invoiceNumber={deleteModal.invoice?.invoice_number}
      />
    </div>
  );
}
