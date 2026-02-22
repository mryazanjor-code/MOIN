// Professional Print Styles and Template for MOIN ERP System

export const COMPANY_LOGO = "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png";

export const getPrintStyles = () => `
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&display=swap');
  
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    font-family: 'Cairo', sans-serif;
    direction: rtl;
    background: #fff;
    color: #1a1a1a;
    font-size: 12px;
    line-height: 1.6;
  }
  
  .print-container {
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
  }
  
  /* Header Styles */
  .print-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 15px;
    border-bottom: 3px solid #eab308;
    margin-bottom: 20px;
  }
  
  .company-logo {
    height: 60px;
    object-fit: contain;
  }
  
  .company-info {
    text-align: left;
  }
  
  .company-name {
    font-size: 22px;
    font-weight: 800;
    color: #1a1a1a;
    letter-spacing: -0.5px;
  }
  
  .company-subtitle {
    font-size: 11px;
    color: #666;
    margin-top: 2px;
  }
  
  /* Document Title */
  .document-title {
    text-align: center;
    margin-bottom: 20px;
  }
  
  .document-title h1 {
    font-size: 24px;
    font-weight: 700;
    color: #1a1a1a;
    background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
    padding: 10px 20px;
    border-radius: 8px;
    display: inline-block;
  }
  
  .document-number {
    font-size: 14px;
    color: #ca8a04;
    font-weight: 600;
    margin-top: 8px;
  }
  
  /* Info Grid */
  .info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 15px;
    margin-bottom: 20px;
    background: #f8fafc;
    padding: 15px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
  }
  
  .info-item {
    display: flex;
    justify-content: space-between;
    padding: 8px 12px;
    background: #fff;
    border-radius: 6px;
    border: 1px solid #e5e7eb;
  }
  
  .info-label {
    font-weight: 600;
    color: #64748b;
    font-size: 11px;
  }
  
  .info-value {
    font-weight: 500;
    color: #1e293b;
    font-size: 12px;
  }
  
  /* Table Styles */
  .items-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 20px;
    font-size: 11px;
  }
  
  .items-table thead {
    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  }
  
  .items-table th {
    color: #fff;
    padding: 10px 8px;
    text-align: right;
    font-weight: 600;
    font-size: 11px;
  }
  
  .items-table td {
    padding: 10px 8px;
    border-bottom: 1px solid #e2e8f0;
    text-align: right;
  }
  
  .items-table tbody tr:nth-child(even) {
    background: #f8fafc;
  }
  
  .items-table tbody tr:hover {
    background: #fef3c7;
  }
  
  .items-table .number {
    text-align: center;
    font-weight: 600;
    color: #64748b;
  }
  
  .items-table .price {
    text-align: left;
    font-weight: 500;
  }
  
  .items-table .total {
    text-align: left;
    font-weight: 600;
    color: #16a34a;
  }
  
  /* Totals Section */
  .totals-section {
    margin-top: 20px;
    margin-right: auto;
    width: 300px;
    background: #f8fafc;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #e2e8f0;
  }
  
  .total-row {
    display: flex;
    justify-content: space-between;
    padding: 10px 15px;
    border-bottom: 1px solid #e2e8f0;
  }
  
  .total-row:last-child {
    border-bottom: none;
  }
  
  .total-row.subtotal {
    background: #fff;
  }
  
  .total-row.discount {
    background: #fef2f2;
  }
  
  .total-row.discount .value {
    color: #dc2626;
  }
  
  .total-row.grand-total {
    background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
    font-size: 14px;
    font-weight: 700;
  }
  
  .total-row.grand-total .value {
    color: #16a34a;
  }
  
  .total-row .label {
    color: #64748b;
    font-weight: 500;
  }
  
  .total-row .value {
    font-weight: 600;
    color: #1e293b;
  }
  
  /* Notes Section */
  .notes-section {
    margin-top: 20px;
    padding: 12px 15px;
    background: #fffbeb;
    border-radius: 8px;
    border: 1px solid #fde68a;
  }
  
  .notes-title {
    font-weight: 600;
    color: #92400e;
    font-size: 11px;
    margin-bottom: 5px;
  }
  
  .notes-content {
    color: #78350f;
    font-size: 11px;
  }
  
  /* Status Badge */
  .status-badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 600;
  }
  
  .status-paid {
    background: #dcfce7;
    color: #16a34a;
  }
  
  .status-partial {
    background: #fef3c7;
    color: #ca8a04;
  }
  
  .status-unpaid {
    background: #fee2e2;
    color: #dc2626;
  }
  
  /* Footer */
  .print-footer {
    margin-top: 30px;
    padding-top: 15px;
    border-top: 2px solid #e2e8f0;
    text-align: center;
  }
  
  .footer-text {
    font-size: 10px;
    color: #64748b;
  }
  
  .footer-copyright {
    font-size: 9px;
    color: #94a3b8;
    margin-top: 5px;
  }
  
  /* Signatures Section */
  .signatures-section {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 30px;
    margin-top: 40px;
    padding-top: 20px;
  }
  
  .signature-box {
    text-align: center;
  }
  
  .signature-line {
    border-bottom: 1px solid #1a1a1a;
    margin-bottom: 8px;
    height: 40px;
  }
  
  .signature-label {
    font-size: 11px;
    color: #64748b;
    font-weight: 500;
  }
  
  /* Watermark */
  .watermark {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-45deg);
    font-size: 100px;
    font-weight: 800;
    color: rgba(234, 179, 8, 0.05);
    pointer-events: none;
    z-index: -1;
  }
  
  /* Print adjustments */
  @media print {
    body {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    
    .print-container {
      padding: 10px;
    }
    
    .no-print {
      display: none !important;
    }
  }
  
  /* Summary Cards for Reports */
  .summary-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
    margin-bottom: 20px;
  }
  
  .summary-card {
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    padding: 15px;
    border-radius: 10px;
    border: 1px solid #e2e8f0;
    text-align: center;
  }
  
  .summary-card .card-label {
    font-size: 10px;
    color: #64748b;
    font-weight: 500;
    margin-bottom: 5px;
  }
  
  .summary-card .card-value {
    font-size: 20px;
    font-weight: 700;
    color: #1e293b;
  }
  
  .summary-card.positive .card-value {
    color: #16a34a;
  }
  
  .summary-card.negative .card-value {
    color: #dc2626;
  }
  
  .summary-card.warning .card-value {
    color: #ca8a04;
  }
`;

export const generatePrintHeader = (title, documentNumber = null) => `
  <div class="print-header">
    <img src="${COMPANY_LOGO}" alt="MOIN Logo" class="company-logo" />
    <div class="company-info">
      <div class="company-name">MOIN International Trade</div>
      <div class="company-subtitle">نظام إدارة المحاسبة والمستودعات</div>
    </div>
  </div>
  <div class="document-title">
    <h1>${title}</h1>
    ${documentNumber ? `<div class="document-number">${documentNumber}</div>` : ''}
  </div>
`;

export const generatePrintFooter = () => `
  <div class="print-footer">
    <div class="footer-text">تم إنشاء هذا المستند بواسطة نظام MOIN للتجارة الدولية</div>
    <div class="footer-copyright">© ${new Date().getFullYear()} MOIN International Trade - جميع الحقوق محفوظة</div>
  </div>
`;

export const generateSignatures = (labels = ['المستلم', 'المحاسب', 'المدير']) => `
  <div class="signatures-section">
    ${labels.map(label => `
      <div class="signature-box">
        <div class="signature-line"></div>
        <div class="signature-label">${label}</div>
      </div>
    `).join('')}
  </div>
`;

export const getStatusBadgeClass = (status) => {
  if (status === 'مدفوع') return 'status-paid';
  if (status === 'مدفوع جزئياً') return 'status-partial';
  return 'status-unpaid';
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export const formatDateTime = () => {
  return new Date().toLocaleString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const printDocument = (content) => {
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>MOIN - طباعة</title>
      <style>${getPrintStyles()}</style>
    </head>
    <body>
      <div class="watermark">MOIN</div>
      <div class="print-container">
        ${content}
      </div>
    </body>
    </html>
  `);
  printWindow.document.close();
  setTimeout(() => {
    printWindow.print();
  }, 500);
};
