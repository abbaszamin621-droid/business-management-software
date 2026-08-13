// Customer Service - Grahak ke operations
const { v4: uuidv4 } = require('uuid');

class CustomerService {
  constructor(db) {
    this.db = db;
  }

  // Naya Customer add karo
  async createCustomer(data) {
    const customerId = uuidv4();

    try {
      await this.db.run(`
        INSERT INTO customers (
          id, company_id, name, phone, email, address,
          city, country, credit_limit, credit_days,
          opening_balance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        customerId,
        data.companyId,
        data.name,
        data.phone || '',
        data.email || '',
        data.address || '',
        data.city || '',
        data.country || '',
        data.credit_limit || 0,
        data.credit_days || 0,
        data.opening_balance || 0
      ]);

      // Opening balance add karo ledger mein
      if (data.opening_balance && data.opening_balance > 0) {
        const ledgerId = uuidv4();
        await this.db.run(`
          INSERT INTO customer_ledger (
            id, company_id, customer_id, reference_type,
            entry_date, description, debit, credit, balance
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          ledgerId,
          data.companyId,
          customerId,
          'OPENING',
          new Date().toISOString().split('T')[0],
          'Opening balance',
          data.opening_balance,
          0,
          data.opening_balance
        ]);
      }

      return await this.getCustomerById(customerId);
    } catch (error) {
      console.error('Error creating customer:', error);
      throw error;
    }
  }

  // Customer get karo
  async getCustomerById(customerId) {
    return await this.db.get(
      'SELECT * FROM customers WHERE id = ?',
      [customerId]
    );
  }

  // Sab customers get karo
  async getCustomers(filters = {}) {
    let query = 'SELECT * FROM customers WHERE 1=1';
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
    if (filters.only_credit) {
      query += ' AND credit_limit > 0';
    }

    query += ' ORDER BY name ASC';
    return await this.db.all(query, params);
  }

  // Customer ledger get karo
  async getCustomerLedger(customerId, filters = {}) {
    let query = 'SELECT * FROM customer_ledger WHERE customer_id = ?';
    const params = [customerId];

    if (filters.fromDate && filters.toDate) {
      query += ' AND entry_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY entry_date ASC';
    return await this.db.all(query, params);
  }

  // Customer outstanding get karo
  async getOutstanding(customerId) {
    const ledgerEntries = await this.getCustomerLedger(customerId);
    let outstanding = 0;

    for (const entry of ledgerEntries) {
      outstanding += (entry.debit || 0) - (entry.credit || 0);
    }

    return outstanding;
  }

  // Customer update karo
  async updateCustomer(customerId, data) {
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
    if (data.credit_limit !== undefined) {
      updates.push('credit_limit = ?');
      params.push(data.credit_limit);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(customerId);

      await this.db.run(
        `UPDATE customers SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }

    return await this.getCustomerById(customerId);
  }

  // Customer delete karo
  async deleteCustomer(customerId) {
    // Check outstanding
    const outstanding = await this.getOutstanding(customerId);
    if (outstanding !== 0) {
      throw new Error('Customer ka outstanding balance hai, delete nahi kar sakte');
    }

    await this.db.run('DELETE FROM customers WHERE id = ?', [customerId]);
  }
}

module.exports = CustomerService;
