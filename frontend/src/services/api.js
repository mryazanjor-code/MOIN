import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Helper function to handle API errors
const handleError = (error) => {
  const message = error.response?.data?.detail || 'حدث خطأ في الاتصال بالخادم';
  throw new Error(message);
};

// Initialize system
export const initializeSystem = async () => {
  try {
    const response = await axios.post(`${API}/init`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Dashboard
export const getDashboardStats = async () => {
  try {
    const response = await axios.get(`${API}/reports/dashboard`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Customers
export const getCustomers = async (search = '') => {
  try {
    const response = await axios.get(`${API}/customers`, { params: { search } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createCustomer = async (data) => {
  try {
    const response = await axios.post(`${API}/customers`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateCustomer = async (id, data) => {
  try {
    const response = await axios.put(`${API}/customers/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteCustomer = async (id) => {
  try {
    const response = await axios.delete(`${API}/customers/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Suppliers
export const getSuppliers = async (search = '') => {
  try {
    const response = await axios.get(`${API}/suppliers`, { params: { search } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createSupplier = async (data) => {
  try {
    const response = await axios.post(`${API}/suppliers`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateSupplier = async (id, data) => {
  try {
    const response = await axios.put(`${API}/suppliers/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteSupplier = async (id) => {
  try {
    const response = await axios.delete(`${API}/suppliers/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Employees
export const getEmployees = async (search = '') => {
  try {
    const response = await axios.get(`${API}/employees`, { params: { search } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createEmployee = async (data) => {
  try {
    const response = await axios.post(`${API}/employees`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateEmployee = async (id, data) => {
  try {
    const response = await axios.put(`${API}/employees/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteEmployee = async (id) => {
  try {
    const response = await axios.delete(`${API}/employees/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Sales Reps
export const getSalesReps = async (search = '') => {
  try {
    const response = await axios.get(`${API}/sales-reps`, { params: { search } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createSalesRep = async (data) => {
  try {
    const response = await axios.post(`${API}/sales-reps`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateSalesRep = async (id, data) => {
  try {
    const response = await axios.put(`${API}/sales-reps/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteSalesRep = async (id) => {
  try {
    const response = await axios.delete(`${API}/sales-reps/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Products
export const getProducts = async (search = '', category = '') => {
  try {
    const response = await axios.get(`${API}/products`, { params: { search, category } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getProductByBarcode = async (barcode) => {
  try {
    const response = await axios.get(`${API}/products/barcode/${barcode}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createProduct = async (data) => {
  try {
    const response = await axios.post(`${API}/products`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateProduct = async (id, data) => {
  try {
    const response = await axios.put(`${API}/products/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteProduct = async (id) => {
  try {
    const response = await axios.delete(`${API}/products/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Warehouses
export const getWarehouses = async (includeDamaged = true) => {
  try {
    const response = await axios.get(`${API}/warehouses`, { params: { include_damaged: includeDamaged } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createWarehouse = async (data) => {
  try {
    const response = await axios.post(`${API}/warehouses`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateWarehouse = async (id, data) => {
  try {
    const response = await axios.put(`${API}/warehouses/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteWarehouse = async (id) => {
  try {
    const response = await axios.delete(`${API}/warehouses/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Stock
export const getStock = async (warehouseId = '', productId = '', lowStockOnly = false) => {
  try {
    const response = await axios.get(`${API}/stock`, { 
      params: { warehouse_id: warehouseId, product_id: productId, low_stock_only: lowStockOnly } 
    });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getStockAlerts = async () => {
  try {
    const response = await axios.get(`${API}/stock/alerts`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const transferStock = async (data) => {
  try {
    const response = await axios.post(`${API}/stock/transfer`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Sale Invoices
export const getSaleInvoices = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/sale-invoices`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getSaleInvoice = async (id) => {
  try {
    const response = await axios.get(`${API}/sale-invoices/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createSaleInvoice = async (data) => {
  try {
    const response = await axios.post(`${API}/sale-invoices`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteSaleInvoice = async (id) => {
  try {
    const response = await axios.delete(`${API}/sale-invoices/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Purchase Invoices
export const getPurchaseInvoices = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/purchase-invoices`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getPurchaseInvoice = async (id) => {
  try {
    const response = await axios.get(`${API}/purchase-invoices/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createPurchaseInvoice = async (data) => {
  try {
    const response = await axios.post(`${API}/purchase-invoices`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deletePurchaseInvoice = async (id) => {
  try {
    const response = await axios.delete(`${API}/purchase-invoices/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Expense Categories
export const getExpenseCategories = async () => {
  try {
    const response = await axios.get(`${API}/expense-categories`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createExpenseCategory = async (data) => {
  try {
    const response = await axios.post(`${API}/expense-categories`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteExpenseCategory = async (id) => {
  try {
    const response = await axios.delete(`${API}/expense-categories/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Expenses
export const getExpenses = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/expenses`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createExpense = async (data) => {
  try {
    const response = await axios.post(`${API}/expenses`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteExpense = async (id) => {
  try {
    const response = await axios.delete(`${API}/expenses/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Vouchers
export const getVouchers = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/vouchers`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createVoucher = async (data) => {
  try {
    const response = await axios.post(`${API}/vouchers`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteVoucher = async (id) => {
  try {
    const response = await axios.delete(`${API}/vouchers/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Returns
export const getReturns = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/returns`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createReturn = async (data) => {
  try {
    const response = await axios.post(`${API}/returns`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Users (Admin only)
export const getUsers = async () => {
  try {
    const response = await axios.get(`${API}/users`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const createUser = async (data) => {
  try {
    const response = await axios.post(`${API}/users`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateUser = async (id, data) => {
  try {
    const response = await axios.put(`${API}/users/${id}`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const deleteUser = async (id) => {
  try {
    const response = await axios.delete(`${API}/users/${id}`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const resetUserPassword = async (id) => {
  try {
    const response = await axios.post(`${API}/users/${id}/reset-password`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Activity Logs (Admin only)
export const getActivityLogs = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/activity-logs`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Reports
export const getSalesReport = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/reports/sales`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getPurchasesReport = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/reports/purchases`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getExpensesReport = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/reports/expenses`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getSalesRepsReport = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/reports/sales-reps`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getInventoryReport = async (warehouseId = '') => {
  try {
    const response = await axios.get(`${API}/reports/inventory`, { params: { warehouse_id: warehouseId } });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getProfitLossReport = async (params = {}) => {
  try {
    const response = await axios.get(`${API}/reports/profit-loss`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Export/Import
export const exportData = async (entity, params = {}) => {
  try {
    const response = await axios.get(`${API}/export/${entity}`, { params });
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const exportAllData = async () => {
  try {
    const response = await axios.get(`${API}/export-all`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const importAllData = async (data) => {
  try {
    const response = await axios.post(`${API}/import-all`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Backup
export const createBackup = async () => {
  try {
    const response = await axios.post(`${API}/backup`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const getBackups = async () => {
  try {
    const response = await axios.get(`${API}/backups`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

// Settings
export const getSettings = async () => {
  try {
    const response = await axios.get(`${API}/settings`);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};

export const updateSettings = async (data) => {
  try {
    const response = await axios.put(`${API}/settings`, data);
    return response.data;
  } catch (error) {
    handleError(error);
  }
};
