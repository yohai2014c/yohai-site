/**
 * Yohai Is a Dev
 * Home: a mixtape rack.
 *
 * Side A is the projects (one tape each, from Supabase). Side B is the games.
 * One tape plays at a time; the rest stand on the shelf. Every tape has an
 * address (#home/<id>) and Previous tape retraces the trail.
 */

import { getCachedProjects, loadProjects } from './projects.js';
import { navigateTo } from './navigation.js';
import { getSettings } from './settings.js';

const SHELL_COLORS = ['#e9c477', '#c5f36b', '#b1a4d8', '#7fd9b0', '#8ca8c5', '#edf2f7'];

const GAMES = [
  ['snake', 'Snake', 'Eat, grow, speed up. Do not touch the walls or your own tail.'],
  ['breakout', 'Breakout', 'Bounce the ball, smash every brick, catch the power-ups.'],
  ['stack', 'Stack', 'Drop each block on the last one. Miss and the tower shrinks.'],
  ['memory', 'Memory Match', 'Flip the pairs against the clock and chain combos.'],
  ['reaction', 'Reaction Test', 'Wait for green, then hit it. Five rounds, one average.'],
  ['tictactoe', 'Tic Tac Toe', 'Beat the AI on easy, or try to survive hard.'],
  ['2048', '2048', 'Slide and merge the tiles. Can you reach 2048?'],
  ['blocks', 'Blocks', 'Rotate falling pieces and clear lines before they stack up.'],
  ['flap', 'Flap', 'Tap to flap through the gaps without touching a pipe.'],
  ['mines', 'Mines', 'Clear the board without stepping on a mine. Fastest time wins.'],
  ['pong', 'Pong', 'The classic paddle duel, three lives against a speeding AI.'],
  ['simon', 'Simon', 'Watch the colours, then repeat the pattern.'],
  ['connect4', 'Connect Four', 'Four in a row against a computer that thinks ahead.'],
  ['runner', 'Runner', 'Jump cacti, duck birds, run as far as you can.'],
  ['asteroids', 'Asteroids', 'Spin, thrust and shoot rocks into smaller rocks.'],
  ['invaders', 'Invaders', 'Hold the line against waves of pixel aliens.']
];

const state = {
  side: 'A',
  cards: [],
  index: 0,
  trail: [],
  busy: false,
  loaded: false,
  signature: '',
  projectCards: []
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function $(id) {
  return document.getElementById(id);
}

function hash(text) {
  let h = 2166136261;
  const value = String(text);
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function colorFor(card) {
  return SHELL_COLORS[hash(card.id) % SHELL_COLORS.length];
}

function clip(text, max) {
  const value = String(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function escapeXML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

/* ---------- the window the current card sits in ---------- */

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

// Sites that refuse to be shown inside another page. Showing them would only
// give a grey error box, so they keep the plain title card instead.
const NO_FRAME = /(^|\.)(google\.com|youtube\.com|youtu\.be|facebook\.com|instagram\.com|x\.com|twitter\.com|linkedin\.com|discord\.com|reddit\.com|github\.com|gitlab\.com|notion\.so|figma\.com|canva\.com|wix\.com|wixsite\.com)$/i;

function canFrame(url) {
  const host = hostOf(url);
  return Boolean(host) && !NO_FRAME.test(host);
}

const FRAME_W = 1280;
const FRAME_H = 800;

function previewHTML(card) {
  if (card.image) {
    return `<img class="deck-window-shot" src="${escapeXML(card.image)}" alt="Screenshot of ${escapeXML(card.title)}" loading="lazy" decoding="async">`;
  }

  if (card.url && getSettings().livePreview !== false && canFrame(card.url)) {
    // A small live view of the site. It cannot be clicked or typed into, runs
    // sandboxed (the site keeps its own origin, so it still works), and does not tell the site where the visitor came from.
    return `<div class="deck-window-live" aria-hidden="true"><iframe class="deck-window-frame" src="${escapeXML(card.url)}" title="" tabindex="-1" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" width="${FRAME_W}" height="${FRAME_H}"></iframe></div>`;
  }

  return '';
}

function windowHTML(card, side) {
  const color = colorFor(card);
  const title = String(card.title || '').trim();
  const letter = escapeXML(Array.from(title)[0] || '·');
  const kind = card.id === 'loading' ? 'Loading' : card.id === 'problem' ? 'Problem' : side === 'B' ? 'Game' : 'Project';
  const address = card.url ? hostOf(card.url) : side === 'B' ? 'yohai.is-a.dev/games' : 'yohai.is-a.dev';
  const preview = previewHTML(card);

  return `
  <div class="deck-window${preview ? ' has-preview' : ''}" style="--card-color:${color}" role="presentation">
    <div class="deck-window-bar">
      <span class="deck-window-dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="deck-window-url" dir="ltr">${escapeXML(address || 'yohai.is-a.dev')}</span>
    </div>
    <div class="deck-window-body">
      ${preview}
      <span class="deck-window-kind">${kind}</span>
      <span class="deck-window-letter" aria-hidden="true">${letter}</span>
      <strong class="deck-window-title" dir="auto">${escapeXML(clip(title, 60))}</strong>
    </div>
  </div>`;
}

// The live view is drawn at desktop size and scaled down to fit the window.
let frameWatcher = null;

function fitPreview() {
  const live = document.querySelector('#tape .deck-window-live');
  const frame = live?.querySelector('iframe');
  if (!live || !frame) return;

  const scale = live.clientWidth / FRAME_W;
  if (scale > 0) frame.style.transform = `scale(${scale})`;

  if (!frameWatcher && 'ResizeObserver' in window) {
    frameWatcher = new ResizeObserver(() => fitPreview());
    frameWatcher.observe($('tape'));
  }
}

/* ---------- cards ---------- */

function projectCards() {
  return getCachedProjects().map((project) => ({
    id: String(project.id),
    title: project.title || 'Untitled project',
    text: project.description || '',
    url: /^https?:\/\//i.test(String(project.url || '').trim()) ? String(project.url).trim() : '',
    image: /^https?:\/\//i.test(String(project.image_url || '').trim()) ? String(project.image_url).trim() : ''
  }));
}

function gameCards() {
  return GAMES.map(([id, title, text]) => ({
    id: `game-${id}`,
    title,
    text,
    go: { page: 'games', label: 'Play it' }
  }));
}

function sideCards() {
  if (state.side === 'B') return gameCards();

  if (state.projectCards.length) return state.projectCards;

  return [{
    id: 'empty',
    title: 'Nothing here yet',
    text: 'New projects will show up here as soon as they are added.'
  }];
}

function renderCard() {
  const card = state.cards[state.index];
  if (!card) return;

  $('tape').innerHTML = windowHTML(card, state.side);
  fitPreview();
  $('card-name').textContent = card.title;
  $('card-desc').textContent = card.text;

  const open = $('card-open');
  const go = $('card-go');
  open.hidden = true;
  go.hidden = true;
  go.dataset.retry = '';

  if (card.url) {
    open.href = card.url;
    open.hidden = false;
    open.setAttribute('aria-label', `Open ${card.title} in a new tab`);
  } else if (card.go) {
    go.textContent = card.go.label;
    go.dataset.page = card.go.page;
    go.hidden = false;
  }

  $('card-shot').hidden = true;

  $('deck-counter').textContent = `Tape ${state.index + 1} of ${state.cards.length}`;
  $('deck-back').disabled = state.trail.length < 2 && state.index === 0;
  $('deck-next').disabled = state.cards.length < 2;

  document.querySelectorAll('#deck-tabs .spine').forEach((spine, i) => {
    const current = i === state.index;
    spine.classList.toggle('is-current', current);
    spine.setAttribute('aria-pressed', current ? 'true' : 'false');
  });
}

function renderShelf() {
  const shelf = $('deck-tabs');
  shelf.replaceChildren();

  state.cards.forEach((card, i) => {
    const item = document.createElement('li');
    const spine = document.createElement('button');
    spine.type = 'button';
    spine.className = 'spine';
    spine.style.setProperty('--spine', colorFor(card));
    spine.setAttribute('aria-label', `Tape ${i + 1}: ${card.title}`);

    const label = document.createElement('span');
    label.className = 'spine-label';
    label.textContent = clip(card.title, 13);
    label.dir = 'auto';

    spine.appendChild(label);
    spine.addEventListener('click', () => flipTo(i));
    item.appendChild(spine);
    shelf.appendChild(item);
  });
}

function showStatusCard(kind) {
  const failed = kind === 'failed';
  state.cards = [];

  $('tape').innerHTML = windowHTML(
    { id: failed ? 'problem' : 'loading', title: failed ? 'Jammed' : 'Rewinding' },
    state.side
  );
  $('card-name').textContent = failed ? 'The tape got stuck.' : 'Rewinding…';
  $('card-desc').textContent = failed
    ? 'The projects could not be loaded. Check your connection and try again.'
    : 'Getting the projects.';
  $('card-open').hidden = true;
  $('card-shot').hidden = true;

  const go = $('card-go');
  go.hidden = !failed;
  go.textContent = 'Try again';
  go.dataset.page = '';
  go.dataset.retry = failed ? '1' : '';

  $('deck-counter').textContent = failed ? 'No tapes' : 'Loading';
  $('deck-back').disabled = true;
  $('deck-next').disabled = true;
  $('deck-tabs').replaceChildren();
}

/* ---------- flipping, trail and addresses ---------- */

// The address stays short (#home). Which tape is showing lives in the history
// entry's state, so Back and Forward still step through tapes. Old links of the
// form #home/<id> still open the right tape (see hashId).
function addressFor() {
  return '#home';
}

function homeIsActive() {
  const page = $('page-home');
  return Boolean(page && !page.hidden);
}

function insert(swap) {
  const tape = $('tape');

  if (reduceMotion.matches || document.body.classList.contains('reduce-motion')) {
    swap();
    return;
  }

  state.busy = true;
  tape.classList.add('is-ejecting');

  window.setTimeout(() => {
    swap();
    tape.classList.remove('is-ejecting');
    tape.classList.add('is-inserting');
    window.setTimeout(() => {
      tape.classList.remove('is-inserting');
      state.busy = false;
    }, 340);
  }, 120);
}

function flipTo(index, { push = true } = {}) {
  if (state.busy || !state.cards.length) return;

  const target = Math.max(0, Math.min(state.cards.length - 1, index));
  if (target === state.index && state.trail.length) return;

  insert(() => {
    state.index = target;
    if (push) {
      state.trail.push(target);
      history.pushState({ card: state.cards[target].id }, '', addressFor(state.cards[target]));
    }
    renderCard();
  });
}

function flipNext() {
  flipTo(state.index + 1 >= state.cards.length ? 0 : state.index + 1);
}

function flipBack() {
  if (state.trail.length > 1) {
    history.back();
    return;
  }
  if (state.index > 0) flipTo(state.index - 1);
}

function findInAnySide(id) {
  const projectIndex = state.projectCards.findIndex((card) => card.id === id);
  if (projectIndex >= 0) return { side: 'A', index: projectIndex };

  const gameIndex = gameCards().findIndex((card) => card.id === id);
  if (gameIndex >= 0) return { side: 'B', index: gameIndex };

  return null;
}

function hashId() {
  const match = /^#home\/(.+)$/.exec(window.location.hash);
  return match ? decodeURIComponent(match[1]) : null;
}

function setSide(side, { index = 0, push = true } = {}) {
  state.side = side;
  state.cards = sideCards();
  state.index = Math.max(0, Math.min(state.cards.length - 1, index));

  $('side-a').setAttribute('aria-pressed', side === 'A' ? 'true' : 'false');
  $('side-b').setAttribute('aria-pressed', side === 'B' ? 'true' : 'false');

  renderShelf();

  if (push) {
    state.trail.push(state.index);
    history.pushState({ card: state.cards[state.index].id }, '', addressFor(state.cards[state.index]));
  }

  renderCard();
}

function chooseSide(side) {
  if (!state.loaded || state.busy || side === state.side) return;
  insert(() => setSide(side));
}

function onPopState(event) {
  if (!homeIsActive() || !state.loaded) return;

  const id = event?.state?.card ?? hashId();
  const found = id ? findInAnySide(id) : null;

  if (!found) {
    if (state.trail.length > 1) state.trail.pop();
    return;
  }

  if (state.trail[state.trail.length - 2] === found.index && state.side === found.side) {
    state.trail.pop();
  } else {
    state.trail.push(found.index);
  }

  insert(() => {
    if (found.side !== state.side) {
      setSide(found.side, { index: found.index, push: false });
    } else {
      state.index = found.index;
      renderCard();
    }
  });
}

function buildDeck() {
  const projects = projectCards();
  const signature = JSON.stringify(projects.map((card) => [card.id, card.title, card.text, card.url, card.image]));

  // Nothing changed (for example after an admin save elsewhere): leave the visitor where they are.
  if (state.loaded && signature === state.signature) return;

  const firstBuild = !state.loaded;
  const currentId = state.cards[state.index]?.id;

  state.projectCards = projects;
  state.signature = signature;
  state.loaded = true;
  state.busy = false;

  if (firstBuild) {
    const id = hashId();
    const found = id ? findInAnySide(id) : null;

    state.trail = [];
    setSide(found ? found.side : 'A', { index: found ? found.index : 0, push: false });
    state.trail = [state.index];

    if (homeIsActive()) {
      history.replaceState({ card: state.cards[state.index].id }, '', addressFor(state.cards[state.index]));
    }
    return;
  }

  // Later reload of the data: keep the visitor on their tape when it still exists.
  state.cards = sideCards();
  const same = state.cards.findIndex((card) => card.id === currentId);
  state.index = same >= 0 ? same : 0;
  state.trail = [state.index];
  renderShelf();
  renderCard();
}

/* ---------- input ---------- */

function initializeSwipe() {
  const stage = $('deck');
  let startX = null;
  let startY = null;

  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    startX = event.clientX;
    startY = event.clientY;
  });

  stage.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = null;
    startY = null;

    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) flipNext();
      else flipBack();
    }
  });

  stage.addEventListener('pointercancel', () => {
    startX = null;
    startY = null;
  });
}

export function initializeHome() {
  if (!$('deck')) return;

  $('deck-next').addEventListener('click', flipNext);
  $('deck-back').addEventListener('click', flipBack);
  $('side-a').addEventListener('click', () => chooseSide('A'));
  $('side-b').addEventListener('click', () => chooseSide('B'));

  $('card-go').addEventListener('click', (event) => {
    const { page, retry } = event.currentTarget.dataset;
    if (retry) {
      showStatusCard('loading');
      loadProjects();
    } else if (page) {
      history.replaceState(null, '', `#${page}`);
      navigateTo(page);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!homeIsActive() || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      flipNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      flipBack();
    }
  });

  window.addEventListener('popstate', onPopState);
  let previewWas = getSettings().livePreview;
  window.addEventListener('settings:changed', (event) => {
    if (event.detail.livePreview === previewWas) return;
    previewWas = event.detail.livePreview;
    renderCard();
  });
  window.addEventListener('projects:loaded', buildDeck);
  window.addEventListener('projects:failed', () => {
    if (!state.loaded) showStatusCard('failed');
  });

  initializeSwipe();
  showStatusCard('loading');
}
