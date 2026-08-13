// Report Service - Har tarah ke reports
const moment = require('moment');

class ReportService {
  constructor(db) {
    this.db = db;
  }

  // Dashboard data get karo
  async getDashboardData(companyId) {
    const today = moment().format('YYYY-MM-DD');
    const thisMonth = moment().format('YYYY-MM-01');
    const lastDay = moment().format('YYYY-MM-DD');

    try {
      // Today's sales
      const todaysSales = await this.db.get(`
        SELECT 
          COUNT(*) as count,
          COALESCE(SUM(net_total), 0) as amount
        FROM sales_invoices
        WHERE company_id = ? AND invoice_date = ? AND status = 'posted'
      `, [companyId, today]);

      // Today's purchases
      const todaysPurchases = await this.db.get(`
        SELECT 
          COUNT(*) as count,
          COALESCE(SUM(net_total), 0) as amount
        FROM purchase_invoices
        WHERE company_id = ? AND purchase_date = ? AND status = 'posted'
      `, [companyId, today]);

      // This month sales
      const monthSales = await this.db.get(`
        SELECT COALESCE(SUM(net_total), 0) as amount
        FROM sales_invoices
        WHERE company_id = ? AND invoice_date BETWEEN ? AND ? AND status = 'posted'
      `, [companyId, thisMonth, lastDay]);

      // Total receivables (outstanding)
      const receivables = await this.db.get(`
        SELECT COALESCE(SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END), 0) as total
        FROM (
          SELECT customer_id, 
            COALESCE(SUM(debit - credit), 0) as balance
          FROM customer_ledger
          WHERE company_id = ?
          GROUP BY customer_id
        )
      `, [companyId]);

      // Total payables
      const payables = await this.db.get(`
        SELECT COALESCE(SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END), 0) as total
        FROM (
          SELECT supplier_id,
            COALESCE(SUM(credit - debit), 0) as balance
          FROM supplier_ledger
          WHERE company_id = ?
          GROUP BY supplier_id
        )
      `, [companyId]);

      // Total stock value
      const stockValue = await this.db.get(`
        SELECT COALESCE(SUM(s.total_pcs * p.average_cost), 0) as value
        FROM stock s
        LEFT JOIN products p ON s.product_id = p.id
        WHERE s.company_id = ?
      `, [companyId]);

      // Top selling items (this month)
      const topItems = await this.db.all(`
        SELECT TOP 5
          p.id, p.name, p.code,
          COALESCE(SUM(sii.total_pcs), 0) as quantity,
          COALESCE(SUM(sii.line_total), 0) as amount
        FROM sales_invoice_items sii
        LEFT JOIN sales_invoices si ON sii.invoice_id = si.id
        LEFT JOIN products p ON sii.product_id = p.id
        WHERE si.company_id = ? AND si.invoice_date BETWEEN ? AND ?
        GROUP BY p.id, p.name, p.code
        ORDER BY amount DESC
      `, [companyId, thisMonth, lastDay]);

      // Low stock items
      const lowStock = await this.db.all(`
        SELECT TOP 10
          p.id, p.name, p.code, s.total_pcs
        FROM stock s
        LEFT JOIN products p ON s.product_id = p.id
        WHERE s.company_id = ? AND s.total_pcs <= 10
        ORDER BY s.total_pcs ASC
      `, [companyId]);

      // Cash balance
      const cashBalance = await this.db.get(`
        SELECT COALESCE(SUM(cash_in - cash_out), 0) as balance
        FROM cash_book
        WHERE company_id = ?
      `, [companyId]);

      return {
        today: {
          sales: todaysSales,
          purchases: todaysPurchases
        },
        month: {
          sales: monthSales
        },
        financial: {
          receivables: receivables?.total || 0,
          payables: payables?.total || 0,
          stockValue: stockValue?.value || 0,
          cashBalance: cashBalance?.balance || 0
        },
        topItems: topItems || [],
        alerts: {
          lowStockItems: lowStock || []
        }
      };
    } catch (error) {
      console.error('Error generating dashboard data:', error);
      throw error;
    }
  }

  // Sales report generate karo
  async generateSalesReport(filters) {
    let query = `
      SELECT 
        si.invoice_number, si.invoice_date,
        c.name as customer_name,
        p.name as product_name, p.code,
        sii.total_pcs, sii.price_per_pcs,
        sii.discount_amount, sii.tax_amount, sii.line_total,
        sii.cost_per_pcs, sii.gross_profit
      FROM sales_invoice_items sii
      LEFT JOIN sales_invoices si ON sii.invoice_id = si.id
      LEFT JOIN customers c ON si.customer_id = c.id
      LEFT JOIN products p ON sii.product_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.companyId) {
      query += ' AND si.company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND si.invoice_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }
    if (filters.customerId) {
      query += ' AND si.customer_id = ?';
      params.push(filters.customerId);
    }

    query += ' ORDER BY si.invoice_date DESC';
    return await this.db.all(query, params);
  }

  // Purchase report generate karo
  async generatePurchaseReport(filters) {
    let query = `
      SELECT 
        pi.purchase_number, pi.purchase_date,
        s.name as supplier_name,
        p.name as product_name, p.code,
        pii.total_pcs, pii.cost_per_pcs,
        pii.discount_amount, pii.tax_amount, pii.line_total
      FROM purchase_invoice_items pii
      LEFT JOIN purchase_invoices pi ON pii.invoice_id = pi.id
      LEFT JOIN suppliers s ON pi.supplier_id = s.id
      LEFT JOIN products p ON pii.product_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.companyId) {
      query += ' AND pi.company_id = ?';
      params.push(filters.companyId);
    }
    if (filters.fromDate && filters.toDate) {
      query += ' AND pi.purchase_date BETWEEN ? AND ?';
      params.push(filters.fromDate, filters.toDate);
    }
    if (filters.supplierId) {
      query += ' AND pi.supplier_id = ?';
      params.push(filters.supplierId);
    }

    query += ' ORDER BY pi.purchase_date DESC';
    return await this.db.all(query, params);
  }

  // Profit & Loss report
  async generateProfitLossReport(companyId, fromDate, toDate) {
    // Total sales amount
    const sales = await this.db.get(`
      SELECT COALESCE(SUM(net_total), 0) as amount
      FROM sales_invoices
      WHERE company_id = ? AND invoice_date BETWEEN ? AND ? AND status = 'posted'
    `, [companyId, fromDate, toDate]);

    // Total purchase cost
    const purchases = await this.db.get(`
      SELECT COALESCE(SUM(line_total), 0) as amount
      FROM purchase_invoice_items pii
      LEFT JOIN purchase_invoices pi ON pii.invoice_id = pi.id
      WHERE pi.company_id = ? AND pi.purchase_date BETWEEN ? AND ? AND pi.status = 'posted'
    `, [companyId, fromDate, toDate]);

    // Total expenses
    const expenses = await this.db.get(`
      SELECT COALESCE(SUM(amount), 0) as amount
      FROM expenses
      WHERE company_id = ? AND expense_date BETWEEN ? AND ?
    `, [companyId, fromDate, toDate]);

    const sales_amount = sales?.amount || 0;
    const purchases_amount = purchases?.amount || 0;
    const expenses_amount = expenses?.amount || 0;
    const gross_profit = sales_amount - purchases_amount;
    const net_profit = gross_profit - expenses_amount;

    return {
      period: { fromDate, toDate },
      sales: sales_amount,
      cost_of_goods_sold: purchases_amount,
      gross_profit: gross_profit,
      expenses: expenses_amount,
      net_profit: net_profit,
      profit_margin: sales_amount > 0 ? ((net_profit / sales_amount) * 100).toFixed(2) : 0
    };
  }

  // Stock report generate karo
  async generateStockReport(companyId) {
    return await this.db.all(`
      SELECT 
        p.id, p.code, p.name,
        c.name as category,
        b.name as brand,
        s.quantity_ctn, s.quantity_pcs, s.total_pcs,
        p.average_cost,
        (s.total_pcs * p.average_cost) as total_value,
        p.retail_price
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE s.company_id = ?
      ORDER BY p.name ASC
    `, [companyId]);
  }

  // Generate report (generic)
  async generateReport(reportType, filters) {
    try {
      switch (reportType) {
        case 'sales':
          return await this.generateSalesReport(filters);
        case 'purchase':
          return await this.generatePurchaseReport(filters);
        case 'profit_loss':
          return await this.generateProfitLossReport(filters.companyId, filters.fromDate, filters.toDate);
        case 'stock':
          return await this.generateStockReport(filters.companyId);
        default:
          throw new Error(`Unknown report type: ${reportType}`);
      }
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  }
}

module.exports = ReportService;
