// Reports Module

class ReportsModule {
  async init() {
    this.setupEventListeners();
    this.renderReportsMenu();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.dataset.report) this.loadReport(e.target.dataset.report);
    });
  }

  renderReportsMenu() {
    const content = document.getElementById('pageContent');
    let html = '<div class="card">';
    html += '<div class="card-header"><h3>Reports</h3></div>';
    html += '<div class="reports-grid">';
    html += '<button class="btn btn-primary" data-report="sales">📊 Sales Report</button>';
    html += '<button class="btn btn-primary" data-report="purchase">📦 Purchase Report</button>';
    html += '<button class="btn btn-primary" data-report="stock">📚 Stock Report</button>';
    html += '<button class="btn btn-primary" data-report="profit_loss">💰 Profit & Loss</button>';
    html += '<button class="btn btn-primary" data-report="customer">👥 Customer Report</button>';
    html += '<button class="btn btn-primary" data-report="supplier">🏢 Supplier Report</button>';
    html += '</div>';
    html += '</div>';
    content.innerHTML = html;
  }

  async loadReport(reportType) {
    try {
      const filters = {
        companyId: Storage.get('companyId'),
        fromDate: DateUtils.addDays(DateUtils.today(), -30),
        toDate: DateUtils.today()
      };

      const response = await API.generateReport(reportType, filters);
      if (response.success) {
        this.renderReport(reportType, response.data);
      } else {
        Notification.error(response.error || 'Report generate nahi hua');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      Notification.error('Error generating report');
    }
  }

  renderReport(type, data) {
    const content = document.getElementById('pageContent');
    let html = '<div class="card">';
    html += `<div class="card-header"><h3>${StringUtils.capitalize(type)} Report</h3></div>`;

    if (type === 'profit_loss') {
      html += `
        <div class="report-summary">
          <div class="report-item"><strong>Sales:</strong> ${NumberUtils.currency(data.sales)}</div>
          <div class="report-item"><strong>COGS:</strong> ${NumberUtils.currency(data.cost_of_goods_sold)}</div>
          <div class="report-item"><strong>Gross Profit:</strong> ${NumberUtils.currency(data.gross_profit)}</div>
          <div class="report-item"><strong>Expenses:</strong> ${NumberUtils.currency(data.expenses)}</div>
          <div class="report-item"><strong>Net Profit:</strong> ${NumberUtils.currency(data.net_profit)}</div>
          <div class="report-item"><strong>Margin:</strong> ${data.profit_margin}%</div>
        </div>
      `;
    } else if (Array.isArray(data)) {
      const columns = this.getReportColumns(type);
      html += Table.create(data, columns);
    }

    html += '<button class="btn btn-secondary" onclick="window.print()">🖨️ Print</button>';
    html += '</div>';
    content.innerHTML = html;
  }

  getReportColumns(type) {
    switch (type) {
      case 'sales':
        return [
          { key: 'invoice_number', label: 'Invoice' },
          { key: 'customer_name', label: 'Customer' },
          { key: 'product_name', label: 'Product' },
          { key: 'total_pcs', label: 'Qty' },
          { key: 'line_total', label: 'Amount', format: (v) => NumberUtils.currency(v) }
        ];
      case 'stock':
        return [
          { key: 'code', label: 'Code' },
          { key: 'name', label: 'Product' },
          { key: 'total_pcs', label: 'Qty' },
          { key: 'total_value', label: 'Value', format: (v) => NumberUtils.currency(v) }
        ];
      default:
        return [];
    }
  }
}

const reports = new ReportsModule();
