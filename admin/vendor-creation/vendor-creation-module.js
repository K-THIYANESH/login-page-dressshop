import QRCode from 'qrcode';
import { createId, loadInventory, saveInventory } from '../inventory-store.js';
import { showToast } from '../../login/notifications.js';

function base64UrlEncode(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createQrThumbnail(imageData) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const size = 32;
      const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('This browser could not prepare the product label.'));
        return;
      }
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, size, size);
      context.drawImage(
        image,
        (image.naturalWidth - cropSize) / 2,
        (image.naturalHeight - cropSize) / 2,
        cropSize,
        cropSize,
        0,
        0,
        size,
        size
      );
      resolve(canvas.toDataURL('image/webp', 0.2));
    };
    image.onerror = () => reject(new Error('The saved product image could not be prepared for its QR label.'));
    image.src = imageData;
  });
}

function compressProductImage(file) {
  if (!file || !file.type.startsWith('image/')) {
    return Promise.reject(new Error('Choose a valid product image.'));
  }
  if (file.size > 12 * 1024 * 1024) {
    return Promise.reject(new Error('Choose an image smaller than 12 MB.'));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('This browser could not process the selected image.'));
        return;
      }
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('The selected image could not be opened.'));
    };
    image.src = objectUrl;
  });
}

export function setupVendorCreation(onInventoryChanged) {
  const form = document.getElementById('vendor-form');
  if (!form) return;

  const vendorDialog = document.getElementById('vendor-dialog');
  const qrDialog = document.getElementById('qr-dialog');
  const imageInput = document.getElementById('product-image');
  const imagePreview = document.getElementById('image-preview');
  const productRows = document.getElementById('product-rows');
  let previewUrl = '';
  let activeQrCanvas = null;

  function openForm() {
    form.reset();
    imagePreview.hidden = true;
    imagePreview.removeAttribute('src');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    vendorDialog.showModal();
    document.getElementById('vendor-name').focus();
  }

  async function showQr(productId) {
    const inventory = loadInventory();
    const product = inventory.products.find((item) => item.id === productId);
    if (!product) {
      showToast('This product is no longer in your inventory.', 'error');
      return;
    }

    const vendor = inventory.vendors.find((item) => item.id === product.vendorId);
    const publicInfo = {
      version: 1,
      name: product.name,
      sku: product.sku,
      vendor: vendor?.name || 'AADAI UDAI',
      description: product.description.slice(0, 100),
      sellingPrice: Number(product.sellingPrice)
    };
    const url = new URL('/admin/vendor-creation/product', window.location.origin);
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', `QR code for ${product.name}`);
    const options = {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 280,
      color: { dark: '#4A281B', light: '#FFFFFF' }
    };
    const qrNote = document.getElementById('qr-deploy-note');
    let thumbnailIncluded = true;

    try {
      publicInfo.image = await createQrThumbnail(product.image);
      url.searchParams.set('d', base64UrlEncode(JSON.stringify(publicInfo)));
      await QRCode.toCanvas(canvas, url.href, options);
    } catch (error) {
      if (!/too big|overflow/i.test(error.message || '')) throw error;
      delete publicInfo.image;
      url.searchParams.set('d', base64UrlEncode(JSON.stringify(publicInfo)));
      await QRCode.toCanvas(canvas, url.href, options);
      thumbnailIncluded = false;
    }

    document.getElementById('qr-code').replaceChildren(canvas);
    document.getElementById('qr-product-name').textContent = product.name;
    document.getElementById('qr-product-sku').textContent = product.sku;
    qrNote.textContent = thumbnailIncluded
      ? "QR labels use this site's current address. Generate them from your deployed site before printing."
      : 'The product photo was omitted to keep this QR code scannable. Generate labels from your deployed site before printing.';
    activeQrCanvas = canvas;
    qrDialog.showModal();
  }

  document.getElementById('add-vendor-btn').addEventListener('click', openForm);
  document.querySelectorAll('[data-open-vendor]').forEach((button) => button.addEventListener('click', openForm));
  document.querySelectorAll('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });
  [vendorDialog, qrDialog].forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = file ? URL.createObjectURL(file) : '';
    imagePreview.hidden = !previewUrl;
    if (previewUrl) imagePreview.src = previewUrl;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const submitButton = document.getElementById('save-vendor-btn');
    submitButton.disabled = true;
    try {
      const formData = new FormData(form);
      const vendorName = String(formData.get('vendorName')).trim();
      const productName = String(formData.get('productName')).trim();
      const inventory = loadInventory();
      let vendor = inventory.vendors.find((item) => item.name.toLowerCase() === vendorName.toLowerCase());

      if (!vendor) {
        vendor = {
          id: createId(),
          name: vendorName,
          type: String(formData.get('vendorType')),
          phone: String(formData.get('vendorPhone')).trim(),
          email: String(formData.get('vendorEmail')).trim(),
          createdAt: new Date().toISOString()
        };
        inventory.vendors.push(vendor);
      } else {
        vendor.type = String(formData.get('vendorType'));
        vendor.phone = String(formData.get('vendorPhone')).trim() || vendor.phone;
        vendor.email = String(formData.get('vendorEmail')).trim() || vendor.email;
      }

      const id = createId();
      const sku = String(formData.get('sku')).trim() || `AU-${id.slice(0, 8).toUpperCase()}`;
      if (inventory.products.some((item) => item.sku.toLowerCase() === sku.toLowerCase())) {
        throw new Error('That product code already exists. Enter a unique code or leave it blank to generate one.');
      }
      const image = await compressProductImage(imageInput.files[0]);
      inventory.products.push({
        id,
        vendorId: vendor.id,
        name: productName,
        sku,
        description: String(formData.get('description')).trim(),
        image,
        stock: Number(formData.get('stock')),
        purchasePrice: Number(formData.get('purchasePrice')),
        sellingPrice: Number(formData.get('sellingPrice')),
        createdAt: new Date().toISOString()
      });

      saveInventory(inventory);
      vendorDialog.close();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = '';
      onInventoryChanged();
      showToast('Vendor and product saved.', 'success');
    } catch (error) {
      showToast(error.message || 'Could not save this vendor and product.', 'error');
    } finally {
      submitButton.disabled = false;
    }
  });

  productRows.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action="qr"]');
    if (!button) return;
    try {
      await showQr(button.dataset.id);
    } catch (error) {
      showToast(error.message || 'Could not create the product QR code.', 'error');
    }
  });

  document.getElementById('download-qr-btn').addEventListener('click', () => {
    if (!activeQrCanvas) {
      showToast('Generate a product QR code before downloading.', 'error');
      return;
    }
    const link = document.createElement('a');
    link.download = 'aadai-udai-product-qr.png';
    link.href = activeQrCanvas.toDataURL('image/png');
    link.click();
  });
  document.getElementById('print-qr-btn').addEventListener('click', () => window.print());
}
