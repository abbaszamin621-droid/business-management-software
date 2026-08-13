// Supplier Service - Firokht-frou ke operations
const { v4: uuidv4 } = require('uuid');

class SupplierService {
  constructor(db) {
    this.db = db;
  }

  // Naya Supplier add karo
  async createSupplier(data) {
    const supplierId = uuidv4();

    try {
      await this.db.run(`
        INSERT INTO suppliers (
          id, company_id, name, phone, email, address,
          city, country, opening_balance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        supplierId,
        data.companyId,
        data.name,
        data.phone || '',
        data.email || '',
        data.address || '',
        data.city || '',
        data.country || '',
        data.opening_balance || 0
      ]);

      // Opening balance add karo ledger mein
      if (data.opening_balance && data.opening_balance > 0) {
        const ledgerId = uuidv4();
        await this.db.run(`
          INSERT INTO supplier_ledger (
            id, company_id, supplier_id, reference_type,
            entry_date, description, debit, credit, balance
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          ledgerId,
          data.companyId,
          supplierId,
          'OPENING',
          new Date().toISOString().split('T')[0],
          'Opening balance',
          0,
          data.opening_balance,
          data.opening_balance
        ]);
      }

      return await this.getSupplierById(supplierId);
    } catch (error) {
      console.error('Error creating supplier:', error);
      throw error;
    }
  }

  // Supplier get karo
  async getSupplierById(supplierId) {
    return await this.db.get(
      'SELECT * FROM suppliers WHERE id = ?',
      [supplierId]
    );
  }

  // Sab suppliers get karo
  async getSuppliers(filters = {}) {
    let query = 'SELECT * FROM suppliers WHERE 1=1';
    const params = [];

    if (filters.companyId) {
      query += ' AND company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.search) {
      query += ' AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY name ASC';
    return await this.db.all(query, params);
  }

  // Supplier ledger get karo
  async getSupplierLedger(supplierId, filters = {}) {
    let query = 'SELECT * FROM supplier_ledger WHERE supplier_id = ?';
    const params = [supplierId];

    if (filters.fromDate && filters.toDate) {
      query += ' AND entry_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY entry_date ASC';
    return await this.db.all(query, params);
  }

  // Supplier payable get karo
  async getPayable(supplierId) {
    const ledgerEntries = await this.getSupplierLedger(supplierId);
    let payable = 0;

    for (const entry of ledgerEntries) {
      payable += (entry.credit || 0) - (entry.debit || 0);
    }

    return payable;
  }

  // Supplier update karo
  async updateSupplier(supplierId, data) {
    const updates = [];
    const params = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      params.push(data.name);
    }
    if (data.phone !== undefined) {
      updates.push('phone = ?');
      params.push(data.phone);
    }
    if (data.email !== undefined) {
      updates.push('email = ?');
      params.push(data.email);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(supplierId);

      await this.db.run(
        `UPDATE suppliers SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }

    return await this.getSupplierById(supplierId);
  }

  // Supplier delete karo
  async deleteSupplier(supplierId) {
    // Check payable
    const payable = await this.getPayable(supplierId);
    if (payable !== 0) {
      throw new Error('Supplier ka payable balance hai, delete nahi kar sakte');
    }

    await this.db.run('DELETE FROM suppliers WHERE id = ?', [supplierId]);
  }
}

module.exports = SupplierService;
