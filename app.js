import { isAdminAuthenticated } from './login/auth.js';
import { setupDashboard } from './admin/dashboard-module.js';
import { setupLogin } from './login/login-module.js';
import { setupPublicProduct } from './admin/vendor-creation/product-module.js';

setupLogin();
setupDashboard();
setupPublicProduct();

window.addEventListener('pageshow', () => {
  if (document.body.classList.contains('protected-page') && !isAdminAuthenticated()) {
    window.location.replace('/login/');
  }
});
