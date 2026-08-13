// Inventory Module

class InventoryModule {
  async init() {
    this.setupEventListeners();
    await this.loadStock();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.id === 'adjustStockBtn') this.showAdjustStockForm();
    });
  }

  showAdjustStockForm() {
    const fields = [
      { name: 'product_id', label: 'Product', type: 'select', required: true },
      { name: 'quantity_ctn', label: 'Cartons', type: 'number', required: true, value: '0' },
      { name: 'quantity_pcs', label: 'Pieces', type: 'number', required: true, value: '0' },
      { name: 'transaction_type', label: 'Type', type: 'select', required: true },
      { name: 'remarks', label: 'Remarks', type: 'textarea' }
    ];

    const modal = Modal.create('Adjust Stock', Form.create(fields, (data) => this.adjustStock(data)));
  }

  async adjustStock(data) {
    try {
      const response = await API.adjustStock(data);
      if (response.success) {
        Notification.success('Stock adjusted successfully');
        document.querySelector('.modal').remove();
        await this.loadStock();
      } else {
        Notification.error(response.error || 'Stock adjustment failed');
      }
    } catch (error) {
      console.error('Error adjusting stock:', error);
      Notification.error('Error adjusting stock');
    }
  }

  async loadStock() {
    try {
      const response = await API.getStock();
      if (response.success) {
        this.renderStock(response.data);
      }
    } catch (error) {
      console.error('Error loading stock:', error);
    }
  }

  renderStock(stock) {
    const content = document.getElementById('pageContent');
    const columns = [
      { key: 'code', label: 'Code' },
      { key: 'name', label: 'Product' },
      { key: 'category_name', label: 'Category' },
      { key: 'total_pcs', label: 'Qty' },
      { key: 'retail_price', label: 'Price', format: (v) => NumberUtils.currency(v) },
      { key: 'stock_value', label: 'Value', format: (v) => NumberUtils.currency(v) }
    ];

    let html = '<div class="card">';
    html += '<div class="card-header">';
    html += '<h3>Current Stock</h3>';
    html += '<button class="btn btn-primary" id="adjustStockBtn">+ Adjust Stock</button>';
    html += '</div>';
    html += Table.create(stock, columns);
    html += '</div>';

    content.innerHTML = html;
  }
}

const inventory = new InventoryModule();
