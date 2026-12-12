/**
 * Yohai Is a Dev
 * Arcade, part two (1 of 3): 2048, Blocks, Flap, Mines.
 * Each game gets the shared kit from games.js (stage, sound, particles, input).
 */

export function gamesA(k) {
  const { C, node, rand, clamp, beep, burst, stepParticles, drawParticles, runLoop, onKeys, onSwipe, buildStage, roundRect, trackKeys, pad } = k;

  /* =========================================
     2048
  ========================================= */

  function start2048(container) {
    const N = 4;
    const S = 110;
    const W = N * S;
    const st = buildStage(container, { id: '2048', w: W, h: W });
    const { ctx } = st;
    const TILE = {
      2: ['#edf2f7', '#0b1208'], 4: ['#e4ecb4', '#0b1208'], 8: ['#e9c477', '#0b1208'], 16: ['#e8a86f', '#0b1208'],
      32: ['#e98c78', '#0b1208'], 64: ['#e8707a', '#0b1208'], 128: ['#c5f36b', '#0b1208'], 256: ['#a6ec80', '#0b1208'],
      512: ['#7fd9b0', '#0b1208'], 1024: ['#8ca8c5', '#0b1208'], 2048: ['#b1a4d8', '#0b1208']
    };
    let grid; let score; let over; let won; let pops; let keepGoing;

    const empty = () => Array.from({ length: N }, () => Array(N).fill(0));

    function addTile() {
      const free = [];
      for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) if (!grid[r][c]) free.push([r, c]);
      if (!free.length) return;
      const [r, c] = free[Math.floor(Math.random() * free.length)];
      grid[r][c] = Math.random() < 0.9 ? 2 : 4;
      pops[r * N + c] = 1;
    }

    function reset() {
      grid = empty(); score = 0; over = false; won = false; keepGoing = false; pops = {};
      addTile(); addTile();
      st.setScore(0);
    }

    function squash(line) {
      const t = line.filter(Boolean);
      let gain = 0;
      const merged = [];
      for (let i = 0; i < t.length - 1; i += 1) {
        if (t[i] === t[i + 1]) { t[i] *= 2; gain += t[i]; merged.push(i); t.splice(i + 1, 1); }
      }
      while (t.length < N) t.push(0);
      return { line: t, gain, merged };
    }

    const canMove = () => {
      for (let r = 0; r < N; r += 1) {
        for (let c = 0; c < N; c += 1) {
          if (!grid[r][c]) return true;
          if (c < N - 1 && grid[r][c] === grid[r][c + 1]) return true;
          if (r < N - 1 && grid[r][c] === grid[r + 1][c]) return true;
        }
      }
      return false;
    };

    function move(dir) {
      if (over || st.overlayOpen()) return;
      let moved = false;
      let gain = 0;
      const at = (i, j) => (dir === 'left' ? [i, j] : dir === 'right' ? [i, N - 1 - j] : dir === 'up' ? [j, i] : [N - 1 - j, i]);
      for (let i = 0; i < N; i += 1) {
        const line = [];
        for (let j = 0; j < N; j += 1) { const [r, c] = at(i, j); line.push(grid[r][c]); }
        const res = squash(line);
        gain += res.gain;
        for (let j = 0; j < N; j += 1) {
          const [r, c] = at(i, j);
          if (grid[r][c] !== res.line[j]) moved = true;
          grid[r][c] = res.line[j];
        }
        res.merged.forEach((j) => { const [r, c] = at(i, j); pops[r * N + c] = 1; });
      }
      if (!moved) return;
      score += gain;
      st.setScore(score);
      beep(gain ? 440 + Math.min(gain, 512) : 300, 0.06, 'triangle', 0.05, gain ? 160 : 40);
      addTile();
      const max = Math.max(...grid.flat());
      if (max >= 2048 && !won && !keepGoing) {
        won = true;
        st.submit(score);
        beep(880, 0.4, 'triangle', 0.06, 400);
        st.showOverlay({ title: '2048!', text: `You made the 2048 tile with ${score} points. Keep going?`, button: 'Keep going', onClick: () => { keepGoing = true; } });
      } else if (!canMove()) {
        over = true;
        const best = st.submit(score);
        beep(160, 0.5, 'sawtooth', 0.06, -100);
        st.showOverlay({ title: best && score ? 'New best!' : 'No moves left', text: `Score ${score}. Biggest tile ${max}.`, button: 'Play again', onClick: reset });
      }
    }

    function draw() {
      ctx.fillStyle = C.lacquer; ctx.fillRect(0, 0, W, W);
      for (let r = 0; r < N; r += 1) {
        for (let c = 0; c < N; c += 1) {
          ctx.fillStyle = C.lacquer2;
          roundRect(ctx, c * S + 6, r * S + 6, S - 12, S - 12, 12); ctx.fill();
        }
      }
      for (let r = 0; r < N; r += 1) {
        for (let c = 0; c < N; c += 1) {
          const v = grid[r][c];
          if (!v) continue;
          const key = r * N + c;
          const pop = pops[key] || 0;
          const grow = 1 + Math.sin(pop * Math.PI) * 0.14;
          const [bg, fg] = TILE[v] || ['#edf2f7', '#0b1208'];
          const size = (S - 12) * grow;
          const x = c * S + S / 2 - size / 2;
          const y = r * S + S / 2 - size / 2;
          ctx.fillStyle = bg; roundRect(ctx, x, y, size, size, 12); ctx.fill();
          ctx.fillStyle = fg;
          ctx.font = `800 ${v < 100 ? 44 : v < 1000 ? 36 : 28}px "Space Grotesk", Inter, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(v), c * S + S / 2, r * S + S / 2 + 2);
        }
      }
    }

    reset();
    const stopLoop = runLoop((dt) => {
      Object.keys(pops).forEach((key) => { pops[key] -= dt * 4; if (pops[key] <= 0) delete pops[key]; });
      draw();
    });
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down' };
    const stopKeys = onKeys((e) => { if (map[e.key]) move(map[e.key]); });
    const stopSwipe = onSwipe(st.canvas, move);
    const stopPad = pad(st.root, [
      { label: '←', down: () => move('left') }, { label: '↑', down: () => move('up') },
      { label: '↓', down: () => move('down') }, { label: '→', down: () => move('right') }
    ]);
    st.showOverlay({ title: '2048', text: 'Slide the tiles with arrow keys, WASD or a swipe. Equal tiles merge.', button: 'Start', onClick: () => {} });
    return () => { stopLoop(); stopKeys(); stopSwipe(); stopPad(); };
  }

  /* =========================================
     BLOCKS (falling blocks)
  ========================================= */

  const PIECES = {
    I: { c: '#8ca8c5', m: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]] },
    O: { c: '#e9c477', m: [[1, 1], [1, 1]] },
    T: { c: '#b1a4d8', m: [[0, 1, 0], [1, 1, 1], [0, 0, 0]] },
    S: { c: '#7fd9b0', m: [[0, 1, 1], [1, 1, 0], [0, 0, 0]] },
    Z: { c: '#e8707a', m: [[1, 1, 0], [0, 1, 1], [0, 0, 0]] },
    J: { c: '#c5f36b', m: [[1, 0, 0], [1, 1, 1], [0, 0, 0]] },
    L: { c: '#e8a86f', m: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] }
  };

  function startBlocks(container) {
    const COLS = 10;
    const ROWS = 20;
    const Z = 28;
    const W = COLS * Z + 110;
    const H = ROWS * Z;
    const st = buildStage(container, { id: 'blocks', w: W, h: H });
    const { ctx } = st;
    let board; let cur; let next; let bag; let score; let lines; let level; let alive; let running; let acc; let flash; let t = 0;
    const parts = [];

    const rotate = (m) => m[0].map((_, i) => m.map((row) => row[i]).reverse());
    const refill = () => { bag = Object.keys(PIECES).sort(() => Math.random() - 0.5); };
    const take = () => { if (!bag.length) refill(); const name = bag.pop(); return { name, m: PIECES[name].m.map((r) => r.slice()), x: 0, y: 0 }; };

    function fits(p, m = p.m, x = p.x, y = p.y) {
      for (let r = 0; r < m.length; r += 1) {
        for (let c = 0; c < m[r].length; c += 1) {
          if (!m[r][c]) continue;
          const bx = x + c; const by = y + r;
          if (bx < 0 || bx >= COLS || by >= ROWS) return false;
          if (by >= 0 && board[by][bx]) return false;
        }
      }
      return true;
    }

    function spawn() {
      cur = next || take();
      next = take();
      cur.x = Math.floor((COLS - cur.m[0].length) / 2);
      cur.y = cur.name === 'I' ? -1 : 0;
      if (!fits(cur)) gameOver();
    }

    function reset() {
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      bag = []; next = null; score = 0; lines = 0; level = 1; alive = true; running = false; acc = 0; flash = [];
      spawn();
      st.setScore(0);
    }

    function gameOver() {
      alive = false; running = false;
      const best = st.submit(score);
      beep(150, 0.5, 'sawtooth', 0.06, -90);
      st.showOverlay({ title: best && score ? 'New best!' : 'Stacked out', text: `${score} points, ${lines} lines, level ${level}.`, button: 'Play again', onClick: () => { reset(); running = true; } });
    }

    function lock() {
      cur.m.forEach((row, r) => row.forEach((v, c) => {
        if (v && cur.y + r >= 0) board[cur.y + r][cur.x + c] = PIECES[cur.name].c;
      }));
      const full = [];
      board.forEach((row, r) => { if (row.every(Boolean)) full.push(r); });
      if (full.length) {
        full.forEach((r) => { flash.push({ r, t: 0.18 }); for (let c = 0; c < COLS; c += 1) burst(parts, c * Z + Z / 2, r * Z + Z / 2, board[r][c], 1, 150); });
        board = board.filter((row) => !row.every(Boolean));
        while (board.length < ROWS) board.unshift(Array(COLS).fill(null));
        lines += full.length;
        score += [0, 100, 300, 500, 800][full.length] * level;
        level = 1 + Math.floor(lines / 10);
        beep(520 + full.length * 120, 0.18, 'square', 0.05, 300);
        st.setScore(score);
      } else {
        beep(200, 0.05, 'square', 0.04);
      }
      spawn();
    }

    function shift(dx) { if (fits(cur, cur.m, cur.x + dx, cur.y)) { cur.x += dx; beep(300, 0.025, 'square', 0.02); } }
    function drop() { if (fits(cur, cur.m, cur.x, cur.y + 1)) { cur.y += 1; return true; } lock(); return false; }
    function spin() {
      const m = rotate(cur.m);
      for (const dx of [0, -1, 1, -2, 2]) {
        if (fits(cur, m, cur.x + dx, cur.y)) { cur.m = m; cur.x += dx; beep(420, 0.04, 'triangle', 0.03); return; }
      }
    }
    function hardDrop() {
      let n = 0;
      while (fits(cur, cur.m, cur.x, cur.y + 1)) { cur.y += 1; n += 1; }
      score += n * 2; st.setScore(score);
      lock();
    }

    const act = (a) => {
      if (!alive) return;
      if (!running) { running = true; st.hideOverlay(); }
      if (a === 'left') shift(-1);
      else if (a === 'right') shift(1);
      else if (a === 'down') { if (drop()) { score += 1; st.setScore(score); } }
      else if (a === 'up') spin();
      else if (a === 'drop') hardDrop();
    };

    function cell(x, y, color, size = Z) {
      ctx.fillStyle = color; ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x + 1, y + 1, size - 2, 4);
    }

    function draw() {
      ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.lacquer; ctx.fillRect(0, 0, COLS * Z, H);
      ctx.strokeStyle = 'rgba(190,207,226,.06)'; ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c += 1) { ctx.beginPath(); ctx.moveTo(c * Z, 0); ctx.lineTo(c * Z, H); ctx.stroke(); }
      for (let r = 1; r < ROWS; r += 1) { ctx.beginPath(); ctx.moveTo(0, r * Z); ctx.lineTo(COLS * Z, r * Z); ctx.stroke(); }
      board.forEach((row, r) => row.forEach((v, c) => { if (v) cell(c * Z, r * Z, v); }));
      if (alive) {
        let gy = cur.y;
        while (fits(cur, cur.m, cur.x, gy + 1)) gy += 1;
        cur.m.forEach((row, r) => row.forEach((v, c) => {
          if (!v) return;
          ctx.strokeStyle = PIECES[cur.name].c; ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
          ctx.strokeRect((cur.x + c) * Z + 2, (gy + r) * Z + 2, Z - 4, Z - 4);
          ctx.globalAlpha = 1;
          if (cur.y + r >= 0) cell((cur.x + c) * Z, (cur.y + r) * Z, PIECES[cur.name].c);
        }));
      }
      flash.forEach((f) => { ctx.fillStyle = `rgba(237,242,247,${f.t * 4})`; ctx.fillRect(0, f.r * Z, COLS * Z, Z); });
      drawParticles(ctx, parts);
      // side panel
      const px = COLS * Z + 12;
      ctx.fillStyle = C.paper; ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('NEXT', px, 22);
      const nm = next.m; const ns = 20;
      nm.forEach((row, r) => row.forEach((v, c) => { if (v) cell(px + c * ns, 34 + r * ns, PIECES[next.name].c, ns); }));
      ctx.fillText('LEVEL', px, 150); ctx.fillText(String(level), px, 172);
      ctx.fillText('LINES', px, 210); ctx.fillText(String(lines), px, 232);
    }

    reset();
    const stopLoop = runLoop((dt) => {
      t += dt;
      stepParticles(parts, dt);
      flash = flash.filter((f) => { f.t -= dt; return f.t > 0; });
      if (running && alive) {
        acc += dt;
        const interval = Math.max(0.07, 0.8 * Math.pow(0.85, level - 1));
        while (acc >= interval && alive) { acc -= interval; drop(); }
      }
      draw();
    });
    const keyMap = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'up', ' ': 'drop', a: 'left', d: 'right', s: 'down', w: 'up', x: 'up' };
    const stopKeys = onKeys((e) => {
      const a = keyMap[e.key];
      if (!a) return;
      if (a === 'drop' && !running && alive) { act('drop'); return; }
      if (st.overlayOpen() && !running) return;
      act(a);
    });
    const stopSwipe = onSwipe(st.canvas, (d) => act(d));
    const stopPad = pad(st.root, [
      { label: '←', down: () => act('left') }, { label: '↻', down: () => act('up') },
      { label: '↓', down: () => act('down') }, { label: '→', down: () => act('right') }, { label: '⤓', down: () => act('drop') }
    ]);
    st.showOverlay({ title: 'Blocks', text: 'Arrows move and turn, down speeds up, space drops. Clear lines to level up.', button: 'Start', onClick: () => { running = true; } });
    return () => { stopLoop(); stopKeys(); stopSwipe(); stopPad(); };
  }

  /* =========================================
     FLAP
  ========================================= */

  function startFlap(container) {
    const W = 360;
    const H = 540;
    const st = buildStage(container, { id: 'flap', w: W, h: H });
    const { ctx } = st;
    const GROUND = 70;
    const GAP = 150;
    let bird; let pipes; let score; let state; let spawnIn; let scroll = 0; let shake = 0;
    const parts = [];

    function reset() {
      bird = { x: 90, y: H / 2 - 30, vy: 0, rot: 0 };
      pipes = []; score = 0; state = 'ready'; spawnIn = 0.6;
      st.setScore(0);
    }

    function flap() {
      if (state === 'dead') return;
      if (st.overlayOpen()) return;
      if (state === 'ready') state = 'play';
      bird.vy = -310;
      beep(620, 0.07, 'triangle', 0.04, 260);
      burst(parts, bird.x - 10, bird.y + 6, C.paper, 3, 60);
    }

    function die() {
      state = 'dead'; shake = 0.3;
      beep(170, 0.4, 'sawtooth', 0.07, -110);
      burst(parts, bird.x, bird.y, C.yellow, 16, 200);
      const best = st.submit(score);
      window.setTimeout(() => {
        if (state !== 'dead') return;
        st.showOverlay({ title: best && score ? 'New best!' : 'Crashed', text: `You passed ${score} ${score === 1 ? 'pipe' : 'pipes'}.`, button: 'Play again', onClick: () => { reset(); } });
      }, 450);
    }

    function update(dt) {
      stepParticles(parts, dt);
      shake = Math.max(0, shake - dt);
      scroll = (scroll + dt * (state === 'dead' ? 0 : 120)) % 40;
      if (state === 'ready') { bird.y = H / 2 - 30 + Math.sin(performance.now() / 220) * 8; return; }
      bird.vy += 900 * dt;
      bird.y += bird.vy * dt;
      bird.rot = clamp(bird.vy / 500, -0.5, 1.2);
      if (state !== 'play') { if (bird.y > H - GROUND - 10) { bird.y = H - GROUND - 10; bird.vy = 0; } return; }
      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawnIn = 1.45;
        pipes.push({ x: W + 30, gap: rand(120, H - GROUND - GAP - 70), passed: false });
      }
      pipes.forEach((p) => { p.x -= 130 * dt; });
      pipes = pipes.filter((p) => p.x > -70);
      pipes.forEach((p) => {
        if (!p.passed && p.x + 50 < bird.x) {
          p.passed = true; score += 1; st.setScore(score);
          beep(780, 0.07, 'square', 0.04, 200);
        }
        const hitX = bird.x + 12 > p.x && bird.x - 12 < p.x + 52;
        if (hitX && (bird.y - 10 < p.gap || bird.y + 10 > p.gap + GAP)) die();
      });
      if (bird.y + 12 > H - GROUND || bird.y < -20) die();
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-4, 4) * shake * 4, rand(-4, 4) * shake * 4);
      ctx.fillStyle = '#10202e'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#16293a';
      for (let i = 0; i < 5; i += 1) ctx.fillRect(i * 80 - ((scroll * 0.4) % 80), H - GROUND - 60 - (i % 3) * 18, 56, 60 + (i % 3) * 18);
      pipes.forEach((p) => {
        ctx.fillStyle = C.green; ctx.fillRect(p.x, 0, 52, p.gap); ctx.fillRect(p.x, p.gap + GAP, 52, H);
        ctx.fillStyle = '#5bb98f'; ctx.fillRect(p.x - 4, p.gap - 18, 60, 18); ctx.fillRect(p.x - 4, p.gap + GAP, 60, 18);
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(p.x + 40, 0, 12, p.gap); ctx.fillRect(p.x + 40, p.gap + GAP, 12, H);
      });
      ctx.fillStyle = C.lacquer2; ctx.fillRect(0, H - GROUND, W, GROUND);
      ctx.fillStyle = C.yellow; ctx.fillRect(0, H - GROUND, W, 6);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      for (let x = -scroll; x < W; x += 40) ctx.fillRect(x, H - GROUND + 6, 20, 10);
      ctx.save();
      ctx.translate(bird.x, bird.y); ctx.rotate(bird.rot);
      ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.orange; ctx.beginPath(); ctx.ellipse(-4, 4, 8, 5, -0.4 + Math.sin(performance.now() / 60) * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(6, -5, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(8, -5, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.pink; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(22, 3); ctx.lineTo(12, 7); ctx.fill();
      ctx.restore();
      drawParticles(ctx, parts);
      if (state === 'ready' && !st.overlayOpen()) {
        ctx.fillStyle = C.paper; ctx.font = '700 18px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Tap, click or press space', W / 2, H / 2 + 70);
      }
      ctx.restore();
    }

    reset();
    const stopLoop = runLoop((dt) => { update(dt); draw(); });
    const stopKeys = onKeys((e) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') flap(); });
    const click = (e) => { e.preventDefault(); flap(); };
    st.canvas.addEventListener('pointerdown', click);
    const stopPad = pad(st.root, [{ label: 'Flap', down: flap }]);
    st.showOverlay({ title: 'Flap', text: 'Tap, click or press space to flap. Fly through the gaps.', button: 'Start', onClick: () => {} });
    return () => { stopLoop(); stopKeys(); stopPad(); st.canvas.removeEventListener('pointerdown', click); };
  }

  /* =========================================
     MINES
  ========================================= */

  function startMines(container) {
    const N = 10;
    const MINES = 14;
    const st = buildStage(container, { id: 'mines', w: 0, h: 0, lowerBetter: true, unit: 's', canvas: false });
    const board = node('div', 'mw-board');
    board.style.setProperty('--n', N);
    const bar = node('div', 'mw-bar');
    const flagBtn = node('button', 'btn btn-secondary mw-mode', 'Mode: dig');
    flagBtn.type = 'button';
    const left = node('span', 'mw-left', '');
    bar.append(left, flagBtn);
    st.frame.prepend(board);
    st.root.insertBefore(bar, st.frame);

    let cells; let first; let alive; let flags; let opened; let started; let timer; let seconds; let flagMode = false;
    const idx = (r, c) => r * N + c;
    const around = (r, c) => {
      const out = [];
      for (let dr = -1; dr <= 1; dr += 1) for (let dc = -1; dc <= 1; dc += 1) {
        const nr = r + dr; const nc = c + dc;
        if ((dr || dc) && nr >= 0 && nc >= 0 && nr < N && nc < N) out.push([nr, nc]);
      }
      return out;
    };

    function build() {
      board.replaceChildren();
      cells = [];
      for (let r = 0; r < N; r += 1) {
        for (let c = 0; c < N; c += 1) {
          const el = node('button', 'mw-cell');
          el.type = 'button';
          el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, hidden`);
          el.addEventListener('click', () => (flagMode ? toggleFlag(r, c) : open(r, c)));
          el.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleFlag(r, c); });
          let press = 0;
          el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') press = window.setTimeout(() => { press = -1; toggleFlag(r, c); }, 450); });
          const cancel = () => window.clearTimeout(press);
          el.addEventListener('pointerup', cancel); el.addEventListener('pointerleave', cancel);
          el.addEventListener('click', (e) => { if (press === -1) { e.stopImmediatePropagation(); press = 0; } }, true);
          board.appendChild(el);
          cells.push({ el, mine: false, n: 0, open: false, flag: false });
        }
      }
    }

    function reset() {
      window.clearInterval(timer);
      first = true; alive = true; flags = 0; opened = 0; started = false; seconds = 0;
      build();
      st.setText('Time 0s');
      left.textContent = `${MINES} mines left`;
    }

    function plant(sr, sc) {
      const safe = new Set([idx(sr, sc), ...around(sr, sc).map(([r, c]) => idx(r, c))]);
      let placed = 0;
      while (placed < MINES) {
        const i = Math.floor(Math.random() * N * N);
        if (cells[i].mine || safe.has(i)) continue;
        cells[i].mine = true; placed += 1;
      }
      cells.forEach((cell, i) => {
        const r = Math.floor(i / N); const c = i % N;
        cell.n = around(r, c).filter(([nr, nc]) => cells[idx(nr, nc)].mine).length;
      });
    }

    function paint(cell, r, c) {
      const el = cell.el;
      el.className = 'mw-cell';
      el.textContent = '';
      if (cell.open) {
        el.classList.add('is-open');
        el.disabled = true;
        if (cell.mine) { el.classList.add('is-mine'); el.textContent = '✹'; el.setAttribute('aria-label', 'Mine'); }
        else if (cell.n) { el.textContent = String(cell.n); el.classList.add(`n${cell.n}`); el.setAttribute('aria-label', `${cell.n} mines nearby`); }
        else el.setAttribute('aria-label', 'Empty');
      } else if (cell.flag) {
        el.classList.add('is-flag'); el.textContent = '⚑'; el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, flagged`);
      } else {
        el.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, hidden`);
      }
    }

    function startClock() {
      if (started) return;
      started = true;
      timer = window.setInterval(() => { seconds += 1; st.setText(`Time ${seconds}s`); }, 1000);
    }

    function reveal(r, c) {
      const stack = [[r, c]];
      while (stack.length) {
        const [cr, cc] = stack.pop();
        const cell = cells[idx(cr, cc)];
        if (cell.open || cell.flag) continue;
        cell.open = true; opened += 1;
        paint(cell, cr, cc);
        if (!cell.n && !cell.mine) around(cr, cc).forEach((p) => stack.push(p));
      }
    }

    function lose(r, c) {
      alive = false; window.clearInterval(timer);
      cells.forEach((cell, i) => { if (cell.mine) { cell.flag = false; cell.open = true; paint(cell, Math.floor(i / N), i % N); } });
      cells[idx(r, c)].el.classList.add('is-boom');
      beep(120, 0.5, 'sawtooth', 0.08, -80);
      st.showOverlay({ title: 'Boom', text: 'You hit a mine.', button: 'Try again', onClick: reset });
    }

    function win() {
      alive = false; window.clearInterval(timer);
      const best = st.submit(seconds);
      beep(660, 0.3, 'triangle', 0.06, 400);
      st.showOverlay({ title: best ? 'New best!' : 'Cleared', text: `Board cleared in ${seconds} seconds.`, button: 'Play again', onClick: reset });
    }

    function open(r, c) {
      if (!alive || st.overlayOpen()) return;
      const cell = cells[idx(r, c)];
      if (cell.flag) return;
      if (cell.open) { // chord: open neighbours if flags match
        if (cell.n && around(r, c).filter(([a, b]) => cells[idx(a, b)].flag).length === cell.n) {
          around(r, c).forEach(([a, b]) => { const nb = cells[idx(a, b)]; if (!nb.flag && !nb.open) { if (nb.mine) lose(a, b); else reveal(a, b); } });
        }
      } else {
        if (first) { plant(r, c); first = false; startClock(); }
        if (cell.mine) { lose(r, c); return; }
        reveal(r, c);
        beep(360 + Math.min(cell.n, 4) * 60, 0.04, 'triangle', 0.03);
      }
      if (alive && opened === N * N - MINES) win();
    }

    function toggleFlag(r, c) {
      if (!alive || st.overlayOpen()) return;
      const cell = cells[idx(r, c)];
      if (cell.open) return;
      cell.flag = !cell.flag;
      flags += cell.flag ? 1 : -1;
      paint(cell, r, c);
      left.textContent = `${MINES - flags} mines left`;
      beep(cell.flag ? 520 : 400, 0.04, 'square', 0.03);
    }

    flagBtn.addEventListener('click', () => {
      flagMode = !flagMode;
      flagBtn.textContent = flagMode ? 'Mode: flag' : 'Mode: dig';
      flagBtn.setAttribute('aria-pressed', flagMode ? 'true' : 'false');
    });

    reset();
    st.showOverlay({ title: 'Mines', text: 'Click to dig, right click or long press to flag. Numbers count the mines next to a square. Click a number to dig around it once its flags match.', button: 'Start', onClick: () => {} });
    return () => { window.clearInterval(timer); };
  }

  const art = (inner) => `<svg viewBox="0 0 160 100" aria-hidden="true">${inner}</svg>`;

  return [
    {
      id: '2048', title: '2048', text: 'Slide and merge tiles up to 2048 and beyond.', color: C.pink, start: start2048,
      art: art('<rect x="26" y="14" width="50" height="34" rx="6" fill="#edf2f7"/><text x="51" y="38" text-anchor="middle" font-size="20" font-weight="800" fill="#0b1208">2</text><rect x="84" y="14" width="50" height="34" rx="6" fill="#e9c477"/><text x="109" y="38" text-anchor="middle" font-size="20" font-weight="800" fill="#0b1208">8</text><rect x="26" y="54" width="50" height="34" rx="6" fill="#7fd9b0"/><text x="51" y="78" text-anchor="middle" font-size="18" font-weight="800" fill="#0b1208">512</text><rect x="84" y="54" width="50" height="34" rx="6" fill="#c5f36b"/><text x="109" y="78" text-anchor="middle" font-size="18" font-weight="800" fill="#0b1208">128</text>')
    },
    {
      id: 'blocks', title: 'Blocks', text: 'Rotate and drop falling pieces. Clear the lines.', color: C.sky, start: startBlocks,
      art: art('<rect x="58" y="12" width="20" height="20" fill="#b1a4d8"/><rect x="78" y="12" width="20" height="20" fill="#b1a4d8"/><rect x="98" y="12" width="20" height="20" fill="#b1a4d8"/><rect x="78" y="-8" width="20" height="20" fill="#b1a4d8"/><rect x="38" y="56" width="20" height="20" fill="#e9c477"/><rect x="58" y="56" width="20" height="20" fill="#e9c477"/><rect x="38" y="76" width="20" height="20" fill="#e9c477"/><rect x="58" y="76" width="20" height="20" fill="#e9c477"/><rect x="78" y="76" width="20" height="20" fill="#7fd9b0"/><rect x="98" y="76" width="20" height="20" fill="#7fd9b0"/><rect x="98" y="56" width="20" height="20" fill="#7fd9b0"/><rect x="118" y="76" width="20" height="20" fill="#e8707a"/>')
    },
    {
      id: 'flap', title: 'Flap', text: 'Tap to flap through the gaps. Do not touch a pipe.', color: C.yellow, start: startFlap,
      art: art('<rect x="100" y="0" width="26" height="36" fill="#7fd9b0"/><rect x="96" y="30" width="34" height="10" fill="#5bb98f"/><rect x="100" y="66" width="26" height="40" fill="#7fd9b0"/><rect x="96" y="62" width="34" height="10" fill="#5bb98f"/><circle cx="56" cy="50" r="16" fill="#c5f36b"/><circle cx="62" cy="45" r="5" fill="#edf2f7"/><circle cx="64" cy="45" r="2.4" fill="#0b1208"/><path d="M70 50l12 4-12 4z" fill="#b1a4d8"/><ellipse cx="50" cy="56" rx="8" ry="5" fill="#e9c477"/>')
    },
    {
      id: 'mines', title: 'Mines', text: 'Find every mine without touching one.', color: C.orange, start: startMines, unit: 's', lower: true,
      art: art('<g fill="#0b1208"><rect x="30" y="14" width="28" height="28" rx="4" opacity=".25"/><rect x="62" y="14" width="28" height="28" rx="4" opacity=".25"/><rect x="94" y="14" width="28" height="28" rx="4" opacity=".6"/><rect x="30" y="46" width="28" height="28" rx="4" opacity=".6"/><rect x="62" y="46" width="28" height="28" rx="4" opacity=".25"/><rect x="94" y="46" width="28" height="28" rx="4" opacity=".6"/></g><text x="76" y="35" text-anchor="middle" font-size="18" font-weight="800" fill="#0b1208">1</text><text x="44" y="67" text-anchor="middle" font-size="18" font-weight="800" fill="#0b1208">2</text><path d="M104 20v16M112 28H96M98 22l12 12M110 22L98 34" stroke="#e8707a" stroke-width="3" stroke-linecap="round" transform="translate(0 0)"/><path d="M108 54v14M104 54l-6 5 6 5" fill="none" stroke="#c5f36b" stroke-width="3" stroke-linecap="round"/>')
    }
  ];
}
