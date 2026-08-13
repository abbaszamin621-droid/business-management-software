// Inventory Service - Stock management aur ledger operations
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

class InventoryService {
  constructor(db) {
    this.db = db;
  }

  // Current stock get karo
  async getStock(filters = {}) {
    let query = `
      SELECT 
        s.id, s.product_id, p.name, p.code, p.barcode,
        p.category_id, c.name as category_name,
        p.brand_id, b.name as brand_name,
        s.quantity_ctn, s.quantity_pcs, s.total_pcs,
        p.pcs_per_ctn, p.retail_price, p.trade_price,
        p.average_cost, (s.total_pcs * p.average_cost) as stock_value
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.companyId) {
      query += ' AND s.company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.warehouseId) {
      query += ' AND s.warehouse_id = ?';
      params.push(filters.warehouseId);
    }
    if (filters.categoryId) {
      query += ' AND p.category_id = ?';
      params.push(filters.categoryId);
    }
    if (filters.search) {
      query += ' AND (p.name LIKE ? OR p.code LIKE ? OR p.barcode LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY p.name ASC';
    return await this.db.all(query, params);
  }

  // Stock ledger get karo
  async getStockLedger(filters = {}) {
    let query = `
      SELECT 
        sl.id, sl.transaction_type, sl.entry_date = CURRENT_DATE as today,
        p.name, p.code, b.batch_number,
        sl.quantity_ctn, sl.quantity_pcs, sl.total_pcs,
        sl.cost, sl.remarks, sl.reference_type, sl.reference_id
      FROM stock_ledger sl
      LEFT JOIN products p ON sl.product_id = p.id
      LEFT JOIN batches b ON sl.batch_id = b.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.companyId) {
      query += ' AND sl.company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.productId) {
      query += ' AND sl.product_id = ?';
      params.push(filters.productId);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND sl.created_at BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY sl.created_at DESC';
    return await this.db.all(query, params);
  }

  // Stock adjustment karo
  async adjustStock(data) {
    const adjustmentId = uuidv4();
    const totalPcs = (data.quantity_ctn * data.pcs_per_ctn) + data.quantity_pcs;

    try {
      // Stock entry banao
      const existing = await this.db.get(
        'SELECT id FROM stock WHERE company_id = ? AND product_id = ? AND warehouse_id = ?',
        [data.companyId, data.productId, data.warehouseId || null]
      );

      if (existing) {
        // Update existing stock
        await this.db.run(`
          UPDATE stock
          SET quantity_ctn = quantity_ctn + ?,
              quantity_pcs = quantity_pcs + ?,
              total_pcs = total_pcs + ?,
              last_update = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [data.quantity_ctn, data.quantity_pcs, totalPcs, existing.id]);
      } else {
        // Create new stock entry
        const stockId = uuidv4();
        await this.db.run(`
          INSERT INTO stock (
            id, company_id, product_id, warehouse_id,
            quantity_ctn, quantity_pcs, total_pcs
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          stockId,
          data.companyId,
          data.productId,
          data.warehouseId || null,
          data.quantity_ctn,
          data.quantity_pcs,
          totalPcs
        ]);
      }

      // Stock ledger mein entry
      await this.db.run(`
        INSERT INTO stock_ledger (
          id, company_id, product_id, batch_id, transaction_type,
          reference_id, reference_type, quantity_ctn, quantity_pcs,
          total_pcs, cost, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        adjustmentId,
        data.companyId,
        data.productId,
        data.batchId || null,
        data.transaction_type || 'ADJUSTMENT',
        adjustmentId,
        'ADJUSTMENT',
        data.quantity_ctn,
        data.quantity_pcs,
        totalPcs,
        data.cost || 0,
        data.remarks || 'Stock adjustment'
      ]);

      return { success: true, adjustmentId };
    } catch (error) {
      console.error('Error adjusting stock:', error);
      throw error;
    }
  }

  // Low stock items get karo
  async getLowStockItems(companyId, threshold = 10) {
    return await this.db.all(`
      SELECT p.id, p.name, p.code, s.total_pcs, ?
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      WHERE s.company_id = ? AND s.total_pcs <= ?
      ORDER BY s.total_pcs ASC
    `, [threshold, companyId, threshold]);
  }

  // Expiry alert items get karo
  async getExpiryAlertItems(companyId, daysThreshold = 30) {
    const futureDate = moment().add(daysThreshold, 'days').format('YYYY-MM-DD');
    return await this.db.all(`
      SELECT 
        b.id, b.batch_number, p.name, p.code,
        b.expiry_date, b.quantity_ctn, b.quantity_pcs, b.total_pcs,
        CAST((julianday(b.expiry_date) - julianday('now')) AS INTEGER) as days_remaining
      FROM batches b
      LEFT JOIN products p ON b.product_id = p.id
      WHERE b.company_id = ? 
        AND b.expiry_date IS NOT NULL
        AND b.expiry_date <= ?
        AND b.total_pcs > 0
      ORDER BY b.expiry_date ASC
    `, [companyId, futureDate]);
  }

  // Expired items get karo
  async getExpiredItems(companyId) {
    return await this.db.all(`
      SELECT 
        b.id, b.batch_number, p.name, p.code,
        b.expiry_date, b.quantity_ctn, b.quantity_pcs, b.total_pcs
      FROM batches b
      LEFT JOIN products p ON b.product_id = p.id
      WHERE b.company_id = ? 
        AND b.expiry_date < DATE('now')
        AND b.total_pcs > 0
      ORDER BY b.expiry_date ASC
    `, [companyId]);
  }

  // Cash Book get karo
  async getCashBook(filters = {}) {
    let query = `
      SELECT 
        id, entry_date, description,
        cash_in, cash_out, balance,
        reference_type, reference_id
      FROM cash_book
      WHERE 1=1
    `;
    const params = [];

    if (filters.companyId) {
      query += ' AND company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND entry_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY entry_date DESC';
    return await this.db.all(query, params);
  }

  // Bank Book get karo
  async getBankBook(filters = {}) {
    let query = `
      SELECT 
        id, entry_date, description, cheque_number,
        deposit, withdrawal, balance,
        reference_type, reference_id
      FROM bank_book
      WHERE 1=1
    `;
    const params = [];

    if (filters.companyId) {
      query += ' AND company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND entry_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY entry_date DESC';
    return await this.db.all(query, params);
  }

  // Daily cash closing
  async closeCash(companyId, closingDate = null) {
    const date = closingDate || moment().format('YYYY-MM-DD');
    
    const result = await this.db.get(`
      SELECT COALESCE(SUM(cash_in), 0) - COALESCE(SUM(cash_out), 0) as balance
      FROM cash_book
      WHERE company_id = ? AND entry_date = ?
    `, [companyId, date]);

    return result?.balance || 0;
  }
}

module.exports = InventoryService;
