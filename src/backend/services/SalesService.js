// Sales Service - Farokht ke sab operations
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

class SalesService {
  constructor(db) {
    this.db = db;
  }

  // Naya Sale create karo
  async createSale(data) {
    const saleId = uuidv4();
    const invoiceDate = data.invoiceDate || moment().format('YYYY-MM-DD');
    
    try {
      // Sale Invoice entry
      const invoiceData = {
        id: saleId,
        company_id: data.companyId,
        invoice_number: await this.generateInvoiceNumber(data.companyId),
        invoice_date: invoiceDate,
        customer_id: data.customerId,
        salesman_id: data.salesmanId || null,
        warehouse_id: data.warehouseId || null,
        invoice_type: data.invoiceType || 'cash', // cash/credit
        status: data.status || 'draft',
        total_qty_ctn: 0,
        total_qty_pcs: 0,
        subtotal: 0,
        discount_amount: 0,
        tax_amount: 0,
        net_total: 0,
        paid_amount: data.paidAmount || 0,
        balance_amount: 0,
        payment_type: data.paymentType || 'cash',
        remarks: data.remarks || '',
        created_by: data.createdBy || 'system'
      };

      // Insert sale invoice
      await this.db.run(`
        INSERT INTO sales_invoices (
          id, company_id, invoice_number, invoice_date, customer_id,
          salesman_id, warehouse_id, invoice_type, status,
          total_qty_ctn, total_qty_pcs, subtotal, discount_amount,
          tax_amount, net_total, paid_amount, balance_amount,
          payment_type, remarks, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        invoiceData.id,
        invoiceData.company_id,
        invoiceData.invoice_number,
        invoiceData.invoice_date,
        invoiceData.customer_id,
        invoiceData.salesman_id,
        invoiceData.warehouse_id,
        invoiceData.invoice_type,
        invoiceData.status,
        invoiceData.total_qty_ctn,
        invoiceData.total_qty_pcs,
        invoiceData.subtotal,
        invoiceData.discount_amount,
        invoiceData.tax_amount,
        invoiceData.net_total,
        invoiceData.paid_amount,
        invoiceData.balance_amount,
        invoiceData.payment_type,
        invoiceData.remarks,
        invoiceData.created_by
      ]);

      // Items add karo
      if (data.items && data.items.length > 0) {
        let totalQtyCtn = 0;
        let totalQtyPcs = 0;
        let subtotal = 0;
        let totalTax = 0;
        let totalDiscount = 0;

        for (const item of data.items) {
          const itemId = uuidv4();
          const totalPcs = (item.quantity_ctn * item.pcs_per_ctn) + item.quantity_pcs;
          const lineSubtotal = totalPcs * item.price_per_pcs;
          const discountAmount = (lineSubtotal * item.discount_percent) / 100;
          const taxAmount = ((lineSubtotal - discountAmount) * item.tax_percent) / 100;
          const lineTotal = lineSubtotal - discountAmount + taxAmount;
          const grossProfit = lineTotal - (totalPcs * item.cost_per_pcs);

          await this.db.run(`
            INSERT INTO sales_invoice_items (
              id, invoice_id, product_id, batch_id, quantity_ctn, quantity_pcs,
              total_pcs, price_per_pcs, retail_price, trade_price, discount_percent,
              discount_amount, foc_quantity, tax_percent, tax_amount, line_total,
              cost_per_pcs, gross_profit
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            itemId, saleId, item.product_id, item.batch_id || null,
            item.quantity_ctn, item.quantity_pcs, totalPcs, item.price_per_pcs,
            item.retail_price || null, item.trade_price || null, item.discount_percent || 0,
            discountAmount, item.foc_quantity || 0, item.tax_percent || 0,
            taxAmount, lineTotal, item.cost_per_pcs, grossProfit
          ]);

          totalQtyCtn += item.quantity_ctn;
          totalQtyPcs += item.quantity_pcs;
          subtotal += lineSubtotal;
          totalTax += taxAmount;
          totalDiscount += discountAmount;

          // Stock ledger mein entry
          await this.createStockLedgerEntry({
            company_id: data.companyId,
            product_id: item.product_id,
            batch_id: item.batch_id,
            transaction_type: 'SALE_OUT',
            reference_id: saleId,
            reference_type: 'SALE',
            quantity_ctn: item.quantity_ctn,
            quantity_pcs: item.quantity_pcs,
            total_pcs: totalPcs,
            cost: item.cost_per_pcs,
            remarks: `Sale Invoice: ${invoiceData.invoice_number}`
          });
        }

        const netTotal = subtotal - totalDiscount + totalTax;
        const balanceAmount = netTotal - invoiceData.paid_amount;

        // Invoice totals update karo
        await this.db.run(`
          UPDATE sales_invoices
          SET total_qty_ctn = ?, total_qty_pcs = ?, subtotal = ?,
              discount_amount = ?, tax_amount = ?, net_total = ?,
              balance_amount = ?
          WHERE id = ?
        `, [totalQtyCtn, totalQtyPcs, subtotal, totalDiscount, totalTax, netTotal, balanceAmount, saleId]);
      }

      // Agar posted status hai to ledger entries bhi banao
      if (data.status === 'posted') {
        await this.postSale(saleId, data.companyId);
      }

      return await this.getSaleById(saleId);
    } catch (error) {
      console.error('Error creating sale:', error);
      throw error;
    }
  }

  // Sale ko Posted karo (Ledger entries with stock out)
  async postSale(saleId, companyId) {
    try {
      const sale = await this.getSaleById(saleId);
      
      // Customer ledger mein Debit entry (receivable)
      const ledgerId = uuidv4();
      await this.db.run(`
        INSERT INTO customer_ledger (
          id, company_id, customer_id, reference_type, reference_id,
          entry_date, description, debit, credit, balance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        ledgerId,
        companyId,
        sale.customer_id,
        'SALE',
        saleId,
        sale.invoice_date,
        `Sale Invoice: ${sale.invoice_number}`,
        sale.net_total,
        0,
        sale.net_total
      ]);

      // Cash/Bank book mein entry (payment receive hua to)
      if (sale.paid_amount > 0) {
        const cashLedgerId = uuidv4();
        await this.db.run(`
          INSERT INTO cash_book (
            id, company_id, entry_date, description,
            cash_in, cash_out, balance, reference_id, reference_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          cashLedgerId,
          companyId,
          sale.invoice_date,
          `Sale Payment: ${sale.invoice_number}`,
          sale.paid_amount,
          0,
          sale.paid_amount,
          saleId,
          'SALE'
        ]);
      }

      // Status update karo
      await this.db.run(
        'UPDATE sales_invoices SET status = ? WHERE id = ?',
        ['posted', saleId]
      );
    } catch (error) {
      console.error('Error posting sale:', error);
      throw error;
    }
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
      data.batch_id,
      data.transaction_type,
      data.reference_id,
      data.reference_type,
      data.quantity_ctn || 0,
      data.quantity_pcs || 0,
      data.total_pcs || 0,
      data.cost,
      data.remarks
    ]);
  }

  // Invoice number generate karo
  async generateInvoiceNumber(companyId) {
    const today = moment().format('YYYYMMDD');
    const result = await this.db.get(`
      SELECT COUNT(*) as count FROM sales_invoices
      WHERE company_id = ? AND invoice_date = ?
    `, [companyId, moment().format('YYYY-MM-DD')]);
    
    const sequence = (result?.count || 0) + 1;
    return `INV-${today}-${String(sequence).padStart(4, '0')}`;
  }

  // Sale get karo
  async getSaleById(saleId) {
    const sale = await this.db.get(
      'SELECT * FROM sales_invoices WHERE id = ?',
      [saleId]
    );

    if (sale) {
      sale.items = await this.db.all(
        'SELECT * FROM sales_invoice_items WHERE invoice_id = ?',
        [saleId]
      );
    }

    return sale;
  }

  // Sab sales get karo filters ke saath
  async getSales(filters = {}) {
    let query = 'SELECT * FROM sales_invoices WHERE 1=1';
    const params = [];

    if (filters.companyId) {
      query += ' AND company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.customerId) {
      query += ' AND customer_id = ?';
      params.push(filters.customerId);
    }
    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND invoice_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY invoice_date DESC';
    return await this.db.all(query, params);
  }

  // Sale update karo
  async updateSale(saleId, data) {
    if (data.status && data.status === 'posted') {
      await this.postSale(saleId, data.companyId);
    } else {
      await this.db.run(
        'UPDATE sales_invoices SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [saleId]
      );
    }
    return await this.getSaleById(saleId);
  }

  // Sale delete karo (Draft sale hi delete ho sakte hain)
  async deleteSale(saleId) {
    const sale = await this.getSaleById(saleId);
    if (sale.status !== 'draft') {
      throw new Error('Posted sales delete nahi ho sakte');
    }

    // Items delete karo
    await this.db.run('DELETE FROM sales_invoice_items WHERE invoice_id = ?', [saleId]);
    
    // Sale delete karo
    await this.db.run('DELETE FROM sales_invoices WHERE id = ?', [saleId]);
  }
}

module.exports = SalesService;
