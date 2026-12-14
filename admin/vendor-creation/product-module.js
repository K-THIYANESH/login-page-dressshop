function decodePayload(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
  const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function setupPublicProduct() {
  const root = document.getElementById('public-product');
  if (!root) return;

  const loading = document.getElementById('product-loading');
  const error = document.getElementById('product-error');
  const details = document.getElementById('product-details');

  try {
    const encoded = new URLSearchParams(window.location.search).get('d');
    if (!encoded) throw new Error('Missing product data.');
    const payload = decodePayload(encoded);
    if (
      payload.version !== 1 ||
      typeof payload.name !== 'string' ||
      typeof payload.sku !== 'string' ||
      typeof payload.vendor !== 'string' ||
      !Number.isFinite(payload.sellingPrice)
    ) {
      throw new Error('Invalid product data.');
    }

    document.getElementById('public-product-name').textContent = payload.name;
    document.getElementById('public-product-sku').textContent = `Product code: ${payload.sku}`;
    document.getElementById('public-product-description').textContent = payload.description || 'A carefully selected AADAI UDAI product.';
    document.getElementById('public-product-vendor').textContent = payload.vendor;
    document.getElementById('public-product-price').textContent = Number(payload.sellingPrice).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    const image = document.getElementById('public-product-image');
    if (typeof payload.image === 'string' && payload.image.startsWith('data:image/webp;base64,') && payload.image.length <= 12000) {
      image.src = payload.image;
      image.alt = payload.name;
      image.hidden = false;
    }
    document.title = `${payload.name} | AADAI UDAI`;
    loading.hidden = true;
    details.hidden = false;
  } catch {
    loading.hidden = true;
    error.hidden = false;
  }
}
