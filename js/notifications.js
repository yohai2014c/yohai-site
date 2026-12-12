
/**
 * Yohai Is a Dev
 * Notification System
 */

const TOAST_DURATION = 3500;
const TOAST_TIMES = { short: 2200, normal: 3500, long: 7000 };

// The preference is read straight from storage so this file needs no import.
function toastPrefs() {
  try {
    return JSON.parse(localStorage.getItem('yohai_dev_preferences') || '{}') || {};
  } catch {
    return {};
  }
}

function getToastContainer() {
  let container = document.getElementById('toast-container');

  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  return container;
}

export function showToast(message, type = 'info', duration = TOAST_DURATION) {
  const prefs = toastPrefs();
  const urgent = type === 'error';
  if (prefs.toastMode === 'off' && !urgent) return null;
  if (prefs.toastMode === 'errors' && !urgent) return null;
  if (duration === TOAST_DURATION && TOAST_TIMES[prefs.toastTime]) duration = TOAST_TIMES[prefs.toastTime];

  const container = getToastContainer();

  const allowedTypes = ['success', 'error', 'warning', 'info'];
  const safeType = allowedTypes.includes(type) ? type : 'info';

  const toast = document.createElement('div');
  toast.className = `toast toast-${safeType}`;
  toast.setAttribute('role', 'status');

  const icons = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    error: '<path d="M6 6l12 12M18 6L6 18"/>',
    warning: '<path d="M12 4v10M12 19v.5"/>',
    info: '<path d="M12 11v6M12 7v.5"/>'
  };

  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${icons[safeType]}</svg>`;

  const text = document.createElement('span');
  text.className = 'toast-message';
  text.textContent = String(message);

  const closeButton = document.createElement('button');
  closeButton.className = 'toast-close';
  closeButton.type = 'button';
  closeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  closeButton.setAttribute('aria-label', 'Close notification');

  closeButton.addEventListener('click', () => {
    removeToast(toast);
  });

  toast.append(icon, text, closeButton);
  container.appendChild(toast);

  const timeout = window.setTimeout(() => {
    removeToast(toast);
  }, Math.max(1000, duration));

  toast.dataset.timeout = String(timeout);

  return toast;
}

function removeToast(toast) {
  if (!toast || !toast.isConnected) return;

  const timeout = Number(toast.dataset.timeout);
  if (timeout) window.clearTimeout(timeout);

  toast.classList.add('toast-leaving');

  window.setTimeout(() => {
    toast.remove();
  }, 250);
}

export function showSuccess(message) {
  return showToast(message, 'success');
}

export function showError(message) {
  return showToast(message, 'error');
}

export function showWarning(message) {
  return showToast(message, 'warning');
}

export function showInfo(message) {
  return showToast(message, 'info');
}
