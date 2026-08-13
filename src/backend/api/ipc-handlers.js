// IPC Handlers - Electron main process mein main thread safe operations
const { dialog } = require('electron');
const SalesService = require('../services/SalesService');
const PurchaseService = require('../services/PurchaseService');
const ProductService = require('../services/ProductService');
const CustomerService = require('../services/CustomerService');
const SupplierService = require('../services/SupplierService');
const InventoryService = require('../services/InventoryService');
const ReportService = require('../services/ReportService');
const BackupService = require('../services/BackupService');

const setupIPC = (ipcMain, db) => {
  // Initialize services
  const salesService = new SalesService(db);
  const purchaseService = new PurchaseService(db);
  const productService = new ProductService(db);
  const customerService = new CustomerService(db);
  const supplierService = new SupplierService(db);
  const inventoryService = new InventoryService(db);
  const reportService = new ReportService(db);
  const backupService = new BackupService(db);

  // ===== SALES HANDLERS =====
  ipcMain.handle('db:createSale', async (event, data) => {
    try {
      const sale = await salesService.createSale(data);
      return { success: true, data: sale };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getSales', async (event, filters) => {
    try {
      const sales = await salesService.getSales(filters);
      return { success: true, data: sales };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:updateSale', async (event, id, data) => {
    try {
      const sale = await salesService.updateSale(id, data);
      return { success: true, data: sale };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:deleteSale', async (event, id) => {
    try {
      await salesService.deleteSale(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== PURCHASE HANDLERS =====
  ipcMain.handle('db:createPurchase', async (event, data) => {
    try {
      const purchase = await purchaseService.createPurchase(data);
      return { success: true, data: purchase };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getPurchases', async (event, filters) => {
    try {
      const purchases = await purchaseService.getPurchases(filters);
      return { success: true, data: purchases };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:updatePurchase', async (event, id, data) => {
    try {
      const purchase = await purchaseService.updatePurchase(id, data);
      return { success: true, data: purchase };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:deletePurchase', async (event, id) => {
    try {
      await purchaseService.deletePurchase(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== PRODUCT HANDLERS =====
  ipcMain.handle('db:createProduct', async (event, data) => {
    try {
      const product = await productService.createProduct(data);
      return { success: true, data: product };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getProducts', async (event, filters) => {
    try {
      const products = await productService.getProducts(filters);
      return { success: true, data: products };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:updateProduct', async (event, id, data) => {
    try {
      const product = await productService.updateProduct(id, data);
      return { success: true, data: product };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:deleteProduct', async (event, id) => {
    try {
      await productService.deleteProduct(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== CUSTOMER HANDLERS =====
  ipcMain.handle('db:createCustomer', async (event, data) => {
    try {
      const customer = await customerService.createCustomer(data);
      return { success: true, data: customer };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getCustomers', async (event, filters) => {
    try {
      const customers = await customerService.getCustomers(filters);
      return { success: true, data: customers };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:updateCustomer', async (event, id, data) => {
    try {
      const customer = await customerService.updateCustomer(id, data);
      return { success: true, data: customer };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:deleteCustomer', async (event, id) => {
    try {
      await customerService.deleteCustomer(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== SUPPLIER HANDLERS =====
  ipcMain.handle('db:createSupplier', async (event, data) => {
    try {
      const supplier = await supplierService.createSupplier(data);
      return { success: true, data: supplier };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getSuppliers', async (event, filters) => {
    try {
      const suppliers = await supplierService.getSuppliers(filters);
      return { success: true, data: suppliers };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:updateSupplier', async (event, id, data) => {
    try {
      const supplier = await supplierService.updateSupplier(id, data);
      return { success: true, data: supplier };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:deleteSupplier', async (event, id) => {
    try {
      await supplierService.deleteSupplier(id);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== STOCK HANDLERS =====
  ipcMain.handle('db:getStock', async (event, filters) => {
    try {
      const stock = await inventoryService.getStock(filters);
      return { success: true, data: stock };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getStockLedger', async (event, filters) => {
    try {
      const ledger = await inventoryService.getStockLedger(filters);
      return { success: true, data: ledger };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:adjustStock', async (event, data) => {
    try {
      await inventoryService.adjustStock(data);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== LEDGER HANDLERS =====
  ipcMain.handle('db:getCustomerLedger', async (event, customerId, filters) => {
    try {
      const ledger = await customerService.getCustomerLedger(customerId, filters);
      return { success: true, data: ledger };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getSupplierLedger', async (event, supplierId, filters) => {
    try {
      const ledger = await supplierService.getSupplierLedger(supplierId, filters);
      return { success: true, data: ledger };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getCashBook', async (event, filters) => {
    try {
      const cashBook = await inventoryService.getCashBook(filters);
      return { success: true, data: cashBook };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:getBankBook', async (event, filters) => {
    try {
      const bankBook = await inventoryService.getBankBook(filters);
      return { success: true, data: bankBook };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== REPORT HANDLERS =====
  ipcMain.handle('db:generateReport', async (event, reportType, filters) => {
    try {
      const report = await reportService.generateReport(reportType, filters);
      return { success: true, data: report };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== SETTINGS HANDLERS =====
  ipcMain.handle('db:getSettings', async (event) => {
    try {
      const settings = await db.all('SELECT * FROM settings');
      return { success: true, data: settings };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:updateSettings', async (event, data) => {
    try {
      // Update settings logic
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== DASHBOARD HANDLERS =====
  ipcMain.handle('db:getDashboardData', async (event) => {
    try {
      const dashboardData = await reportService.getDashboardData();
      return { success: true, data: dashboardData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== BACKUP HANDLERS =====
  ipcMain.handle('db:createBackup', async (event, path) => {
    try {
      await backupService.createBackup(path);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('db:restoreBackup', async (event, path) => {
    try {
      await backupService.restoreBackup(path);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ===== FILE HANDLERS =====
  ipcMain.handle('file:selectFolder', async (event) => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    });
    return result.filePaths[0] || null;
  });

  ipcMain.handle('file:selectFile', async (event) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile']
    });
    return result.filePaths[0] || null;
  });

  ipcMain.handle('file:saveFile', async (event, content, filename) => {
    const result = await dialog.showSaveDialog({
      defaultPath: filename
    });
    if (!result.canceled) {
      const fs = require('fs');
      fs.writeFileSync(result.filePath, content);
      return result.filePath;
    }
    return null;
  });
};

module.exports = { setupIPC };
