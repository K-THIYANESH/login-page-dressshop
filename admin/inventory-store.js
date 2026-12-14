const STORAGE_KEY = 'aadaiUdaiInventoryV1';

export function createId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function loadInventory() {
  let saved;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error('Browser storage is unavailable. Enable storage and try again.');
  }
  if (!saved) return { vendors: [], products: [] };

  let data;
  try {
    data = JSON.parse(saved);
  } catch {
    throw new Error('Saved inventory data could not be read.');
  }
  if (!data || !Array.isArray(data.vendors) || !Array.isArray(data.products)) {
    throw new Error('Saved inventory data has an invalid format.');
  }
  return data;
}

export function saveInventory(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error('Browser storage is full or unavailable. Remove older products or choose a smaller image.');
  }
}
