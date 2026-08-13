// Purchase Service - Khareedari ke sab operations
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

class PurchaseService {
  constructor(db) {
    this.db = db;
  }

  // Naya Purchase create karo
  async createPurchase(data) {
    const purchaseId = uuidv4();
    const purchaseDate = data.purchaseDate || moment().format('YYYY-MM-DD');

    try {
      // Purchase Invoice entry
      const purchaseData = {
        id: purchaseId,
        company_id: data.companyId,
        purchase_number: await this.generatePurchaseNumber(data.companyId),
        supplier_invoice_number: data.supplierInvoiceNumber || null,
        purchase_date: purchaseDate,
        supplier_id: data.supplierId,
        warehouse_id: data.warehouseId || null,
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

      // Insert purchase invoice
      await this.db.run(`
        INSERT INTO purchase_invoices (
          id, company_id, purchase_number, supplier_invoice_number,
          purchase_date, supplier_id, warehouse_id, status,
          total_qty_ctn, total_qty_pcs, subtotal, discount_amount,
          tax_amount, net_total, paid_amount, balance_amount,
          payment_type, remarks, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        purchaseData.id,
        purchaseData.company_id,
        purchaseData.purchase_number,
        purchaseData.supplier_invoice_number,
        purchaseData.purchase_date,
        purchaseData.supplier_id,
        purchaseData.warehouse_id,
        purchaseData.status,
        purchaseData.total_qty_ctn,
        purchaseData.total_qty_pcs,
        purchaseData.subtotal,
        purchaseData.discount_amount,
        purchaseData.tax_amount,
        purchaseData.net_total,
        purchaseData.paid_amount,
        purchaseData.balance_amount,
        purchaseData.payment_type,
        purchaseData.remarks,
        purchaseData.created_by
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
          const lineSubtotal = totalPcs * item.cost_per_pcs;
          const discountAmount = (lineSubtotal * item.discount_percent) / 100;
          const taxAmount = ((lineSubtotal - discountAmount) * item.tax_percent) / 100;
          const lineTotal = lineSubtotal - discountAmount + taxAmount;

          // Batch banao ya update karo
          let batchId = item.batch_id;
          if (!batchId) {
            batchId = await this.createOrUpdateBatch({
              company_id: data.companyId,
              product_id: item.product_id,
              batch_number: item.batch_number,
              manufacturing_date: item.manufacturing_date,
              expiry_date: item.expiry_date,
              quantity_ctn: item.quantity_ctn,
              quantity_pcs: item.quantity_pcs,
              cost: item.cost_per_pcs,
              warehouse_id: data.warehouseId
            });
          }

          await this.db.run(`
            INSERT INTO purchase_invoice_items (
              id, invoice_id, product_id, batch_number, manufacturing_date,
              expiry_date, quantity_ctn, quantity_pcs, pcs_per_ctn, total_pcs,
              foc_ctn, foc_pcs, cost_per_pcs, discount_percent, discount_amount,
              tax_percent, tax_amount, line_total,
              sale_price_retail, sale_price_trade, sale_price_online
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            itemId,
            purchaseId,
            item.product_id,
            item.batch_number,
            item.manufacturing_date,
            item.expiry_date,
            item.quantity_ctn,
            item.quantity_pcs,
            item.pcs_per_ctn,
            totalPcs,
            item.foc_ctn || 0,
            item.foc_pcs || 0,
            item.cost_per_pcs,
            item.discount_percent || 0,
            discountAmount,
            item.tax_percent || 0,
            taxAmount,
            lineTotal,
            item.sale_price_retail,
            item.sale_price_trade,
            item.sale_price_online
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
            batch_id: batchId,
            transaction_type: 'PURCHASE_IN',
            reference_id: purchaseId,
            reference_type: 'PURCHASE',
            quantity_ctn: item.quantity_ctn,
            quantity_pcs: item.quantity_pcs,
            total_pcs: totalPcs,
            cost: item.cost_per_pcs,
            remarks: `Purchase Invoice: ${purchaseData.purchase_number}`
          });

          // FOC ka stock bhi add karo
          if (item.foc_ctn > 0 || item.foc_pcs > 0) {
            const focTotalPcs = (item.foc_ctn * item.pcs_per_ctn) + item.foc_pcs;
            await this.createStockLedgerEntry({
              company_id: data.companyId,
              product_id: item.product_id,
              batch_id: batchId,
              transaction_type: 'FOC',
              reference_id: purchaseId,
              reference_type: 'PURCHASE',
              quantity_ctn: item.foc_ctn,
              quantity_pcs: item.foc_pcs,
              total_pcs: focTotalPcs,
              cost: 0,
              remarks: `FOC: ${purchaseData.purchase_number}`
            });
          }
        }

        const netTotal = subtotal - totalDiscount + totalTax;
        const balanceAmount = netTotal - purchaseData.paid_amount;

        // Purchase totals update karo
        await this.db.run(`
          UPDATE purchase_invoices
          SET total_qty_ctn = ?, total_qty_pcs = ?, subtotal = ?,
              discount_amount = ?, tax_amount = ?, net_total = ?,
              balance_amount = ?
          WHERE id = ?
        `, [totalQtyCtn, totalQtyPcs, subtotal, totalDiscount, totalTax, netTotal, balanceAmount, purchaseId]);
      }

      // Agar posted status hai to ledger entries bhi banao
      if (data.status === 'posted') {
        await this.postPurchase(purchaseId, data.companyId);
      }

      return await this.getPurchaseById(purchaseId);
    } catch (error) {
      console.error('Error creating purchase:', error);
      throw error;
    }
  }

  // Batch banao ya update karo
  async createOrUpdateBatch(data) {
    const batchId = uuidv4();
    const totalPcs = (data.quantity_ctn * data.pcs_per_ctn) + data.quantity_pcs;

    await this.db.run(`
      INSERT INTO batches (
        id, company_id, product_id, batch_number, manufacturing_date,
        expiry_date, quantity_ctn, quantity_pcs, total_pcs,
        cost, warehouse_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      batchId,
      data.company_id,
      data.product_id,
      data.batch_number,
      data.manufacturing_date,
      data.expiry_date,
      data.quantity_ctn,
      data.quantity_pcs,
      totalPcs,
      data.cost,
      data.warehouse_id
    ]);

    return batchId;
  }

  // Purchase ko Posted karo
  async postPurchase(purchaseId, companyId) {
    try {
      const purchase = await this.getPurchaseById(purchaseId);

      // Supplier ledger mein Credit entry (payable)
      const ledgerId = uuidv4();
      await this.db.run(`
        INSERT INTO supplier_ledger (
          id, company_id, supplier_id, reference_type, reference_id,
          entry_date, description, debit, credit, balance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        ledgerId,
        companyId,
        purchase.supplier_id,
        'PURCHASE',
        purchaseId,
        purchase.purchase_date,
        `Purchase Invoice: ${purchase.purchase_number}`,
        0,
        purchase.net_total,
        purchase.net_total
      ]);

      // Cash/Bank book mein entry (payment kiye to)
      if (purchase.paid_amount > 0) {
        const cashLedgerId = uuidv4();
        await this.db.run(`
          INSERT INTO cash_book (
            id, company_id, entry_date, description,
            cash_in, cash_out, balance, reference_id, reference_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          cashLedgerId,
          companyId,
          purchase.purchase_date,
          `Purchase Payment: ${purchase.purchase_number}`,
          0,
          purchase.paid_amount,
          -purchase.paid_amount,
          purchaseId,
          'PURCHASE'
        ]);
      }

      // Status update karo
      await this.db.run(
        'UPDATE purchase_invoices SET status = ? WHERE id = ?',
        ['posted', purchaseId]
      );
    } catch (error) {
      console.error('Error posting purchase:', error);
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

  // Purchase number generate karo
  async generatePurchaseNumber(companyId) {
    const today = moment().format('YYYYMMDD');
    const result = await this.db.get(`
      SELECT COUNT(*) as count FROM purchase_invoices
      WHERE company_id = ? AND purchase_date = ?
    `, [companyId, moment().format('YYYY-MM-DD')]);

    const sequence = (result?.count || 0) + 1;
    return `PUR-${today}-${String(sequence).padStart(4, '0')}`;
  }

  // Purchase get karo
  async getPurchaseById(purchaseId) {
    const purchase = await this.db.get(
      'SELECT * FROM purchase_invoices WHERE id = ?',
      [purchaseId]
    );

    if (purchase) {
      purchase.items = await this.db.all(
        'SELECT * FROM purchase_invoice_items WHERE invoice_id = ?',
        [purchaseId]
      );
    }

    return purchase;
  }

  // Sab purchases get karo
  async getPurchases(filters = {}) {
    let query = 'SELECT * FROM purchase_invoices WHERE 1=1';
    const params = [];

    if (filters.companyId) {
      query += ' AND company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.supplierId) {
      query += ' AND supplier_id = ?';
      params.push(filters.supplierId);
    }
    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND purchase_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }

    query += ' ORDER BY purchase_date DESC';
    return await this.db.all(query, params);
  }

  // Purchase update karo
  async updatePurchase(purchaseId, data) {
    if (data.status && data.status === 'posted') {
      await this.postPurchase(purchaseId, data.companyId);
    }
    return await this.getPurchaseById(purchaseId);
  }

  // Purchase delete karo
  async deletePurchase(purchaseId) {
    const purchase = await this.getPurchaseById(purchaseId);
    if (purchase.status !== 'draft') {
      throw new Error('Posted purchases delete nahi ho sakte');
    }

    await this.db.run('DELETE FROM purchase_invoice_items WHERE invoice_id = ?', [purchaseId]);
    await this.db.run('DELETE FROM purchase_invoices WHERE id = ?', [purchaseId]);
  }
}

module.exports = PurchaseService;
