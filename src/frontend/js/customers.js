// Customers Module

class CustomersModule {
  async init() {
    this.setupEventListeners();
    await this.loadCustomersList();
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.id === 'newCustomerBtn') this.showNewCustomerForm();
    });
  }

  showNewCustomerForm() {
    const fields = [
      { name: 'name', label: 'Customer Name', type: 'text', required: true },
      { name: 'phone', label: 'Phone', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'city', label: 'City', type: 'text' },
      { name: 'remarks', label: 'Remarks', type: 'textarea' }
    ];

    const modal = Modal.create('New Customer', Form.create(fields, (data) => this.createCustomer(data)));
  }

  async createCustomer(data) {
    try {
      const response = await API.createCustomer(data);
      if (response.success) {
        Notification.success('Customer created successfully');
        document.querySelector('.modal').remove();
        await this.loadCustomersList();
      } else {
        Notification.error(response.error || 'Customer create nahi hua');
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      Notification.error('Error creating customer');
    }
  }

  async loadCustomersList() {
    try {
      const response = await API.getCustomers();
      if (response.success) {
        this.renderCustomersList(response.data);
      }
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  }

  renderCustomersList(customers) {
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
    html += '<h3>Customers</h3>';
    html += '<button class="btn btn-primary" id="newCustomerBtn">+ New Customer</button>';
    html += '</div>';
    html += Table.create(customers, columns);
    html += '</div>';

    content.innerHTML = html;
  }
}

const customers = new CustomersModule();
