// Utils - Helper functions

// Local Storage helpers
const Storage = {
  set: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
  get: (key) => JSON.parse(localStorage.getItem(key)),
  remove: (key) => localStorage.removeItem(key),
  clear: () => localStorage.clear()
};

// Date helpers
const DateUtils = {
  today: () => new Date().toISOString().split('T')[0],
  format: (date, format = 'YYYY-MM-DD') => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  addDays: (date, days) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  },
  isExpired: (expiryDate) => new Date(expiryDate) < new Date()
};

// Number formatting
const NumberUtils = {
  format: (num, decimals = 2) => {
    return parseFloat(num).toFixed(decimals);
  },
  currency: (num) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR'
    }).format(num);
  },
  percentage: (num) => (parseFloat(num) * 100).toFixed(2) + '%'
};

// String helpers
const StringUtils = {
  capitalize: (str) => str.charAt(0).toUpperCase() + str.slice(1),
  truncate: (str, length = 50) => str.length > length ? str.substring(0, length) + '...' : str,
  slugify: (str) => str.toLowerCase().replace(/\s+/g, '-'),
  generateId: () => 'id_' + Math.random().toString(36).substr(2, 9)
};

// Validation
const Validate = {
  email: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  phone: (phone) => /^[0-9+\-\s()]+$/.test(phone),
  number: (num) => !isNaN(num) && num !== '',
  required: (value) => value !== null && value !== undefined && value !== '',
  minLength: (value, min) => value && value.length >= min,
  maxLength: (value, max) => value && value.length <= max,
  min: (value, min) => parseFloat(value) >= min,
  max: (value, max) => parseFloat(value) <= max
};

// DOM Helpers
const DOM = {
  byId: (id) => document.getElementById(id),
  byClass: (className) => document.querySelectorAll('.' + className),
  byTag: (tag) => document.querySelectorAll(tag),
  bySelector: (selector) => document.querySelector(selector),
  bySelectors: (selector) => document.querySelectorAll(selector),
  createElement: (tag, attributes = {}, content = '') => {
    const el = document.createElement(tag);
    Object.keys(attributes).forEach(key => el.setAttribute(key, attributes[key]));
    if (content) el.innerHTML = content;
    return el;
  },
  addClass: (el, className) => el.classList.add(className),
  removeClass: (el, className) => el.classList.remove(className),
  toggleClass: (el, className) => el.classList.toggle(className),
  hasClass: (el, className) => el.classList.contains(className),
  show: (el) => el.style.display = 'block',
  hide: (el) => el.style.display = 'none',
  empty: (el) => el.innerHTML = ''
};

// Array helpers
const ArrayUtils = {
  unique: (arr) => [...new Set(arr)],
  groupBy: (arr, key) => arr.reduce((result, obj) => {
    const group = obj[key];
    if (!result[group]) result[group] = [];
    result[group].push(obj);
    return result;
  }, {}),
  sum: (arr, key) => arr.reduce((total, obj) => total + (parseFloat(obj[key]) || 0), 0),
  avg: (arr, key) => arr.length ? ArrayUtils.sum(arr, key) / arr.length : 0,
  max: (arr, key) => Math.max(...arr.map(obj => parseFloat(obj[key]) || 0)),
  min: (arr, key) => Math.min(...arr.map(obj => parseFloat(obj[key]) || 0))
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Storage, DateUtils, NumberUtils, StringUtils, Validate, DOM, ArrayUtils };
}
