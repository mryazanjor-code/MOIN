import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, Camera, ScanLine } from 'lucide-react';

const BarcodeScanner = ({ isOpen, onClose, onScan }) => {
  const scannerRef = useRef(null);
  const [scannerInstance, setScannerInstance] = useState(null);
  const [manualBarcode, setManualBarcode] = useState('');

  useEffect(() => {
    if (isOpen && !scannerInstance) {
      const scanner = new Html5QrcodeScanner(
        "barcode-reader",
        { 
          fps: 10, 
          qrbox: { width: 250, height: 150 },
          aspectRatio: 1.5,
          showTorchButtonIfSupported: true,
          showZoomSliderIfSupported: true,
          defaultZoomValueIfSupported: 2
        },
        false
      );

      scanner.render(
        (decodedText) => {
          onScan(decodedText);
          scanner.clear();
          onClose();
        },
        (error) => {
          // Ignore scan errors
        }
      );

      setScannerInstance(scanner);
    }

    return () => {
      if (scannerInstance) {
        scannerInstance.clear().catch(() => {});
        setScannerInstance(null);
      }
    };
  }, [isOpen]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      onScan(manualBarcode.trim());
      setManualBarcode('');
      onClose();
    }
  };

  const handleClose = () => {
    if (scannerInstance) {
      scannerInstance.clear().catch(() => {});
      setScannerInstance(null);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ScanLine size={24} className="text-yellow-500" />
            مسح الباركود
          </h2>
          <button onClick={handleClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <div className="modal-body space-y-4">
          {/* Camera Scanner */}
          <div className="bg-zinc-800 rounded-lg overflow-hidden">
            <div id="barcode-reader" ref={scannerRef} style={{ width: '100%' }}></div>
          </div>
          
          {/* Manual Entry */}
          <div className="border-t border-zinc-700 pt-4">
            <p className="text-zinc-400 text-sm mb-2 text-center">أو أدخل الباركود يدوياً</p>
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                placeholder="أدخل رقم الباركود..."
                className="form-input flex-1"
                autoFocus
                data-testid="manual-barcode-input"
              />
              <button type="submit" className="btn-gold" data-testid="submit-barcode-btn">
                بحث
              </button>
            </form>
          </div>
          
          {/* Instructions */}
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
            <p className="text-yellow-500 text-sm flex items-center gap-2">
              <Camera size={16} />
              وجه الكاميرا نحو الباركود للمسح التلقائي
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner;
