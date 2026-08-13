// Purchase Module

class PurchaseModule {
  async init() {
    this.setupEventListeners();
    await this.loadPurchaseList();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.id === 'newPurchaseBtn') this.showNewPurchaseForm();
    });
  }

  showNewPurchaseForm() {
    const fields = [
      { name: 'supplier_id', label: 'Supplier', type: 'select', required: true },
      { name: 'purchase_date', label: 'Purchase Date', type: 'date', required: true, value: DateUtils.today() },
      { name: 'items', label: 'Items', type: 'text', required: true },
      { name: 'total_amount', label: 'Total Amount', type: 'number', required: true },
      { name: 'remarks', label: 'Remarks', type: 'textarea' }
    ];

    const modal = Modal.create('New Purchase', Form.create(fields, (data) => this.createPurchase(data)));
  }

  async createPurchase(data) {
    try {
      const response = await API.createPurchase(data);
      if (response.success) {
        Notification.success('Purchase created successfully');
        document.querySelector('.modal').remove();
        await this.loadPurchaseList();
      } else {
        Notification.error(response.error || 'Purchase create nahi hua');
      }
    } catch (error) {
      console.error('Error creating purchase:', error);
      Notification.error('Error creating purchase');
    }
  }

  async loadPurchaseList() {
    try {
      const response = await API.getPurchases();
      if (response.success) {
        this.renderPurchaseList(response.data);
      }
    } catch (error) {
      console.error('Error loading purchases:', error);
    }
  }

  renderPurchaseList(purchases) {
    const content = document.getElementById('pageContent');
    const columns = [
      { key: 'purchase_number', label: 'Purchase #' },
      { key: 'purchase_date', label: 'Date' },
      { key: 'supplier_name', label: 'Supplier' },
      { key: 'net_total', label: 'Amount', format: (v) => NumberUtils.currency(v) },
      { key: 'status', label: 'Status' }
    ];

    let html = '<div class="card">';
    html += '<div class="card-header">';
    html += '<h3>Purchase List</h3>';
    html += '<button class="btn btn-primary" id="newPurchaseBtn">+ New Purchase</button>';
    html += '</div>';
    html += Table.create(purchases, columns);
    html += '</div>';

    content.innerHTML = html;
  }
}

const purchase = new PurchaseModule();
