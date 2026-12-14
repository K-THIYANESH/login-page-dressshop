export function showToast(message, type) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  region.textContent = '';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const icon = document.createElement('span');
  icon.className = 'icon';
  icon.textContent = type === 'success' ? '\u2713' : '!';

  const text = document.createElement('span');
  text.textContent = message;
  toast.append(icon, text);
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add('leaving');
    window.setTimeout(() => toast.remove(), 260);
  }, 3200);
}
