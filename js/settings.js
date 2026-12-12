/**
 * Yohai Is a Dev
 * Settings: 21 preferences, saved in this browser only.
 *
 * Every setting is described once in SCHEMA. The Settings page is drawn from
 * it, and applyPreferences() turns the saved values into classes and CSS
 * variables on the page.
 */

import { showToast } from './notifications.js';
import { navigateTo } from './navigation.js';

const STORAGE_KEY = 'yohai_dev_preferences';
const LAST_PAGE_KEY = 'yohai_last_page';
const SOUND_KEY = 'yd-sound';

const ACCENTS = {
  lime: ['#c5f36b', '#d6f78f'],
  mint: ['#7fd9b0', '#a3e8c9'],
  lilac: ['#b1a4d8', '#c9bfe8'],
  amber: ['#e9c477', '#f2d8a0'],
  sky: ['#8ca8c5', '#aec4da'],
  rose: ['#e8909a', '#f2b2ba']
};

const FONTS = {
  default: ["'Inter', 'Heebo', system-ui, sans-serif", "'Space Grotesk', 'Heebo', 'Inter', sans-serif"],
  system: ['system-ui, -apple-system, "Segoe UI", Roboto, "Heebo", sans-serif', 'system-ui, -apple-system, "Segoe UI", Roboto, "Heebo", sans-serif'],
  serif: ['Georgia, "Times New Roman", "Heebo", serif', 'Georgia, "Times New Roman", "Heebo", serif'],
  mono: ["'JetBrains Mono', 'Heebo', monospace", "'JetBrains Mono', 'Heebo', monospace"]
};

const ZOOMS = { small: 0.9, normal: 1, large: 1.15, xlarge: 1.3 };
const SPACING = { normal: 1.55, relaxed: 1.75, loose: 2 };
const WIDTHS = { narrow: '980px', normal: 'none', wide: 'none' };
const TOAST_MS = { short: 2200, normal: 3500, long: 7000 };

export const SCHEMA = [
  {
    group: 'Look',
    note: 'How the site looks. Changes show at once.',
    items: [
      { key: 'accent', label: 'Accent colour', hint: 'The colour of buttons, links and highlights.', type: 'choice', def: 'lime', options: [['lime', 'Lime'], ['mint', 'Mint'], ['lilac', 'Lilac'], ['amber', 'Amber'], ['sky', 'Sky'], ['rose', 'Rose']] },
      { key: 'zoom', label: 'Page size', hint: 'Make everything smaller or bigger.', type: 'choice', def: 'normal', options: [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']] },
      { key: 'font', label: 'Font', hint: 'Swap the site fonts.', type: 'choice', def: 'default', options: [['default', 'Default'], ['system', 'System'], ['serif', 'Serif'], ['mono', 'Mono']] },
      { key: 'lineSpacing', label: 'Line spacing', hint: 'Space between lines of text.', type: 'choice', def: 'normal', options: [['normal', 'Normal'], ['relaxed', 'Relaxed'], ['loose', 'Loose']] },
      { key: 'width', label: 'Page width', hint: 'Narrow keeps lines of text shorter.', type: 'choice', def: 'normal', options: [['narrow', 'Narrow'], ['normal', 'Normal']] },
      { key: 'highContrast', label: 'High contrast', hint: 'Brighter text and stronger borders.', type: 'toggle', def: false },
      { key: 'sharpCorners', label: 'Sharp corners', hint: 'Square off the rounded corners.', type: 'toggle', def: false }
    ]
  },
  {
    group: 'Motion and access',
    note: 'Make the site easier to use.',
    items: [
      { key: 'reduceMotion', label: 'Reduce motion', hint: 'Turn off animations, even when your device does not ask for it.', type: 'toggle', def: false },
      { key: 'underlineLinks', label: 'Underline links', hint: 'Always underline links in text.', type: 'toggle', def: false },
      { key: 'focusRings', label: 'Strong focus outlines', hint: 'A thicker outline around what the keyboard has selected.', type: 'toggle', def: false },
      { key: 'smoothScroll', label: 'Smooth scrolling', hint: 'Glide instead of jump when the page scrolls.', type: 'toggle', def: false },
      { key: 'stickyBar', label: 'Pin the top bar', hint: 'Keep the top bar in view while you scroll.', type: 'toggle', def: true }
    ]
  },
  {
    group: 'Home and links',
    note: 'How the home page and links behave.',
    items: [
      { key: 'livePreview', label: 'Live project previews', hint: 'Show the project site inside the home window. Turn off to save data.', type: 'toggle', def: true },
      { key: 'rememberPage', label: 'Remember my page', hint: 'Open the page you were on last time.', type: 'toggle', def: false },
      { key: 'shortcuts', label: 'Keyboard shortcuts', hint: 'H home, P projects, G games, N NFC, C community, A about, M contact, S settings, / search.', type: 'toggle', def: false },
      { key: 'sameTab', label: 'Open links in this tab', hint: 'Project links replace this page instead of opening a new tab.', type: 'toggle', def: false }
    ]
  },
  {
    group: 'Games',
    note: 'The arcade.',
    items: [
      { key: 'gameSound', label: 'Game sound', hint: 'Beeps and tones in the arcade.', type: 'toggle', def: true },
      { key: 'gameEffects', label: 'Particles and screen shake', hint: 'Sparks and shaking when things happen.', type: 'toggle', def: true },
      { key: 'touchPad', label: 'On-screen game buttons', hint: 'Auto shows them on touch screens. Always or never overrides that.', type: 'choice', def: 'auto', options: [['auto', 'Auto'], ['always', 'Always'], ['never', 'Never']] }
    ]
  },
  {
    group: 'Notifications',
    note: 'The small messages at the corner of the screen.',
    items: [
      { key: 'toastMode', label: 'Show messages', hint: 'Errors are always worth seeing, so keep at least those.', type: 'choice', def: 'all', options: [['all', 'All'], ['errors', 'Errors only'], ['off', 'None']] },
      { key: 'toastTime', label: 'Message time', hint: 'How long a message stays.', type: 'choice', def: 'normal', options: [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']] }
    ]
  }
];

const ITEMS = SCHEMA.flatMap((g) => g.items);
const DEFAULTS = Object.fromEntries(ITEMS.map((i) => [i.key, i.def]));

let current = { ...DEFAULTS };

function sanitize(raw) {
  const out = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return out;
  ITEMS.forEach((item) => {
    if (!(item.key in raw)) return;
    const v = raw[item.key];
    if (item.type === 'toggle') { if (typeof v === 'boolean') out[item.key] = v; }
    else if (item.options.some(([value]) => value === v)) out[item.key] = v;
  });
  return out;
}

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    current = sanitize(saved ? JSON.parse(saved) : null);
    // sound used to be stored on its own, by the arcade
    if (!saved && localStorage.getItem(SOUND_KEY) === 'off') current.gameSound = false;
  } catch {
    current = { ...DEFAULTS };
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    localStorage.setItem(SOUND_KEY, current.gameSound ? 'on' : 'off');
  } catch {
    showToast('Could not save your settings.', 'error');
  }
}

// read the saved values as soon as the module loads, so the home page is right on its first draw
load();

export function getSettings() {
  return { ...current };
}

export function getToastMs() {
  return TOAST_MS[current.toastTime] || TOAST_MS.normal;
}

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function applyPreferences(s = current) {
  const root = document.documentElement;
  const body = document.body;

  const [accent, accentHi] = ACCENTS[s.accent] || ACCENTS.lime;
  root.style.setProperty('--yellow', accent);
  root.style.setProperty('--yellow-hi', accentHi);
  root.style.setProperty('--tape-yellow', accent);
  root.style.setProperty('--line-strong', rgba(accent, 0.42));

  root.style.zoom = ZOOMS[s.zoom] === 1 ? '' : String(ZOOMS[s.zoom] || 1);

  const [read, display] = FONTS[s.font] || FONTS.default;
  if (s.font === 'default') { root.style.removeProperty('--read-font'); root.style.removeProperty('--display-font'); }
  else { root.style.setProperty('--read-font', read); root.style.setProperty('--display-font', display); }

  body.style.lineHeight = s.lineSpacing === 'normal' ? '' : String(SPACING[s.lineSpacing]);
  root.style.setProperty('--page-max', WIDTHS[s.width] || 'none');

  body.classList.toggle('high-contrast', s.highContrast);
  body.classList.toggle('sharp-corners', s.sharpCorners);
  body.classList.toggle('reduce-motion', s.reduceMotion);
  body.classList.toggle('underline-links', s.underlineLinks);
  body.classList.toggle('strong-focus', s.focusRings);
  body.classList.toggle('smooth-scroll', s.smoothScroll);
  body.classList.toggle('bar-scrolls', !s.stickyBar);
  body.classList.toggle('no-live-preview', !s.livePreview);
  body.classList.toggle('no-game-effects', !s.gameEffects);
  body.classList.toggle('show-pad', s.touchPad === 'always');
  body.classList.toggle('hide-pad', s.touchPad === 'never');
}

/* ---------- behaviour that is not just styling ---------- */

const PAGE_KEYS = { h: 'home', p: 'projects', g: 'games', n: 'nfc', c: 'community', a: 'about', m: 'contact', s: 'settings' };

function onShortcut(event) {
  if (!current.shortcuts) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
  if (document.querySelector('.modal.open')) return;
  const onGames = !document.getElementById('page-games')?.hidden && !document.getElementById('game-player')?.hidden;
  if (onGames) return; // letters belong to the game being played
  if (event.key === '/') { event.preventDefault(); document.getElementById('quick-search-btn')?.click(); return; }
  const page = PAGE_KEYS[event.key.toLowerCase()];
  if (page && !event.shiftKey) { event.preventDefault(); navigateTo(page); }
}

function onLinkClick(event) {
  if (!current.sameTab || event.defaultPrevented || event.button !== 0) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  const link = event.target.closest?.('a[target="_blank"]');
  if (!link || !/^https?:/i.test(link.href)) return;
  event.preventDefault();
  window.location.href = link.href;
}

function rememberPages() {
  window.addEventListener('navigation:changed', (event) => {
    const page = event.detail?.page;
    if (!page || page === 'profile' || page === 'admin') return;
    try { localStorage.setItem(LAST_PAGE_KEY, page); } catch { /* storage may be blocked */ }
  });
  if (!current.rememberPage) return;
  const wanted = (window.location.hash || '').replace('#', '').split('/')[0];
  if (wanted && wanted !== 'home') return; // a shared link wins
  try {
    const last = localStorage.getItem(LAST_PAGE_KEY);
    if (last && last !== 'home') navigateTo(last);
  } catch { /* storage may be blocked */ }
}

/* ---------- the settings page ---------- */

function controlFor(item) {
  const id = `setting-${item.key}`;
  if (item.type === 'toggle') {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.className = 'setting-switch';
    input.setAttribute('role', 'switch');
    input.checked = Boolean(current[item.key]);
    return input;
  }
  const select = document.createElement('select');
  select.id = id;
  select.className = 'setting-select';
  item.options.forEach(([value, text]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    select.appendChild(option);
  });
  select.value = current[item.key];
  return select;
}

function renderPage() {
  const grid = document.querySelector('#page-settings .settings-grid');
  if (!grid) return;
  grid.replaceChildren();

  SCHEMA.forEach((group) => {
    const card = document.createElement('div');
    card.className = 'setting-card glass-panel';
    const title = document.createElement('h3');
    title.textContent = group.group;
    const note = document.createElement('p');
    note.className = 'setting-note';
    note.textContent = group.note;
    card.append(title, note);

    group.items.forEach((item) => {
      const row = document.createElement('label');
      row.className = 'setting-row';
      row.htmlFor = `setting-${item.key}`;
      const text = document.createElement('span');
      text.className = 'setting-text';
      const name = document.createElement('strong');
      name.textContent = item.label;
      const hint = document.createElement('small');
      hint.textContent = item.hint;
      text.append(name, hint);
      row.append(text, controlFor(item));
      card.appendChild(row);
    });
    grid.appendChild(card);
  });

  const tools = document.createElement('div');
  tools.className = 'setting-card glass-panel';
  tools.innerHTML = '<h3>Your data</h3><p class="setting-note">Settings and game scores live in this browser only.</p>';
  const row = document.createElement('div');
  row.className = 'setting-actions';
  [['reset-settings-btn', 'Reset all settings'], ['reset-scores-btn', 'Clear game scores']].forEach(([id, label]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = id;
    btn.className = 'btn btn-secondary';
    btn.textContent = label;
    row.appendChild(btn);
  });
  tools.appendChild(row);
  grid.appendChild(tools);

  grid.onchange = (event) => {
    const el = event.target;
    const item = ITEMS.find((i) => `setting-${i.key}` === el.id);
    if (!item) return;
    updateSetting(item.key, item.type === 'toggle' ? el.checked : el.value);
  };

  document.getElementById('reset-settings-btn')?.addEventListener('click', resetSettings);
  document.getElementById('reset-scores-btn')?.addEventListener('click', clearScores);
}

function syncControls() {
  ITEMS.forEach((item) => {
    const el = document.getElementById(`setting-${item.key}`);
    if (!el) return;
    if (item.type === 'toggle') el.checked = Boolean(current[item.key]);
    else el.value = current[item.key];
  });
}

function broadcast() {
  window.dispatchEvent(new CustomEvent('settings:changed', { detail: getSettings() }));
}

export function updateSetting(key, value) {
  const item = ITEMS.find((i) => i.key === key);
  if (!item) { console.warn(`Unknown setting: ${key}`); return; }
  const next = sanitize({ ...current, [key]: value });
  if (next[key] === current[key] && next[key] !== value) return;
  current = next;
  save();
  applyPreferences();
  broadcast();
}

export function resetSettings() {
  current = { ...DEFAULTS };
  save();
  applyPreferences();
  syncControls();
  broadcast();
  showToast('Settings restored to default.', 'success');
}

function clearScores() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith('yd-best-')).forEach((k) => localStorage.removeItem(k));
    showToast('Game scores cleared.', 'success');
  } catch { /* storage may be blocked */ }
}

export function initializeSettings() {
  load();
  applyPreferences();
  renderPage();
  document.addEventListener('keydown', onShortcut);
  document.addEventListener('click', onLinkClick);

  // the arcade has its own sound button
  window.addEventListener('games:sound', (event) => {
    current.gameSound = Boolean(event.detail?.on);
    save();
    syncControls();
  });

  rememberPages();
}
