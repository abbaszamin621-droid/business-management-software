// Dashboard Module

class DashboardModule {
  async init() {
    await this.loadDashboardData();
    this.setupEventListeners();
  }

  async loadDashboardData() {
    try {
      const response = await API.getDashboardData();
      if (response.success) {
        this.renderDashboard(response.data);
      } else {
        Notification.error(response.error || 'Dashboard load nahi hua');
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
      Notification.error('Dashboard mein error aaya');
    }
  }

  renderDashboard(data) {
    const content = document.getElementById('pageContent');
    let html = '<div class="dashboard-container">';

    // KPI Cards
    html += '<div class="kpi-grid">';
    html += this.createKPICard('Today Sales', data.today?.sales?.amount || 0, 'success', data.today?.sales?.count || 0 + ' invoices');
    html += this.createKPICard('Month Sales', data.month?.sales?.amount || 0, 'primary');
    html += this.createKPICard('Receivables', data.financial?.receivables || 0, 'warning');
    html += this.createKPICard('Payables', data.financial?.payables || 0, 'danger');
    html += this.createKPICard('Stock Value', data.financial?.stockValue || 0, 'info');
    html += this.createKPICard('Cash Balance', data.financial?.cashBalance || 0, 'success');
    html += '</div>';

    // Quick Actions
    html += '<div class="quick-actions">';
    html += '<h3>Quick Actions</h3>';
    html += '<div class="quick-actions-grid">';
    html += this.createQuickAction('🧾', 'New Sale', 'loadModule("new-sale")');
    html += this.createQuickAction('📦', 'New Purchase', 'loadModule("new-purchase")');
    html += this.createQuickAction('👥', 'New Customer', 'loadModule("new-customer")');
    html += this.createQuickAction('🏢', 'New Supplier', 'loadModule("new-supplier")');
    html += this.createQuickAction('📊', 'Reports', 'loadModule("reports")');
    html += this.createQuickAction('⚙️', 'Settings', 'loadModule("settings")');
    html += '</div>';
    html += '</div>';

    // Alerts
    if (data.alerts?.lowStockItems?.length > 0) {
      html += '<div class="alerts-section">';
      html += '<div class="alert-box critical">';
      html += '<div class="alert-title">🚨 Low Stock Items</div>';
      html += '<ul class="alert-items">';
      data.alerts.lowStockItems.forEach(item => {
        html += `<li><span>${item.name}</span><span>${item.total_pcs} units</span></li>`;
      });
      html += '</ul>';
      html += '</div>';
      html += '</div>';
    }

    // Top Items
    if (data.topItems?.length > 0) {
      html += '<div class="top-lists-grid">';
      html += '<div class="top-list">';
      html += '<div class="top-list-header">Top Selling Items</div>';
      data.topItems.forEach(item => {
        html += `
          <div class="top-list-item">
            <span class="top-list-name">${item.name}</span>
            <span class="top-list-value">${NumberUtils.currency(item.amount)}</span>
          </div>
        `;
      });
      html += '</div>';
      html += '</div>';
    }

    html += '</div>';
    content.innerHTML = html;
  }

  createKPICard(label, value, type = 'primary', subtitle = '') {
    return `
      <div class="kpi-card ${type}">
        <div class="kpi-label">${label}</div>
        <div class="kpi-value">${NumberUtils.currency(value)}</div>
        ${subtitle ? `<div class="kpi-change">${subtitle}</div>` : ''}
      </div>
    `;
  }

  createQuickAction(icon, label, onclick) {
    return `
      <div class="quick-action-btn" onclick="${onclick}">
        <div class="quick-action-icon">${icon}</div>
        <div>${label}</div>
      </div>
    `;
  }

  setupEventListeners() {
    // Additional event listeners if needed
  }
}

// Initialize
const dashboard = new DashboardModule();
