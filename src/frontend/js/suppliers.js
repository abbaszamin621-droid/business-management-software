// Suppliers Module

class SuppliersModule {
  async init() {
    this.setupEventListeners();
    await this.loadSuppliersList();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.id === 'newSupplierBtn') this.showNewSupplierForm();
    });
  }

  showNewSupplierForm() {
    const fields = [
      { name: 'name', label: 'Supplier Name', type: 'text', required: true },
      { name: 'phone', label: 'Phone', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'city', label: 'City', type: 'text' },
      { name: 'remarks', label: 'Remarks', type: 'textarea' }
    ];

    const modal = Modal.create('New Supplier', Form.create(fields, (data) => this.createSupplier(data)));
  }

  async createSupplier(data) {
    try {
      const response = await API.createSupplier(data);
      if (response.success) {
        Notification.success('Supplier created successfully');
        document.querySelector('.modal').remove();
        await this.loadSuppliersList();
      } else {
        Notification.error(response.error || 'Supplier create nahi hua');
      }
    } catch (error) {
      console.error('Error creating supplier:', error);
      Notification.error('Error creating supplier');
    }
  }

  async loadSuppliersList() {
    try {
      const response = await API.getSuppliers();
      if (response.success) {
        this.renderSuppliersList(response.data);
      }
    } catch (error) {
      console.error('Error loading suppliers:', error);
    }
  }

  renderSuppliersList(suppliers) {
    const content = document.getElementById('pageContent');
    const columns = [
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'city', label: 'City' },
      { key: 'outstanding_balance', label: 'Balance', format: (v) => NumberUtils.currency(v) }
    ];

    let html = '<div class="card">';
    html += '<div class="card-header">';
    html += '<h3>Suppliers</h3>';
    html += '<button class="btn btn-primary" id="newSupplierBtn">+ New Supplier</button>';
    html += '</div>';
    html += Table.create(suppliers, columns);
    html += '</div>';

    content.innerHTML = html;
  }
}

const suppliers = new SuppliersModule();
