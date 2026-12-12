
/**
 * Yohai Is a Dev
 * Navigation System — Fixed
 */

import { getAuthState } from './auth.js';

const PAGE_TITLES = {
  home: 'Home',
  projects: 'Projects',
  games: 'Games',
  nfc: 'NFC Tools',
  community: 'Community',
  profile: 'My Profile',
  admin: 'Admin Panel',
  settings: 'Settings',
  about: 'About',
  contact: 'Contact'
};

let currentPage = 'home';

function getPageElement(page) {
  return (
    document.getElementById(`page-${page}`) ||
    document.getElementById(`view-${page}`)
  );
}

function closeSidebar() {
  document.getElementById('app-sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('visible');

  document.getElementById('sidebar-toggle-btn')
    ?.setAttribute('aria-expanded', 'false');
}

function showToast(message, type = 'error') {
  window.dispatchEvent(
    new CustomEvent('toast:show', {
      detail: { message, type }
    })
  );
}

export function navigateTo(page) {
  if (!PAGE_TITLES[page]) {
    console.warn(`Unknown page: ${page}`);
    return false;
  }

  const auth = getAuthState();

  if (page === 'profile' && !auth?.isLoggedIn) {
    window.dispatchEvent(new CustomEvent('auth:required'));
    return false;
  }

  if (page === 'admin' && !auth?.isStaff) {
    window.dispatchEvent(new CustomEvent('auth:forbidden'));
    return false;
  }

  const target = getPageElement(page);

  if (!target) {
    console.error(
      `Page element not found. Tried page-${page} and view-${page}`
    );
    return false;
  }

  document.querySelectorAll(
    '[id^="page-"], [id^="view-"]'
  ).forEach((element) => {
    element.hidden = true;
    element.classList.remove('active');
  });

  target.hidden = false;
  target.classList.add('active');

  document.querySelectorAll('[data-nav]').forEach((button) => {
    const isActive = button.dataset.nav === page;

    button.classList.toggle('active', isActive);

    if (isActive) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });

  const title = document.getElementById('current-page-title');

  if (title) {
    title.textContent = PAGE_TITLES[page];
  }

  currentPage = page;
  closeSidebar();

  window.dispatchEvent(
    new CustomEvent('navigation:changed', {
      detail: { page }
    })
  );

  return true;
}

export function getCurrentPage() {
  return currentPage;
}

function initializeNavPill() {
  const nav = document.querySelector('.sidebar-nav');
  if (!nav) return;

  const pill = document.createElement('span');
  pill.className = 'nav-pill';
  pill.setAttribute('aria-hidden', 'true');
  nav.prepend(pill);

  const place = (instant = false) => {
    const active = nav.querySelector('.nav-item.active');
    if (!active || active.offsetParent === null) {
      pill.style.opacity = '0';
      return;
    }
    if (instant) pill.style.transition = 'none';
    const box = active.getBoundingClientRect();
    const origin = nav.getBoundingClientRect();
    pill.style.transform = `translate(${box.left - origin.left + nav.scrollLeft - nav.clientLeft}px, ${box.top - origin.top + nav.scrollTop - nav.clientTop}px)`;
    pill.style.width = `${box.width}px`;
    pill.style.height = `${box.height}px`;
    pill.style.opacity = '1';
    nav.classList.add('has-pill');
    if (instant) {
      void pill.offsetWidth;
      pill.style.transition = '';
    }
  };

  window.addEventListener('navigation:changed', () => place());
  window.addEventListener('resize', () => place(true));
  if ('ResizeObserver' in window) {
    // items resize when Me/Admin appear or labels swap; follow them, animated
    const watcher = new ResizeObserver(() => place());
    watcher.observe(nav);
    nav.querySelectorAll('.nav-item').forEach((item) => watcher.observe(item));
  }
  new MutationObserver(() => place()).observe(nav, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  document.fonts?.ready.then(() => place(true));
  place(true);
}

/**
 * Keep the top bar from overlapping itself. Signed-in members and admins have
 * extra items (Me, Admin), so the bar tries full labels first, then labels on
 * the active tab only, then drops the wordmark too.
 */
function initializeDeckFit() {
  const bar = document.querySelector('.deck-bar');
  const nav = bar?.querySelector('.sidebar-nav');
  if (!bar || !nav) return;

  const overflows = () => nav.scrollWidth > nav.clientWidth + 1;

  const fit = () => {
    bar.classList.remove('deck-compact', 'deck-tight');
    if (window.innerWidth <= 760) return;
    if (!overflows()) return;
    bar.classList.add('deck-compact');
    if (!overflows()) return;
    bar.classList.add('deck-tight');
  };

  let queued = false;
  const queueFit = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fit(); });
  };

  new ResizeObserver(queueFit).observe(bar);
  // Me, Admin and the account button appear after sign-in.
  new MutationObserver(queueFit).observe(bar, {
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden']
  });
  document.fonts?.ready.then(queueFit);
  queueFit();
}

export function initializeNavigation() {
  initializeNavPill();
  initializeDeckFit();
  document.querySelectorAll('[data-nav]').forEach((button) => {
    button.addEventListener('click', () => {
      navigateTo(button.dataset.nav);
    });
  });

  document.getElementById('sidebar-profile-btn')
    ?.addEventListener('click', () => navigateTo('profile'));

  document.getElementById('quick-search-btn')
    ?.addEventListener('click', () => {
      navigateTo('projects');

      window.setTimeout(() => {
        document.getElementById('project-search')?.focus();
        document.getElementById('projects-search-input')?.focus();
      }, 100);
    });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSidebar();
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === 'k'
    ) {
      event.preventDefault();
      navigateTo('projects');

      document.getElementById('project-search')?.focus();
      document.getElementById('projects-search-input')?.focus();
    }
  });

  window.addEventListener('auth:forbidden', () => {
    showToast('You do not have permission to access this page.');
  });

  navigateTo('home');
}
