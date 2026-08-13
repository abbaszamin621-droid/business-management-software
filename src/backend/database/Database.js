// Database Core Module
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

class Database {
  constructor(dataPath) {
    this.dataPath = dataPath;
    this.dbPath = path.join(dataPath, 'business.db');
    this.db = null;
  }

  async initialize() {
    return new Promise((resolve, reject) => {
      // Data folder banao agar exist na kare
      if (!fs.existsSync(this.dataPath)) {
        fs.mkdirSync(this.dataPath, { recursive: true });
      }

      // Database connect karo
      this.db = new sqlite3.Database(this.dbPath, async (err) => {
        if (err) reject(err);
        else {
          try {
            // Enable foreign keys
            this.db.run('PRAGMA foreign_keys = ON');
            
            // Sabhi tables banao
            await this.createTables();
            
            console.log('✓ Database ready');
            resolve();
          } catch (error) {
            reject(error);
          }
        }
      });
    });
  }

  // Database mein query execute karo
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  }

  // Data get karo
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  // Multiple rows get karo
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  }

  // Sabhi tables banao
  async createTables() {
    const tables = [
      // Companies table
      `CREATE TABLE IF NOT EXISTS companies (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        business_type TEXT,
        address TEXT,
        phone TEXT,
        email TEXT,
        website TEXT,
        tax_number TEXT,
        logo_path TEXT,
        currency TEXT DEFAULT 'PKR',
        financial_year_start INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        email TEXT,
        full_name TEXT,
        role TEXT,
        company_id TEXT,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Permissions table
      `CREATE TABLE IF NOT EXISTS permissions (
        id TEXT PRIMARY KEY,
        role TEXT NOT NULL,
        module TEXT NOT NULL,
        can_view BOOLEAN DEFAULT 0,
        can_add BOOLEAN DEFAULT 0,
        can_edit BOOLEAN DEFAULT 0,
        can_delete BOOLEAN DEFAULT 0,
        can_print BOOLEAN DEFAULT 0,
        can_export BOOLEAN DEFAULT 0,
        can_approve BOOLEAN DEFAULT 0
      )`,

      // Customers table
      `CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        address TEXT,
        city TEXT,
        country TEXT,
        credit_limit DECIMAL(12,2) DEFAULT 0,
        credit_days INTEGER DEFAULT 0,
        opening_balance DECIMAL(12,2) DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Suppliers table
      `CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        address TEXT,
        city TEXT,
        country TEXT,
        opening_balance DECIMAL(12,2) DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Categories table
      `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Brands table
      `CREATE TABLE IF NOT EXISTS brands (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Products table
      `CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category_id TEXT,
        brand_id TEXT,
        description TEXT,
        barcode TEXT UNIQUE,
        pcs_per_ctn INTEGER DEFAULT 1,
        opening_stock_ctn INTEGER DEFAULT 0,
        opening_stock_pcs INTEGER DEFAULT 0,
        last_purchase_cost DECIMAL(12,2),
        average_cost DECIMAL(12,2),
        retail_price DECIMAL(12,2),
        trade_price DECIMAL(12,2),
        sale_price DECIMAL(12,2),
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (category_id) REFERENCES categories(id),
        FOREIGN KEY (brand_id) REFERENCES brands(id)
      )`,

      // Stock table (Current Stock)
      `CREATE TABLE IF NOT EXISTS stock (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        warehouse_id TEXT,
        quantity_ctn INTEGER DEFAULT 0,
        quantity_pcs INTEGER DEFAULT 0,
        total_pcs INTEGER DEFAULT 0,
        last_update DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(company_id, product_id, warehouse_id),
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      // Batches table
      `CREATE TABLE IF NOT EXISTS batches (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        batch_number TEXT NOT NULL,
        manufacturing_date DATE,
        expiry_date DATE,
        quantity_ctn INTEGER DEFAULT 0,
        quantity_pcs INTEGER DEFAULT 0,
        total_pcs INTEGER DEFAULT 0,
        cost DECIMAL(12,2),
        warehouse_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      // Stock Ledger table
      `CREATE TABLE IF NOT EXISTS stock_ledger (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        batch_id TEXT,
        transaction_type TEXT,
        reference_id TEXT,
        reference_type TEXT,
        quantity_ctn INTEGER,
        quantity_pcs INTEGER,
        total_pcs INTEGER,
        cost DECIMAL(12,2),
        remarks TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (batch_id) REFERENCES batches(id)
      )`,

      // Sales Invoices table
      `CREATE TABLE IF NOT EXISTS sales_invoices (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        invoice_number TEXT UNIQUE NOT NULL,
        invoice_date DATE NOT NULL,
        customer_id TEXT NOT NULL,
        salesman_id TEXT,
        warehouse_id TEXT,
        invoice_type TEXT,
        status TEXT DEFAULT 'draft',
        total_qty_ctn INTEGER DEFAULT 0,
        total_qty_pcs INTEGER DEFAULT 0,
        subtotal DECIMAL(12,2) DEFAULT 0,
        discount_amount DECIMAL(12,2) DEFAULT 0,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        net_total DECIMAL(12,2) DEFAULT 0,
        paid_amount DECIMAL(12,2) DEFAULT 0,
        balance_amount DECIMAL(12,2) DEFAULT 0,
        payment_type TEXT,
        remarks TEXT,
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (customer_id) REFERENCES customers(id)
      )`,

      // Sales Invoice Items table
      `CREATE TABLE IF NOT EXISTS sales_invoice_items (
        id TEXT PRIMARY KEY,
        invoice_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        batch_id TEXT,
        quantity_ctn INTEGER DEFAULT 0,
        quantity_pcs INTEGER DEFAULT 0,
        total_pcs INTEGER DEFAULT 0,
        price_per_pcs DECIMAL(12,2),
        retail_price DECIMAL(12,2),
        trade_price DECIMAL(12,2),
        discount_percent DECIMAL(5,2) DEFAULT 0,
        discount_amount DECIMAL(12,2) DEFAULT 0,
        foc_quantity DECIMAL(12,2) DEFAULT 0,
        tax_percent DECIMAL(5,2) DEFAULT 0,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        line_total DECIMAL(12,2) DEFAULT 0,
        cost_per_pcs DECIMAL(12,2),
        gross_profit DECIMAL(12,2),
        FOREIGN KEY (invoice_id) REFERENCES sales_invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (batch_id) REFERENCES batches(id)
      )`,

      // Purchase Invoices table
      `CREATE TABLE IF NOT EXISTS purchase_invoices (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        purchase_number TEXT UNIQUE NOT NULL,
        supplier_invoice_number TEXT,
        purchase_date DATE NOT NULL,
        supplier_id TEXT NOT NULL,
        warehouse_id TEXT,
        status TEXT DEFAULT 'draft',
        total_qty_ctn INTEGER DEFAULT 0,
        total_qty_pcs INTEGER DEFAULT 0,
        subtotal DECIMAL(12,2) DEFAULT 0,
        discount_amount DECIMAL(12,2) DEFAULT 0,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        net_total DECIMAL(12,2) DEFAULT 0,
        paid_amount DECIMAL(12,2) DEFAULT 0,
        balance_amount DECIMAL(12,2) DEFAULT 0,
        payment_type TEXT,
        remarks TEXT,
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
      )`,

      // Purchase Invoice Items table
      `CREATE TABLE IF NOT EXISTS purchase_invoice_items (
        id TEXT PRIMARY KEY,
        invoice_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        batch_number TEXT,
        manufacturing_date DATE,
        expiry_date DATE,
        quantity_ctn INTEGER DEFAULT 0,
        quantity_pcs INTEGER DEFAULT 0,
        pcs_per_ctn INTEGER DEFAULT 1,
        total_pcs INTEGER DEFAULT 0,
        foc_ctn INTEGER DEFAULT 0,
        foc_pcs INTEGER DEFAULT 0,
        cost_per_pcs DECIMAL(12,2),
        discount_percent DECIMAL(5,2) DEFAULT 0,
        discount_amount DECIMAL(12,2) DEFAULT 0,
        tax_percent DECIMAL(5,2) DEFAULT 0,
        tax_amount DECIMAL(12,2) DEFAULT 0,
        line_total DECIMAL(12,2) DEFAULT 0,
        sale_price_retail DECIMAL(12,2),
        sale_price_trade DECIMAL(12,2),
        sale_price_online DECIMAL(12,2),
        FOREIGN KEY (invoice_id) REFERENCES purchase_invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id)
      )`,

      // Customer Ledger table
      `CREATE TABLE IF NOT EXISTS customer_ledger (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        customer_id TEXT NOT NULL,
        reference_type TEXT,
        reference_id TEXT,
        entry_date DATE NOT NULL,
        description TEXT,
        debit DECIMAL(12,2) DEFAULT 0,
        credit DECIMAL(12,2) DEFAULT 0,
        balance DECIMAL(12,2) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (customer_id) REFERENCES customers(id)
      )`,

      // Supplier Ledger table
      `CREATE TABLE IF NOT EXISTS supplier_ledger (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        supplier_id TEXT NOT NULL,
        reference_type TEXT,
        reference_id TEXT,
        entry_date DATE NOT NULL,
        description TEXT,
        debit DECIMAL(12,2) DEFAULT 0,
        credit DECIMAL(12,2) DEFAULT 0,
        balance DECIMAL(12,2) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id),
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
      )`,

      // Cash Book table
      `CREATE TABLE IF NOT EXISTS cash_book (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        entry_date DATE NOT NULL,
        description TEXT,
        cash_in DECIMAL(12,2) DEFAULT 0,
        cash_out DECIMAL(12,2) DEFAULT 0,
        balance DECIMAL(12,2) DEFAULT 0,
        reference_id TEXT,
        reference_type TEXT,
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Bank Book table
      `CREATE TABLE IF NOT EXISTS bank_book (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        bank_account_id TEXT NOT NULL,
        entry_date DATE NOT NULL,
        cheque_number TEXT,
        description TEXT,
        deposit DECIMAL(12,2) DEFAULT 0,
        withdrawal DECIMAL(12,2) DEFAULT 0,
        balance DECIMAL(12,2) DEFAULT 0,
        reference_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Expenses table
      `CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        expense_date DATE NOT NULL,
        category TEXT,
        description TEXT,
        amount DECIMAL(12,2),
        paid_by TEXT,
        payment_method TEXT,
        reference TEXT,
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`,

      // Audit Logs table
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        action TEXT,
        module TEXT,
        reference_id TEXT,
        old_value TEXT,
        new_value TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Settings table
      `CREATE TABLE IF NOT EXISTS settings (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        key TEXT UNIQUE NOT NULL,
        value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies(id)
      )`
    ];

    for (const table of tables) {
      await this.run(table);
    }
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

module.exports = Database;
