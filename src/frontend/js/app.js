// Main App Module

class App {
  constructor() {
    this.currentModule = null;
    this.modules = {
      dashboard: dashboard,
      sales: sales,
      purchase: purchase,
      inventory: inventory,
      customers: customers,
      suppliers: suppliers,
      reports: reports
    };
  }

  async init() {
    this.setupSidebar();
    this.setupUserMenu();
    this.setupSearch();
    await this.loadModule('dashboard');
    Notification.success('Application loaded successfully');
  }

  setupSidebar() {
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const menuToggles = document.querySelectorAll('.menu-toggle');
    const menuItems = document.querySelectorAll('.menu-item');

    // Sidebar toggle
    sidebarToggle?.addEventListener('click', () => {
      DOM.toggleClass(sidebar, 'open');
    });

    // Menu groups
    menuToggles.forEach(toggle => {
      toggle.addEventListener('click', () => {
        const group = toggle.closest('.menu-group');
        DOM.toggleClass(group, 'open');
      });
    });

    // Menu items
    menuItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const module = item.dataset.module;
        if (module) {
          this.loadModule(module);
          this.setActiveMenuItem(item);
          if (window.innerWidth < 768) {
            DOM.removeClass(sidebar, 'open');
          }
        }
      });
    });
  }

  setupUserMenu() {
    const userAvatar = document.getElementById('userAvatar');
    const dropdownMenu = document.querySelector('.dropdown-menu');

    userAvatar?.addEventListener('click', () => {
      DOM.toggleClass(dropdownMenu, 'show');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.user-menu')) {
        DOM.removeClass(dropdownMenu, 'show');
      }
    });

    const logoutBtn = document.getElementById('logoutBtn');
    logoutBtn?.addEventListener('click', () => {
      this.logout();
    });
  }

  setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.querySelector('.search-btn');

    searchBtn?.addEventListener('click', () => {
      const query = searchInput.value;
      if (query) {
        this.performSearch(query);
      }
    });

    searchInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.performSearch(searchInput.value);
      }
    });
  }

  async loadModule(moduleName) {
    try {
      const pageTitle = document.getElementById('pageTitle');
      pageTitle.textContent = StringUtils.capitalize(moduleName.replace(/-/g, ' '));

      const module = this.modules[moduleName];
      if (module && module.init) {
        await module.init();
      }
    } catch (error) {
      console.error(`Error loading module ${moduleName}:`, error);
      Notification.error(`Failed to load ${moduleName}`);
    }
  }

  setActiveMenuItem(item) {
    document.querySelectorAll('.menu-item').forEach(el => {
      DOM.removeClass(el, 'active');
    });
    DOM.addClass(item, 'active');
  }

  performSearch(query) {
    const content = document.getElementById('pageContent');
    content.innerHTML = `<div class="loading"><div class="spinner"></div><p>Searching for '${query}'...</p></div>`;

    // Search implementation
    setTimeout(() => {
      content.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <div class="empty-state-title">No results found</div>
          <div class="empty-state-desc">Search for '${query}' returned no results</div>
        </div>
      `;
    }, 500);
  }

  async logout() {
    Storage.remove('user');
    Storage.remove('companyId');
    window.location.href = '/login.html';
  }
}

// Global function to load module from HTML
function loadModule(moduleName) {
  app.loadModule(moduleName);
}

// Initialize app on load
const app = new App();
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
