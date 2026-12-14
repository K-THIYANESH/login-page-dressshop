import { authenticateAdmin, isAdminAuthenticated } from './auth.js';
import { showToast } from './notifications.js';

export function setupLogin() {
  const form = document.getElementById('sign-in-form');
  if (!form) return;

  if (isAdminAuthenticated()) {
    window.location.replace('/admin/');
    return;
  }

  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
      showToast('Enter both your username and password.', 'error');
      return;
    }

    try {
      if (!authenticateAdmin(username, password)) {
        passwordInput.value = '';
        showToast('Username or password is incorrect.', 'error');
        passwordInput.focus();
        return;
      }
    } catch {
      showToast('Your browser could not start a session. Enable browser storage and try again.', 'error');
      return;
    }

    window.location.assign('/admin/');
  });

  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(show));
      input.focus();
    });
  });

  document.getElementById('forgot-password-btn')?.addEventListener('click', () => {
    showToast('Contact the store administrator to reset your password.', 'info');
  });
}
