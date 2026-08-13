// Product Service - Saman ke operations
const { v4: uuidv4 } = require('uuid');

class ProductService {
  constructor(db) {
    this.db = db;
  }

  // Naya Product add karo
  async createProduct(data) {
    const productId = uuidv4();

    try {
      await this.db.run(`
        INSERT INTO products (
          id, company_id, code, name, category_id, brand_id,
          description, barcode, pcs_per_ctn,
          opening_stock_ctn, opening_stock_pcs,
          retail_price, trade_price, sale_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        productId,
        data.companyId,
        data.code,
        data.name,
        data.categoryId || null,
        data.brandId || null,
        data.description || '',
        data.barcode || null,
        data.pcs_per_ctn || 1,
        data.opening_stock_ctn || 0,
        data.opening_stock_pcs || 0,
        data.retail_price || 0,
        data.trade_price || 0,
        data.sale_price || 0
      ]);

      // Opening stock add karo
      if (data.opening_stock_ctn > 0 || data.opening_stock_pcs > 0) {
        const totalPcs = (data.opening_stock_ctn * (data.pcs_per_ctn || 1)) + data.opening_stock_pcs;
        await this.createStockLedgerEntry({
          company_id: data.companyId,
          product_id: productId,
          transaction_type: 'OPENING_STOCK',
          reference_id: productId,
          reference_type: 'PRODUCT',
          quantity_ctn: data.opening_stock_ctn,
          quantity_pcs: data.opening_stock_pcs,
          total_pcs: totalPcs,
          cost: data.opening_cost || 0,
          remarks: 'Opening stock'
        });
      }

      return await this.getProductById(productId);
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  // Product get karo
  async getProductById(productId) {
    return await this.db.get(
      'SELECT * FROM products WHERE id = ?',
      [productId]
    );
  }

  // Sab products get karo
  async getProducts(filters = {}) {
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (filters.companyId) {
      query += ' AND company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.categoryId) {
      query += ' AND category_id = ?';
      params.push(filters.categoryId);
    }
    if (filters.brandId) {
      query += ' AND brand_id = ?';
      params.push(filters.brandId);
    }
    if (filters.search) {
      query += ' AND (name LIKE ? OR code LIKE ? OR barcode LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY name ASC';
    return await this.db.all(query, params);
  }

  // Product update karo
  async updateProduct(productId, data) {
    const updates = [];
    const params = [];

    if (data.name !== undefined) {
      updates.push('name = ?');
      params.push(data.name);
    }
    if (data.code !== undefined) {
      updates.push('code = ?');
      params.push(data.code);
    }
    if (data.retail_price !== undefined) {
      updates.push('retail_price = ?');
      params.push(data.retail_price);
    }
    if (data.trade_price !== undefined) {
      updates.push('trade_price = ?');
      params.push(data.trade_price);
    }
    if (data.sale_price !== undefined) {
      updates.push('sale_price = ?');
      params.push(data.sale_price);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(productId);

      await this.db.run(
        `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }

    return await this.getProductById(productId);
  }

  // Product delete karo
  async deleteProduct(productId) {
    // Check karo ke product stock mein to nahi ho
    const stock = await this.db.get(
      'SELECT total_pcs FROM stock WHERE product_id = ?',
      [productId]
    );

    if (stock && stock.total_pcs > 0) {
      throw new Error('Product mein stock hai, delete nahi kar sakte');
    }

    await this.db.run('DELETE FROM products WHERE id = ?', [productId]);
  }

  // Stock ledger entry
  async createStockLedgerEntry(data) {
    const entryId = uuidv4();
    await this.db.run(`
      INSERT INTO stock_ledger (
        id, company_id, product_id, batch_id, transaction_type,
        reference_id, reference_type, quantity_ctn, quantity_pcs,
        total_pcs, cost, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      entryId,
      data.company_id,
      data.product_id,
      data.batch_id || null,
      data.transaction_type,
      data.reference_id,
      data.reference_type,
      data.quantity_ctn || 0,
      data.quantity_pcs || 0,
      data.total_pcs || 0,
      data.cost || 0,
      data.remarks || ''
    ]);
  }
}

module.exports = ProductService;
