// Sales Module

class SalesModule {
  async init() {
    this.setupEventListeners();
    await this.loadSalesList();
  }

  setupEventListeners() {
    // New sale button
    document.addEventListener('click', (e) => {
      if (e.target.id === 'newSaleBtn') this.showNewSaleForm();
    });
  }

  showNewSaleForm() {
    const fields = [
      { name: 'customer_id', label: 'Customer', type: 'select', required: true },
      { name: 'sale_date', label: 'Sale Date', type: 'date', required: true, value: DateUtils.today() },
      { name: 'items', label: 'Items', type: 'text', required: true },
      { name: 'total_amount', label: 'Total Amount', type: 'number', required: true },
      { name: 'remarks', label: 'Remarks', type: 'textarea' }
    ];

    const modal = Modal.create('New Sale', Form.create(fields, (data) => this.createSale(data)));
  }

  async createSale(data) {
    try {
      const response = await API.createSale(data);
      if (response.success) {
        Notification.success('Sale created successfully');
        document.querySelector('.modal').remove();
        await this.loadSalesList();
      } else {
        Notification.error(response.error || 'Sale create nahi hua');
      }
    } catch (error) {
      console.error('Error creating sale:', error);
      Notification.error('Error creating sale');
    }
  }

  async loadSalesList() {
    try {
      const response = await API.getSales();
      if (response.success) {
        this.renderSalesList(response.data);
      }
    } catch (error) {
      console.error('Error loading sales:', error);
    }
  }

  renderSalesList(sales) {
    const content = document.getElementById('pageContent');
    const columns = [
      { key: 'invoice_number', label: 'Invoice #' },
      { key: 'invoice_date', label: 'Date' },
      { key: 'customer_name', label: 'Customer' },
      { key: 'net_total', label: 'Amount', format: (v) => NumberUtils.currency(v) },
      { key: 'status', label: 'Status' }
    ];

    let html = '<div class="card">';
    html += '<div class="card-header">';
    html += '<h3>Sales List</h3>';
    html += '<button class="btn btn-primary" id="newSaleBtn">+ New Sale</button>';
    html += '</div>';
    html += Table.create(sales, columns);
    html += '</div>';

    content.innerHTML = html;
  }
}

const sales = new SalesModule();
