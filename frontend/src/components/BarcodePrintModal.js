import React, { useEffect, useRef, useState } from 'react';
import { X, Printer, Tag, Plus, Minus } from 'lucide-react';
import JsBarcode from 'jsbarcode';

const BarcodeLabel = ({ product, quantity = 1 }) => {
  const barcodeRef = useRef(null);

  useEffect(() => {
    if (barcodeRef.current && product.barcode) {
      JsBarcode(barcodeRef.current, product.barcode, {
        format: "CODE128",
        width: 1.5,
        height: 40,
        displayValue: true,
        fontSize: 10,
        margin: 5
      });
    }
  }, [product.barcode]);

  return (
    <div className="border border-zinc-700 rounded p-2 bg-white text-center" style={{ width: '200px' }}>
      <p className="text-black text-xs font-bold truncate mb-1">{product.name}</p>
      {product.barcode ? (
        <svg ref={barcodeRef}></svg>
      ) : (
        <p className="text-gray-500 text-xs py-4">لا يوجد باركود</p>
      )}
      <p className="text-black text-sm font-bold mt-1">${product.sale_price?.toFixed(2)}</p>
    </div>
  );
};

const BarcodePrintModal = ({ isOpen, onClose, products }) => {
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [labelSize, setLabelSize] = useState('medium');

  useEffect(() => {
    if (isOpen) {
      setSelectedProducts(products.filter(p => p.barcode).map(p => ({ ...p, printQty: 1 })));
    }
  }, [isOpen, products]);

  const updateQuantity = (productId, delta) => {
    setSelectedProducts(prev => 
      prev.map(p => p.id === productId 
        ? { ...p, printQty: Math.max(1, Math.min(50, p.printQty + delta)) }
        : p
      )
    );
  };

  const toggleProduct = (product) => {
    const exists = selectedProducts.find(p => p.id === product.id);
    if (exists) {
      setSelectedProducts(prev => prev.filter(p => p.id !== product.id));
    } else {
      setSelectedProducts(prev => [...prev, { ...product, printQty: 1 }]);
    }
  };

  const handlePrint = () => {
    const labelSizes = {
      small: { width: '150px', fontSize: '8px', barcodeHeight: 30 },
      medium: { width: '200px', fontSize: '10px', barcodeHeight: 40 },
      large: { width: '280px', fontSize: '12px', barcodeHeight: 50 }
    };
    const size = labelSizes[labelSize];

    const labelsHtml = selectedProducts.flatMap(product => 
      Array(product.printQty).fill(null).map((_, i) => `
        <div class="label" style="width: ${size.width}; padding: 8px; border: 1px solid #ddd; margin: 4px; display: inline-block; text-align: center; page-break-inside: avoid;">
          <p style="font-size: ${size.fontSize}; font-weight: bold; margin: 0 0 4px 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${product.name}</p>
          <svg id="barcode-${product.id}-${i}"></svg>
          <p style="font-size: 14px; font-weight: bold; margin: 4px 0 0 0;">$${product.sale_price?.toFixed(2)}</p>
        </div>
      `)
    ).join('');

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>طباعة ملصقات الباركود</title>
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
        <style>
          @media print {
            body { margin: 0; padding: 10px; }
            .label { page-break-inside: avoid; }
          }
          body { font-family: Arial, sans-serif; direction: rtl; }
        </style>
      </head>
      <body>
        ${labelsHtml}
        <script>
          ${selectedProducts.map(product => 
            Array(product.printQty).fill(null).map((_, i) => 
              `JsBarcode("#barcode-${product.id}-${i}", "${product.barcode}", { format: "CODE128", width: 1.5, height: ${size.barcodeHeight}, displayValue: true, fontSize: 10, margin: 5 });`
            ).join('\n')
          ).join('\n')}
          setTimeout(() => { window.print(); window.close(); }, 500);
        </script>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  if (!isOpen) return null;

  const productsWithBarcode = products.filter(p => p.barcode);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content max-w-3xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Tag size={24} className="text-yellow-500" />
            طباعة ملصقات الباركود
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <div className="modal-body space-y-4 overflow-y-auto max-h-[60vh]">
          {/* Label Size Selection */}
          <div className="flex items-center gap-4">
            <span className="text-zinc-400">حجم الملصق:</span>
            <div className="flex gap-2">
              {[
                { value: 'small', label: 'صغير' },
                { value: 'medium', label: 'متوسط' },
                { value: 'large', label: 'كبير' }
              ].map(size => (
                <button
                  key={size.value}
                  onClick={() => setLabelSize(size.value)}
                  className={`px-3 py-1 rounded ${labelSize === size.value ? 'bg-yellow-500 text-black' : 'bg-zinc-800 text-zinc-300'}`}
                >
                  {size.label}
                </button>
              ))}
            </div>
          </div>

          {/* Products List */}
          {productsWithBarcode.length === 0 ? (
            <div className="text-center py-8 text-zinc-400">
              <Tag size={48} className="mx-auto mb-4 opacity-50" />
              <p>لا توجد منتجات بباركود</p>
            </div>
          ) : (
            <div className="space-y-2">
              {productsWithBarcode.map(product => {
                const selected = selectedProducts.find(p => p.id === product.id);
                return (
                  <div 
                    key={product.id}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                      selected ? 'border-yellow-500/50 bg-yellow-500/5' : 'border-zinc-700 bg-zinc-800/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={!!selected}
                        onChange={() => toggleProduct(product)}
                        className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-yellow-500"
                      />
                      <div>
                        <p className="text-white font-medium">{product.name}</p>
                        <p className="text-zinc-500 text-sm font-mono">{product.barcode}</p>
                      </div>
                    </div>
                    
                    {selected && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(product.id, -1)}
                          className="p-1 bg-zinc-700 rounded hover:bg-zinc-600"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-8 text-center text-white">{selected.printQty}</span>
                        <button
                          onClick={() => updateQuantity(product.id, 1)}
                          className="p-1 bg-zinc-700 rounded hover:bg-zinc-600"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <div className="text-zinc-400 text-sm">
            المحدد: {selectedProducts.length} منتج | 
            إجمالي الملصقات: {selectedProducts.reduce((sum, p) => sum + p.printQty, 0)}
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-outline">إلغاء</button>
            <button 
              onClick={handlePrint} 
              disabled={selectedProducts.length === 0}
              className="btn-gold flex items-center gap-2"
              data-testid="print-labels-btn"
            >
              <Printer size={18} />
              طباعة الملصقات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarcodePrintModal;
