// API Module - Electron IPC ke through database operations

class APIClient {
  constructor() {
    this.baseURL = '/api';
    this.timeout = 30000;
  }

  // Database operations
  async createSale(data) {
    return window.electronAPI.db.createSale(data);
  }

  async getSales(filters = {}) {
    return window.electronAPI.db.getSales(filters);
  }

  async updateSale(id, data) {
    return window.electronAPI.db.updateSale(id, data);
  }

  async deleteSale(id) {
    return window.electronAPI.db.deleteSale(id);
  }

  // Purchase operations
  async createPurchase(data) {
    return window.electronAPI.db.createPurchase(data);
  }

  async getPurchases(filters = {}) {
    return window.electronAPI.db.getPurchases(filters);
  }

  async updatePurchase(id, data) {
    return window.electronAPI.db.updatePurchase(id, data);
  }

  async deletePurchase(id) {
    return window.electronAPI.db.deletePurchase(id);
  }

  // Product operations
  async createProduct(data) {
    return window.electronAPI.db.createProduct(data);
  }

  async getProducts(filters = {}) {
    return window.electronAPI.db.getProducts(filters);
  }

  async updateProduct(id, data) {
    return window.electronAPI.db.updateProduct(id, data);
  }

  async deleteProduct(id) {
    return window.electronAPI.db.deleteProduct(id);
  }

  // Customer operations
  async createCustomer(data) {
    return window.electronAPI.db.createCustomer(data);
  }

  async getCustomers(filters = {}) {
    return window.electronAPI.db.getCustomers(filters);
  }

  async updateCustomer(id, data) {
    return window.electronAPI.db.updateCustomer(id, data);
  }

  async deleteCustomer(id) {
    return window.electronAPI.db.deleteCustomer(id);
  }

  async getCustomerLedger(customerId, filters = {}) {
    return window.electronAPI.db.getCustomerLedger(customerId, filters);
  }

  // Supplier operations
  async createSupplier(data) {
    return window.electronAPI.db.createSupplier(data);
  }

  async getSuppliers(filters = {}) {
    return window.electronAPI.db.getSuppliers(filters);
  }

  async updateSupplier(id, data) {
    return window.electronAPI.db.updateSupplier(id, data);
  }

  async deleteSupplier(id) {
    return window.electronAPI.db.deleteSupplier(id);
  }

  async getSupplierLedger(supplierId, filters = {}) {
    return window.electronAPI.db.getSupplierLedger(supplierId, filters);
  }

  // Stock operations
  async getStock(filters = {}) {
    return window.electronAPI.db.getStock(filters);
  }

  async getStockLedger(filters = {}) {
    return window.electronAPI.db.getStockLedger(filters);
  }

  async adjustStock(data) {
    return window.electronAPI.db.adjustStock(data);
  }

  // Ledger operations
  async getCashBook(filters = {}) {
    return window.electronAPI.db.getCashBook(filters);
  }

  async getBankBook(filters = {}) {
    return window.electronAPI.db.getBankBook(filters);
  }

  // Report operations
  async generateReport(reportType, filters) {
    return window.electronAPI.db.generateReport(reportType, filters);
  }

  async getDashboardData() {
    return window.electronAPI.db.getDashboardData();
  }

  // Settings operations
  async getSettings() {
    return window.electronAPI.db.getSettings();
  }

  async updateSettings(data) {
    return window.electronAPI.db.updateSettings(data);
  }

  // File operations
  async selectFolder() {
    return window.electronAPI.file.selectFolder();
  }

  async selectFile() {
    return window.electronAPI.file.selectFile();
  }

  async saveFile(content, filename) {
    return window.electronAPI.file.saveFile(content, filename);
  }

  // Backup operations
  async createBackup(path) {
    return window.electronAPI.db.createBackup(path);
  }

  async restoreBackup(path) {
    return window.electronAPI.db.restoreBackup(path);
  }

  // Export operations
  async exportPDF(data, filename) {
    return window.electronAPI.exportPDF(data, filename);
  }

  async exportExcel(data, filename) {
    return window.electronAPI.exportExcel(data, filename);
  }

  async exportCSV(data, filename) {
    return window.electronAPI.exportCSV(data, filename);
  }
}

const API = new APIClient();
