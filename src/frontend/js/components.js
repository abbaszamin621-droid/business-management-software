// Components - Reusable UI components

class Notification {
  static show(message, type = 'info', duration = 3000) {
    const container = document.getElementById('notificationContainer');
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
    container.appendChild(alert);

    setTimeout(() => {
      alert.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => alert.remove(), 300);
    }, duration);
  }

  static success(message) {
    this.show(message, 'success');
  }

  static error(message) {
    this.show(message, 'danger');
  }

  static warning(message) {
    this.show(message, 'warning');
  }

  static info(message) {
    this.show(message, 'info');
  }
}

class Modal {
  static create(title, content, buttons = []) {
    const container = document.getElementById('modalContainer');
    const modal = document.createElement('div');
    modal.className = 'modal show';

    let buttonsHTML = '';
    buttons.forEach(btn => {
      buttonsHTML += `<button class="btn btn-${btn.type || 'secondary'}" onclick="${btn.action}">${btn.label}</button>`;
    });

    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>${title}</h2>
          <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
        </div>
        <div class="modal-body">
          ${content}
        </div>
        ${buttons.length > 0 ? `<div class="modal-footer">${buttonsHTML}</div>` : ''}
      </div>
    `;

    container.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });

    return modal;
  }

  static close(modal) {
    modal.remove();
  }
}

class Table {
  static create(data, columns, options = {}) {
    let html = '<table class="table">';

    // Header
    html += '<thead><tr>';
    columns.forEach(col => {
      html += `<th>${col.label}</th>`;
    });
    html += '</tr></thead>';

    // Body
    html += '<tbody>';
    data.forEach(row => {
      html += '<tr>';
      columns.forEach(col => {
        const value = row[col.key];
        const displayValue = col.format ? col.format(value) : value;
        html += `<td>${displayValue || '-'}</td>`;
      });
      html += '</tr>';
    });
    html += '</tbody></table>';

    return html;
  }
}

class Form {
  static create(fields, onSubmit) {
    let html = '<form class="form" id="dynamicForm">';

    fields.forEach(field => {
      html += `
        <div class="form-group">
          <label>${field.label}</label>
      `;

      switch (field.type) {
        case 'text':
        case 'email':
        case 'number':
        case 'date':
          html += `<input type="${field.type}" name="${field.name}" class="form-control" ${field.required ? 'required' : ''} value="${field.value || ''}">`;
          break;
        case 'textarea':
          html += `<textarea name="${field.name}" class="form-control" ${field.required ? 'required' : ''}>${field.value || ''}</textarea>`;
          break;
        case 'select':
          html += `<select name="${field.name}" class="form-control" ${field.required ? 'required' : ''}>`;
          html += '<option value="">--- Select ---</option>';
          field.options?.forEach(opt => {
            html += `<option value="${opt.value}" ${field.value === opt.value ? 'selected' : ''}>${opt.label}</option>`;
          });
          html += '</select>';
          break;
      }

      html += '</div>';
    });

    html += `
      <div class="form-group">
        <button type="submit" class="btn btn-primary">Submit</button>
        <button type="reset" class="btn btn-secondary">Reset</button>
      </div>
    </form>
    `;

    const container = document.createElement('div');
    container.innerHTML = html;
    container.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const data = Object.fromEntries(formData);
      onSubmit(data);
    });

    return container.firstElementChild;
  }
}

class Pagination {
  static create(currentPage, totalPages, onPageChange) {
    let html = '<div class="pagination">';

    // Previous
    if (currentPage > 1) {
      html += `<button class="btn btn-secondary" onclick="${onPageChange}(${currentPage - 1})">Previous</button>`;
    }

    // Pages
    for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
      const className = i === currentPage ? 'active' : '';
      html += `<button class="btn btn-secondary ${className}" onclick="${onPageChange}(${i})">${i}</button>`;
    }

    // Next
    if (currentPage < totalPages) {
      html += `<button class="btn btn-secondary" onclick="${onPageChange}(${currentPage + 1})">Next</button>`;
    }

    html += '</div>';
    return html;
  }
}
