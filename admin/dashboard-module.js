import { isAdminAuthenticated, logoutAdmin } from '../login/auth.js';
import { showToast } from '../login/notifications.js';
import { loadInventory, saveInventory } from './inventory-store.js';
import { setupVendorCreation } from './vendor-creation/vendor-creation-module.js';

function formatNumber(value, decimals = 0) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function makeCell(value, className = '') {
  const cell = document.createElement('td');
  cell.textContent = value;
  if (className) cell.className = className;
  return cell;
}

export function setupDashboard() {
  const dashboard = document.getElementById('dashboard-shell');
  if (!dashboard) return;

  if (!isAdminAuthenticated()) {
    window.location.replace('/login/');
    return;
  }

  const productRows = document.getElementById('product-rows');
  const inventoryEmpty = document.getElementById('inventory-empty');
  const vendorGrid = document.getElementById('vendor-grid');
  const vendorEmpty = document.getElementById('vendor-empty');
  const sidebar = document.getElementById('dashboard-sidebar');
  const menuToggle = document.getElementById('menu-toggle');
  const sidebarClose = document.getElementById('sidebar-close');
  const navLinks = [...dashboard.querySelectorAll('.dashboard-nav a[href^="#"]')];
  const views = [...dashboard.querySelectorAll('[data-dashboard-view]')];
  const viewTitles = { overview: 'Overview', inventory: 'Inventory', vendors: 'Vendors & dealers' };

  function updateView() {
    const requestedView = window.location.hash.slice(1);
    const activeView = views.find((view) => view.dataset.dashboardView === requestedView)
      || views.find((view) => view.dataset.dashboardView === 'overview');
    if (!activeView) return;

    if (requestedView !== activeView.dataset.dashboardView) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${activeView.dataset.dashboardView}`);
    }

    views.forEach((view) => {
      view.hidden = view !== activeView;
    });
    navLinks.forEach((link) => {
      const selected = link.hash.slice(1) === activeView.dataset.dashboardView;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.title = `${viewTitles[activeView.dataset.dashboardView]} | AADAI UDAI`;
  }

  window.addEventListener('hashchange', updateView);
  updateView();

  function closeSidebar() {
    sidebar.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  menuToggle.addEventListener('click', () => {
    const isOpen = sidebar.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
  sidebarClose.addEventListener('click', closeSidebar);
  navLinks.forEach((link) => {
    link.addEventListener('click', closeSidebar);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSidebar();
  });

  function render() {
    const inventory = loadInventory();
    const vendorsById = new Map(inventory.vendors.map((vendor) => [vendor.id, vendor]));
    const search = document.getElementById('inventory-search').value.trim().toLowerCase();
    const filteredProducts = inventory.products.filter((product) => {
      const vendor = vendorsById.get(product.vendorId);
      return [product.name, product.sku, vendor?.name]
        .some((value) => String(value || '').toLowerCase().includes(search));
    });

    document.getElementById('metric-vendors').textContent = formatNumber(inventory.vendors.length);
    document.getElementById('metric-products').textContent = formatNumber(inventory.products.length);
    document.getElementById('metric-units').textContent = formatNumber(
      inventory.products.reduce((total, product) => total + Number(product.stock || 0), 0)
    );
    document.getElementById('metric-value').textContent = formatNumber(
      inventory.products.reduce((total, product) => total + Number(product.stock || 0) * Number(product.sellingPrice || 0), 0),
      2
    );

    productRows.replaceChildren();
    filteredProducts.forEach((product) => {
      const vendor = vendorsById.get(product.vendorId);
      const row = document.createElement('tr');
      const productCell = document.createElement('td');
      const productIdentity = document.createElement('div');
      productIdentity.className = 'table-product';
      const image = document.createElement('img');
      image.className = 'table-product-image';
      image.src = product.image;
      image.alt = '';
      const productCopy = document.createElement('span');
      const name = document.createElement('strong');
      name.textContent = product.name;
      const sku = document.createElement('small');
      sku.textContent = product.sku;
      productCopy.append(name, sku);
      productIdentity.append(image, productCopy);
      productCell.appendChild(productIdentity);
      row.append(
        productCell,
        makeCell(vendor?.name || 'Vendor removed'),
        makeCell(formatNumber(product.stock), Number(product.stock) < 5 ? 'stock-low' : 'stock-normal'),
        makeCell(formatNumber(product.purchasePrice, 2)),
        makeCell(formatNumber(product.sellingPrice, 2))
      );

      const actions = document.createElement('td');
      actions.className = 'row-actions';
      const qrButton = document.createElement('button');
      qrButton.className = 'text-action';
      qrButton.type = 'button';
      qrButton.dataset.action = 'qr';
      qrButton.dataset.id = product.id;
      qrButton.textContent = 'QR label';
      const deleteButton = document.createElement('button');
      deleteButton.className = 'text-action delete-action';
      deleteButton.type = 'button';
      deleteButton.dataset.action = 'delete';
      deleteButton.dataset.id = product.id;
      deleteButton.textContent = 'Remove';
      actions.append(qrButton, deleteButton);
      row.appendChild(actions);
      productRows.appendChild(row);
    });

    const hasProducts = filteredProducts.length > 0;
    inventoryEmpty.hidden = hasProducts;
    const emptyTitle = inventoryEmpty.querySelector('h3');
    const emptyMessage = inventoryEmpty.querySelector('p');
    const emptyButton = inventoryEmpty.querySelector('button');
    if (inventory.products.length === 0) {
      emptyTitle.textContent = 'Your inventory starts here';
      emptyMessage.textContent = 'Add a vendor and their first product to see your stock at a glance.';
      emptyButton.hidden = false;
    } else {
      emptyTitle.textContent = 'No matching products';
      emptyMessage.textContent = 'Try a different product, code, or vendor name.';
      emptyButton.hidden = true;
    }

    vendorGrid.replaceChildren();
    inventory.vendors.forEach((vendor) => {
      const card = document.createElement('article');
      card.className = 'vendor-card';
      const top = document.createElement('div');
      top.className = 'vendor-card-top';
      const avatar = document.createElement('span');
      avatar.className = 'vendor-avatar';
      avatar.textContent = vendor.name.slice(0, 1).toUpperCase();
      const title = document.createElement('div');
      const name = document.createElement('h3');
      name.textContent = vendor.name;
      const type = document.createElement('span');
      type.className = 'vendor-type';
      type.textContent = vendor.type;
      title.append(name, type);
      top.append(avatar, title);
      const contact = document.createElement('p');
      contact.className = 'vendor-contact';
      contact.textContent = vendor.phone || vendor.email || 'No contact details added';
      const count = inventory.products.filter((product) => product.vendorId === vendor.id).length;
      const productCount = document.createElement('small');
      productCount.textContent = `${count} ${count === 1 ? 'product' : 'products'}`;
      card.append(top, contact, productCount);
      vendorGrid.appendChild(card);
    });
    document.getElementById('vendor-count').textContent =
      `${formatNumber(inventory.vendors.length)} ${inventory.vendors.length === 1 ? 'vendor' : 'vendors'}`;
    vendorEmpty.hidden = inventory.vendors.length > 0;
  }

  setupVendorCreation(() => {
    try {
      render();
    } catch (error) {
      showToast(error.message || 'Could not load inventory.', 'error');
    }
  });

  document.getElementById('inventory-search').addEventListener('input', () => {
    try {
      render();
    } catch (error) {
      showToast(error.message || 'Could not load inventory.', 'error');
    }
  });

  productRows.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action="delete"]');
    if (!button) return;

    try {
      const inventory = loadInventory();
      const product = inventory.products.find((item) => item.id === button.dataset.id);
      if (!product || !window.confirm(`Remove "${product.name}" from inventory?`)) return;
      inventory.products = inventory.products.filter((item) => item.id !== product.id);
      const usedVendorIds = new Set(inventory.products.map((item) => item.vendorId));
      inventory.vendors = inventory.vendors.filter((item) => usedVendorIds.has(item.id));
      saveInventory(inventory);
      render();
      showToast('Product removed from inventory.', 'success');
    } catch (error) {
      showToast(error.message || 'Could not remove this product.', 'error');
    }
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    try {
      logoutAdmin();
      window.location.assign('/login/');
    } catch {
      showToast('Could not end the admin session. Enable browser storage and try again.', 'error');
    }
  });

  try {
    render();
  } catch (error) {
    showToast(error.message || 'Could not load inventory.', 'error');
  }
}
