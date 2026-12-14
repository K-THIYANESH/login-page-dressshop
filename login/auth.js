export const ADMIN_SESSION_KEY = 'aadaiUdaiAdminSession';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';

export function isAdminAuthenticated() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function authenticateAdmin(username, password) {
  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) return false;
  sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
  return true;
}

export function logoutAdmin() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}
