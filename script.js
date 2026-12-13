/* ============ AADAI UDAI — demo account and session flow ============ */
(function () {
  'use strict';

  var SESSION_KEY = 'aadaiUdaiAuth';
  var ACCOUNT_KEY = 'aadaiUdaiAccounts';
  var SUCCESS_PAGE = 'success.html';
  var LOGIN_PAGE = 'login.html';

  function getAccounts() {
    try {
      var accounts = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || '[]');
      return Array.isArray(accounts) ? accounts : [];
    } catch (error) {
      throw new Error('Unable to access saved accounts in this browser.');
    }
  }

  function showToast(message, type) {
    var region = document.getElementById('toast-region');
    if (!region) return;
    region.textContent = '';
    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    var icon = document.createElement('span');
    icon.className = 'icon';
    icon.textContent = type === 'success' ? '\u2713' : '!';
    var text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(icon);
    toast.appendChild(text);
    region.appendChild(toast);
    window.setTimeout(function () {
      toast.classList.add('leaving');
      window.setTimeout(function () { toast.remove(); }, 260);
    }, 3200);
  }

  function setSession(email) {
    try {
      sessionStorage.setItem(SESSION_KEY, email);
    } catch (error) {
      showToast('Your browser could not start a session. Please enable storage and try again.', 'error');
      return false;
    }
    return true;
  }

  async function hashPassword(password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Secure browser cryptography is unavailable. Use HTTPS or localhost.');
    }
    var bytes = new TextEncoder().encode(password);
    var digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map(function (byte) {
      return byte.toString(16).padStart(2, '0');
    }).join('');
  }

  var signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      var name = document.getElementById('full-name').value.trim();
      var email = document.getElementById('email').value.trim().toLowerCase();
      var password = document.getElementById('password').value;
      var confirmPassword = document.getElementById('confirm-password').value;
      if (!name || !email || !password || !confirmPassword) {
        showToast('Please complete every field.', 'error');
        return;
      }
      if (!document.getElementById('email').validity.valid) {
        showToast('Enter a valid email address.', 'error');
        document.getElementById('email').focus();
        return;
      }
      if (password.length < 8) {
        showToast('Use a password with at least 8 characters.', 'error');
        document.getElementById('password').focus();
        return;
      }
      if (password !== confirmPassword) {
        showToast('Your passwords do not match.', 'error');
        document.getElementById('confirm-password').focus();
        return;
      }
      try {
        var accounts = getAccounts();
        if (accounts.some(function (account) { return account.email === email; })) {
          showToast('An account with this email already exists. Please log in.', 'error');
          return;
        }
        accounts.push({ name: name, email: email, passwordHash: await hashPassword(password) });
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts));
        if (setSession(email)) window.location.assign(SUCCESS_PAGE);
      } catch (error) {
        showToast(error.message || 'Could not create your account. Please try again.', 'error');
      }
    });
  }

  var loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      var email = document.getElementById('email').value.trim().toLowerCase();
      var password = document.getElementById('password').value;
      if (!email || !password) {
        showToast('Enter your email and password to continue.', 'error');
        return;
      }
      if (!document.getElementById('email').validity.valid) {
        showToast('Enter a valid email address.', 'error');
        document.getElementById('email').focus();
        return;
      }
      try {
        var accounts = getAccounts();
        var account = accounts.find(function (item) { return item.email === email; });
        if (!account || account.passwordHash !== await hashPassword(password)) {
          showToast('Email or password is incorrect.', 'error');
          return;
        }
        if (setSession(account.email)) window.location.assign(SUCCESS_PAGE);
      } catch (error) {
        showToast(error.message || 'Could not log in. Please try again.', 'error');
      }
    });
  }

  var toggleButtons = document.querySelectorAll('[data-toggle-password]');
  Array.prototype.forEach.call(toggleButtons, function (button) {
    button.addEventListener('click', function () {
      var input = document.getElementById(button.getAttribute('data-toggle-password'));
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(show));
      input.focus();
    });
  });

  var successName = document.getElementById('success-name');
  if (successName) {
    try {
      var activeEmail = sessionStorage.getItem(SESSION_KEY);
      var activeAccount = getAccounts().find(function (account) { return account.email === activeEmail; });
      if (!activeEmail || !activeAccount) window.location.replace(LOGIN_PAGE);
      else successName.textContent = activeAccount.name;
    } catch (error) {
      window.location.replace(LOGIN_PAGE);
    }
  }

  var logoutButton = document.getElementById('logout-btn');
  if (logoutButton) {
    logoutButton.addEventListener('click', function () {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (error) {
        showToast('Could not end the session in this browser.', 'error');
        return;
      }
      window.location.replace('index.html');
    });
  }

  window.addEventListener('pageshow', function (event) {
    if (event.persisted && document.body.classList.contains('protected-page')) {
      try {
        if (!sessionStorage.getItem(SESSION_KEY)) window.location.replace(LOGIN_PAGE);
      } catch (error) {
        window.location.replace(LOGIN_PAGE);
      }
    }
  });
})();
