// Preload script - Secure IPC bridge banate hain
const { contextBridge, ipcRenderer } = require('electron');

// Secure API expose karo
contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  db: {
    // Sales
    createSale: (data) => ipcRenderer.invoke('db:createSale', data),
    getSales: (filters) => ipcRenderer.invoke('db:getSales', filters),
    updateSale: (id, data) => ipcRenderer.invoke('db:updateSale', id, data),
    deleteSale: (id) => ipcRenderer.invoke('db:deleteSale', id),
    
    // Purchase
    createPurchase: (data) => ipcRenderer.invoke('db:createPurchase', data),
    getPurchases: (filters) => ipcRenderer.invoke('db:getPurchases', filters),
    updatePurchase: (id, data) => ipcRenderer.invoke('db:updatePurchase', id, data),
    deletePurchase: (id) => ipcRenderer.invoke('db:deletePurchase', id),
    
    // Products
    createProduct: (data) => ipcRenderer.invoke('db:createProduct', data),
    getProducts: (filters) => ipcRenderer.invoke('db:getProducts', filters),
    updateProduct: (id, data) => ipcRenderer.invoke('db:updateProduct', id, data),
    deleteProduct: (id) => ipcRenderer.invoke('db:deleteProduct', id),
    
    // Customers
    createCustomer: (data) => ipcRenderer.invoke('db:createCustomer', data),
    getCustomers: (filters) => ipcRenderer.invoke('db:getCustomers', filters),
    updateCustomer: (id, data) => ipcRenderer.invoke('db:updateCustomer', id, data),
    deleteCustomer: (id) => ipcRenderer.invoke('db:deleteCustomer', id),
    
    // Suppliers
    createSupplier: (data) => ipcRenderer.invoke('db:createSupplier', data),
    getSuppliers: (filters) => ipcRenderer.invoke('db:getSuppliers', filters),
    updateSupplier: (id, data) => ipcRenderer.invoke('db:updateSupplier', id, data),
    deleteSupplier: (id) => ipcRenderer.invoke('db:deleteSupplier', id),
    
    // Stock
    getStock: (filters) => ipcRenderer.invoke('db:getStock', filters),
    getStockLedger: (filters) => ipcRenderer.invoke('db:getStockLedger', filters),
    adjustStock: (data) => ipcRenderer.invoke('db:adjustStock', data),
    
    // Ledgers
    getCustomerLedger: (customerId, filters) => ipcRenderer.invoke('db:getCustomerLedger', customerId, filters),
    getSupplierLedger: (supplierId, filters) => ipcRenderer.invoke('db:getSupplierLedger', supplierId, filters),
    getCashBook: (filters) => ipcRenderer.invoke('db:getCashBook', filters),
    getBankBook: (filters) => ipcRenderer.invoke('db:getBankBook', filters),
    
    // Reports
    generateReport: (reportType, filters) => ipcRenderer.invoke('db:generateReport', reportType, filters),
    
    // Settings
    getSettings: () => ipcRenderer.invoke('db:getSettings'),
    updateSettings: (data) => ipcRenderer.invoke('db:updateSettings', data),
    
    // Dashboard
    getDashboardData: () => ipcRenderer.invoke('db:getDashboardData'),
    
    // Users
    getUserPermissions: () => ipcRenderer.invoke('db:getUserPermissions'),
    
    // Backup
    createBackup: (path) => ipcRenderer.invoke('db:createBackup', path),
    restoreBackup: (path) => ipcRenderer.invoke('db:restoreBackup', path)
  },
  
  // File operations
  file: {
    selectFolder: () => ipcRenderer.invoke('file:selectFolder'),
    selectFile: () => ipcRenderer.invoke('file:selectFile'),
    saveFile: (content, filename) => ipcRenderer.invoke('file:saveFile', content, filename),
    readFile: (path) => ipcRenderer.invoke('file:readFile', path)
  },
  
  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close')
  },
  
  // Navigation
  navigate: (route) => ipcRenderer.send('navigate', route),
  
  // Print
  print: (content) => ipcRenderer.invoke('print:print', content),
  
  // Export
  exportPDF: (data, filename) => ipcRenderer.invoke('export:pdf', data, filename),
  exportExcel: (data, filename) => ipcRenderer.invoke('export:excel', data, filename),
  exportCSV: (data, filename) => ipcRenderer.invoke('export:csv', data, filename)
});

// Listen for app events
ipcRenderer.on('navigate', (event, route) => {
  window.dispatchEvent(new CustomEvent('app-navigate', { detail: { route } }));
});

ipcRenderer.on('show-notification', (event, data) => {
  window.dispatchEvent(new CustomEvent('app-notification', { detail: data }));
});
