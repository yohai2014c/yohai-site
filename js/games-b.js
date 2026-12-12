/**
 * Yohai Is a Dev
 * Arcade, part two (2 of 3): Pong, Simon, Connect Four, Runner.
 */

export function gamesB(k) {
  const { C, node, rand, clamp, beep, burst, stepParticles, drawParticles, runLoop, onKeys, buildStage, roundRect, trackKeys, pad } = k;
  const art = (inner) => `<svg viewBox="0 0 160 100" aria-hidden="true">${inner}</svg>`;

  /* =========================================
     PONG
  ========================================= */

  function startPong(container) {
    const W = 600;
    const H = 400;
    const PH = 76;
    const st = buildStage(container, { id: 'pong', w: W, h: H });
    const { ctx } = st;
    let me; let ai; let ball; let score; let lives; let running; let serve; let shake = 0;
    const parts = [];
    const keys = trackKeys();
    let pointerY = null;

    function launch(dir) {
      const a = rand(-0.5, 0.5);
      const sp = 300 + score * 12;
      ball = { x: W / 2, y: H / 2, vx: Math.cos(a) * sp * dir, vy: Math.sin(a) * sp, trail: [] };
    }

    function reset() {
      me = { y: H / 2 }; ai = { y: H / 2 };
      score = 0; lives = 3; running = false; serve = 0.6;
      launch(1);
      st.setScore(0);
    }

    function end() {
      running = false;
      const best = st.submit(score);
      beep(150, 0.5, 'sawtooth', 0.07, -100);
      st.showOverlay({ title: best && score ? 'New best!' : 'Game over', text: `You scored ${score} ${score === 1 ? 'point' : 'points'}.`, button: 'Play again', onClick: () => { reset(); running = true; } });
    }

    function paddleHit(p, x, dir) {
      if (Math.abs(ball.x - x) > 14 + 7 || Math.abs(ball.y - p.y) > PH / 2 + 7) return false;
      if (Math.sign(ball.vx) !== -dir) return false;
      const off = clamp((ball.y - p.y) / (PH / 2), -1, 1);
      const sp = Math.min(760, Math.hypot(ball.vx, ball.vy) * 1.05);
      const ang = off * 0.95;
      ball.vx = Math.cos(ang) * sp * dir;
      ball.vy = Math.sin(ang) * sp;
      burst(parts, ball.x, ball.y, C.yellow, 6, 120);
      beep(dir > 0 ? 440 : 330, 0.05, 'square', 0.05);
      return true;
    }

    function update(dt) {
      stepParticles(parts, dt);
      shake = Math.max(0, shake - dt);
      const speed = 360;
      if (pointerY !== null) me.y += clamp(pointerY - me.y, -speed * 1.6 * dt, speed * 1.6 * dt);
      if (keys.has('ArrowUp', 'w')) { me.y -= speed * dt; pointerY = null; }
      if (keys.has('ArrowDown', 's')) { me.y += speed * dt; pointerY = null; }
      me.y = clamp(me.y, PH / 2, H - PH / 2);
      if (!running) return;
      if (serve > 0) { serve -= dt; return; }
      const aiSpeed = 190 + Math.min(score, 25) * 9;
      const target = ball.vx > 0 ? ball.y + Math.sin(performance.now() / 700) * 24 : H / 2;
      ai.y += clamp(target - ai.y, -aiSpeed * dt, aiSpeed * dt);
      ai.y = clamp(ai.y, PH / 2, H - PH / 2);
      ball.trail.push({ x: ball.x, y: ball.y }); if (ball.trail.length > 8) ball.trail.shift();
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.y < 7) { ball.y = 7; ball.vy = Math.abs(ball.vy); beep(260, 0.03, 'square', 0.03); }
      if (ball.y > H - 7) { ball.y = H - 7; ball.vy = -Math.abs(ball.vy); beep(260, 0.03, 'square', 0.03); }
      if (paddleHit(me, 28, 1)) { /* returned */ }
      paddleHit(ai, W - 28, -1);
      if (ball.x > W + 20) {
        score += 1; st.setScore(score); beep(700, 0.12, 'triangle', 0.06, 300);
        burst(parts, W - 20, ball.y, C.green, 14, 200);
        launch(-1); serve = 0.7;
      } else if (ball.x < -20) {
        lives -= 1; shake = 0.25; beep(160, 0.25, 'sawtooth', 0.06, -80);
        if (lives <= 0) end(); else { launch(1); serve = 0.9; }
      }
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-3, 3), rand(-3, 3));
      ctx.fillStyle = C.lacquer; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(190,207,226,.18)';
      for (let y = 8; y < H; y += 26) ctx.fillRect(W / 2 - 2, y, 4, 14);
      ball.trail.forEach((p, i) => { ctx.globalAlpha = i / 16; ctx.fillStyle = C.paper; ctx.fillRect(p.x - 5, p.y - 5, 10, 10); });
      ctx.globalAlpha = 1;
      ctx.fillStyle = C.yellow; roundRect(ctx, 14, me.y - PH / 2, 14, PH, 5); ctx.fill();
      ctx.fillStyle = C.pink; roundRect(ctx, W - 28, ai.y - PH / 2, 14, PH, 5); ctx.fill();
      ctx.fillStyle = C.paper; ctx.fillRect(ball.x - 7, ball.y - 7, 14, 14);
      drawParticles(ctx, parts);
      ctx.fillStyle = C.paper; ctx.font = '700 14px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(`Lives ${'● '.repeat(Math.max(0, lives)).trim()}`, 16, 24);
      ctx.restore();
    }

    reset();
    const stopLoop = runLoop((dt) => { update(dt); draw(); });
    const move = (e) => {
      const r = st.canvas.getBoundingClientRect();
      pointerY = ((e.clientY - r.top) / r.height) * H;
      if (!running && !st.overlayOpen()) running = true;
    };
    st.canvas.addEventListener('pointermove', move);
    st.canvas.addEventListener('pointerdown', move);
    const stopKeys = onKeys(() => { if (!running && !st.overlayOpen()) running = true; });
    const stopPad = pad(st.root, [
      { label: '▲', down: () => keys.add('ArrowUp'), up: () => keys.del('ArrowUp') },
      { label: '▼', down: () => keys.add('ArrowDown'), up: () => keys.del('ArrowDown') }
    ]);
    st.showOverlay({ title: 'Pong', text: 'Move with the mouse, a finger, W and S or the arrows. Score by getting past the pink paddle. You have three lives.', button: 'Start', onClick: () => { running = true; } });
    return () => { stopLoop(); keys.stop(); stopKeys(); stopPad(); st.canvas.removeEventListener('pointermove', move); st.canvas.removeEventListener('pointerdown', move); };
  }

  /* =========================================
     SIMON
  ========================================= */

  function startSimon(container) {
    const st = buildStage(container, { id: 'simon', w: 0, h: 0, canvas: false });
    const board = node('div', 'sm-board');
    const COLORS = [C.green, C.pink, C.yellow, C.sky];
    const NOTES = [330, 262, 392, 523];
    const LABELS = ['Green', 'Purple', 'Lime', 'Blue'];
    const pads = COLORS.map((color, i) => {
      const b = node('button', 'sm-pad');
      b.type = 'button';
      b.style.setProperty('--pad', color);
      b.setAttribute('aria-label', `${LABELS[i]} pad, key ${i + 1}`);
      b.append(node('span', 'sm-key', String(i + 1)));
      board.appendChild(b);
      return b;
    });
    st.frame.prepend(board);
    const status = node('p', 'sm-status', '');
    status.setAttribute('aria-live', 'polite');
    st.root.appendChild(status);

    let seq = []; let at = 0; let phase = 'idle'; let alive = true;
    const timers = [];
    const later = (fn, ms) => { const id = window.setTimeout(fn, ms); timers.push(id); return id; };

    function flash(i, ms = 380) {
      pads[i].classList.add('is-lit');
      beep(NOTES[i], ms / 1000, 'sine', 0.08);
      later(() => pads[i].classList.remove('is-lit'), ms);
    }

    function play() {
      phase = 'show'; at = 0;
      status.textContent = 'Watch…';
      const gap = Math.max(220, 520 - seq.length * 18);
      seq.forEach((n, j) => later(() => flash(n, gap * 0.7), 700 + j * gap));
      later(() => { phase = 'input'; status.textContent = 'Your turn'; }, 700 + seq.length * gap);
    }

    function nextRound() {
      seq.push(Math.floor(Math.random() * 4));
      st.setScore(seq.length - 1);
      play();
    }

    function press(i) {
      if (phase !== 'input' || st.overlayOpen()) return;
      flash(i, 220);
      if (seq[at] !== i) {
        phase = 'idle'; alive = false;
        const score = seq.length - 1;
        const best = st.submit(score);
        beep(120, 0.5, 'sawtooth', 0.07, -60);
        board.classList.add('is-wrong');
        later(() => board.classList.remove('is-wrong'), 500);
        status.textContent = '';
        later(() => st.showOverlay({ title: best && score ? 'New best!' : 'Wrong pad', text: `You repeated ${score} ${score === 1 ? 'step' : 'steps'}.`, button: 'Play again', onClick: restart }), 600);
        return;
      }
      at += 1;
      if (at === seq.length) {
        phase = 'wait';
        st.setScore(seq.length);
        status.textContent = 'Nice';
        later(nextRound, 800);
      }
    }

    function restart() { timers.splice(0).forEach(window.clearTimeout); seq = []; alive = true; st.setScore(0); nextRound(); }

    pads.forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); }));
    const stopKeys = onKeys((e) => {
      const m = { 1: 0, 2: 1, 3: 2, 4: 3, q: 0, w: 1, a: 2, s: 3, Q: 0, W: 1, A: 2, S: 3 };
      if (m[e.key] !== undefined) press(m[e.key]);
    });
    st.showOverlay({ title: 'Simon', text: 'Watch the pattern, then repeat it. It gets one step longer each round. Click the pads or press 1 to 4.', button: 'Start', onClick: restart });
    return () => { timers.forEach(window.clearTimeout); stopKeys(); };
  }

  /* =========================================
     CONNECT FOUR
  ========================================= */

  function startConnect(container) {
    const COLS = 7;
    const ROWS = 6;
    const Z = 68;
    const W = COLS * Z;
    const H = (ROWS + 1) * Z;
    const st = buildStage(container, { id: 'connect4', w: W, h: H });
    const { ctx } = st;
    let grid; let turn; let over; let hover = 3; let drop = null; let wins = 0; let winLine = null; let thinking = false;
    const timers = [];

    const empty = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    const rowFor = (g, c) => { for (let r = ROWS - 1; r >= 0; r -= 1) if (!g[r][c]) return r; return -1; };

    function lineAt(g, who) {
      const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
        if (g[r][c] !== who) continue;
        for (const [dr, dc] of dirs) {
          const cells = [[r, c]];
          for (let i = 1; i < 4; i += 1) {
            const nr = r + dr * i; const nc = c + dc * i;
            if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS || g[nr][nc] !== who) break;
            cells.push([nr, nc]);
          }
          if (cells.length === 4) return cells;
        }
      }
      return null;
    }

    function evaluate(g) {
      let s = 0;
      for (let r = 0; r < ROWS; r += 1) if (g[r][3] === 2) s += 3; else if (g[r][3] === 1) s -= 3;
      const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) for (const [dr, dc] of dirs) {
        let a = 0; let p = 0;
        for (let i = 0; i < 4; i += 1) {
          const nr = r + dr * i; const nc = c + dc * i;
          if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) { a = -9; break; }
          if (g[nr][nc] === 2) a += 1; else if (g[nr][nc] === 1) p += 1;
        }
        if (a < 0) continue;
        if (a && !p) s += [0, 1, 4, 20][a] || 0;
        if (p && !a) s -= [0, 1, 4, 24][p] || 0;
      }
      return s;
    }

    function search(g, depth, alpha, beta, ai) {
      if (lineAt(g, 2)) return 100000 + depth;
      if (lineAt(g, 1)) return -100000 - depth;
      if (depth === 0 || g[0].every(Boolean)) return evaluate(g);
      const order = [3, 2, 4, 1, 5, 0, 6];
      let best = ai ? -Infinity : Infinity;
      for (const c of order) {
        const r = rowFor(g, c);
        if (r < 0) continue;
        g[r][c] = ai ? 2 : 1;
        const v = search(g, depth - 1, alpha, beta, !ai);
        g[r][c] = 0;
        if (ai) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
        if (beta <= alpha) break;
      }
      return best;
    }

    function pickAI() {
      const g = grid.map((r) => r.slice());
      let best = -Infinity; let choice = 3;
      for (const c of [3, 2, 4, 1, 5, 0, 6]) {
        const r = rowFor(g, c);
        if (r < 0) continue;
        g[r][c] = 2;
        const v = search(g, 4, -Infinity, Infinity, false) + Math.random() * 2;
        g[r][c] = 0;
        if (v > best) { best = v; choice = c; }
      }
      return choice;
    }

    function reset() {
      timers.splice(0).forEach(window.clearTimeout);
      grid = empty(); turn = 1; over = false; drop = null; winLine = null; thinking = false;
      st.setText(`Wins in a row ${wins}`);
    }

    function place(c, who) {
      const r = rowFor(grid, c);
      if (r < 0) return false;
      drop = { c, r, who, y: 0, vy: 0 };
      return true;
    }

    function settle() {
      const { c, r, who } = drop;
      grid[r][c] = who; drop = null;
      beep(who === 1 ? 300 : 240, 0.06, 'triangle', 0.05);
      const line = lineAt(grid, who);
      if (line) {
        over = true; winLine = line;
        if (who === 1) {
          wins += 1; st.setText(`Wins in a row ${wins}`); st.submit(wins);
          beep(660, 0.3, 'triangle', 0.06, 400);
          timers.push(window.setTimeout(() => st.showOverlay({ title: 'You win', text: `That is ${wins} in a row.`, button: 'Next game', onClick: reset }), 900));
        } else {
          wins = 0;
          beep(150, 0.4, 'sawtooth', 0.06, -90);
          timers.push(window.setTimeout(() => st.showOverlay({ title: 'The computer wins', text: 'Your streak is back to zero.', button: 'Play again', onClick: () => { reset(); } }), 900));
        }
        return;
      }
      if (grid[0].every(Boolean)) {
        over = true;
        timers.push(window.setTimeout(() => st.showOverlay({ title: 'Draw', text: 'The board is full.', button: 'Play again', onClick: reset }), 500));
        return;
      }
      turn = who === 1 ? 2 : 1;
      if (turn === 2) {
        thinking = true;
        timers.push(window.setTimeout(() => { thinking = false; if (!over) place(pickAI(), 2); }, 350));
      }
    }

    function human(c) {
      if (over || drop || thinking || turn !== 1 || st.overlayOpen()) return;
      place(c, 1);
    }

    function draw(dt) {
      ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, H);
      if (drop) {
        drop.vy += 2400 * dt; drop.y += drop.vy * dt;
        const target = (drop.r + 1) * Z + Z / 2;
        if (drop.y >= target) { drop.y = target; const d = drop; settle(); void d; }
      }
      const discs = [];
      grid.forEach((row, r) => row.forEach((v, c) => { if (v) discs.push({ c, y: (r + 1) * Z + Z / 2, v }); }));
      if (drop) discs.push({ c: drop.c, y: drop.y, v: drop.who });
      discs.forEach((d) => { ctx.fillStyle = d.v === 1 ? C.yellow : C.pink; ctx.beginPath(); ctx.arc(d.c * Z + Z / 2, d.y, Z / 2 - 7, 0, Math.PI * 2); ctx.fill(); });
      // board with holes
      ctx.fillStyle = C.lacquer2;
      ctx.beginPath(); ctx.rect(0, Z, W, ROWS * Z);
      for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) { ctx.moveTo(c * Z + Z / 2 + Z / 2 - 7, (r + 1) * Z + Z / 2); ctx.arc(c * Z + Z / 2, (r + 1) * Z + Z / 2, Z / 2 - 7, 0, Math.PI * 2, true); }
      ctx.fill('evenodd');
      if (winLine) {
        ctx.strokeStyle = C.paper; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); winLine.forEach(([r, c], i) => { const x = c * Z + Z / 2; const y = (r + 1) * Z + Z / 2; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
      }
      if (!over && !drop && turn === 1 && !thinking && !st.overlayOpen()) {
        ctx.globalAlpha = 0.85; ctx.fillStyle = C.yellow;
        ctx.beginPath(); ctx.arc(hover * Z + Z / 2, Z / 2, Z / 2 - 10, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
    }

    reset();
    const stopLoop = runLoop((dt) => draw(dt));
    const colAt = (e) => { const r = st.canvas.getBoundingClientRect(); return clamp(Math.floor(((e.clientX - r.left) / r.width) * COLS), 0, COLS - 1); };
    const onMove = (e) => { hover = colAt(e); };
    const onDown = (e) => { hover = colAt(e); human(hover); };
    st.canvas.addEventListener('pointermove', onMove);
    st.canvas.addEventListener('pointerdown', onDown);
    const stopKeys = onKeys((e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') hover = Math.max(0, hover - 1);
      else if (e.key === 'ArrowRight' || e.key === 'd') hover = Math.min(COLS - 1, hover + 1);
      else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') human(hover);
      else if (/^[1-7]$/.test(e.key)) human(Number(e.key) - 1);
    });
    st.showOverlay({ title: 'Connect Four', text: 'Click a column or use the arrows and space. Get four in a row before the computer does. Your score is your winning streak.', button: 'Start', onClick: () => {} });
    return () => { stopLoop(); stopKeys(); timers.forEach(window.clearTimeout); st.canvas.removeEventListener('pointermove', onMove); st.canvas.removeEventListener('pointerdown', onDown); };
  }

  /* =========================================
     RUNNER
  ========================================= */

  function startRunner(container) {
    const W = 640;
    const H = 260;
    const GROUND = 206;
    const st = buildStage(container, { id: 'runner', w: W, h: H });
    const { ctx } = st;
    const keys = trackKeys();
    let p; let obs; let dist; let speed; let state; let spawn; let clouds; let t = 0; let shake = 0;
    const parts = [];

    function reset() {
      p = { y: GROUND, vy: 0, duck: false };
      obs = []; dist = 0; speed = 280; state = 'ready'; spawn = 1;
      clouds = Array.from({ length: 4 }, (_, i) => ({ x: i * 180 + rand(0, 80), y: rand(24, 100), s: rand(0.6, 1.1) }));
      st.setScore(0);
    }

    function jump() {
      if (st.overlayOpen() || state === 'dead') return;
      if (state === 'ready') state = 'run';
      if (p.y >= GROUND - 0.5) { p.vy = -560; beep(520, 0.1, 'square', 0.04, 260); burst(parts, 70, GROUND, C.paper, 4, 70); }
    }

    function die() {
      state = 'dead'; shake = 0.3;
      beep(150, 0.4, 'sawtooth', 0.07, -90);
      burst(parts, 70, p.y - 20, C.yellow, 16, 220);
      const score = Math.floor(dist / 40);
      const best = st.submit(score);
      window.setTimeout(() => { if (state === 'dead') st.showOverlay({ title: best && score ? 'New best!' : 'Tripped', text: `You ran ${score} metres.`, button: 'Run again', onClick: reset }); }, 450);
    }

    function hitbox() { return p.duck && p.y >= GROUND - 0.5 ? { x: 60, y: p.y - 22, w: 38, h: 22 } : { x: 62, y: p.y - 42, w: 30, h: 42 }; }

    function update(dt) {
      t += dt;
      shake = Math.max(0, shake - dt);
      stepParticles(parts, dt);
      clouds.forEach((c) => { c.x -= dt * 20 * c.s; if (c.x < -60) { c.x = W + 30; c.y = rand(24, 100); } });
      p.duck = keys.has('ArrowDown', 's') && p.y >= GROUND - 0.5;
      if (state === 'ready') return;
      p.vy += 1700 * dt * (keys.has('ArrowDown', 's') && p.y < GROUND ? 1.8 : 1);
      p.y = Math.min(GROUND, p.y + p.vy * dt);
      if (p.y >= GROUND) p.vy = 0;
      if (state !== 'run') return;
      if (keys.has(' ', 'ArrowUp', 'w')) jump();
      dist += speed * dt;
      speed = Math.min(620, 280 + dist / 70);
      st.setScore(Math.floor(dist / 40));
      spawn -= dt;
      if (spawn <= 0) {
        const bird = dist > 3200 && Math.random() < 0.3;
        if (bird) obs.push({ kind: 'bird', x: W + 20, y: [GROUND - 20, GROUND - 52, GROUND - 78][Math.floor(Math.random() * 3)], w: 34, h: 22 });
        else { const n = 1 + Math.floor(Math.random() * (dist > 2400 ? 3 : 2)); obs.push({ kind: 'cactus', x: W + 20, y: GROUND, w: 16 * n + 6, h: 30 + Math.random() * 22, n }); }
        spawn = rand(0.9, 1.7) * (320 / speed) + 0.35;
      }
      obs.forEach((o) => { o.x -= speed * dt; });
      obs = obs.filter((o) => o.x > -60);
      const hb = hitbox();
      obs.forEach((o) => {
        const ob = o.kind === 'bird' ? { x: o.x + 4, y: o.y - o.h, w: o.w - 8, h: o.h - 4 } : { x: o.x + 3, y: o.y - o.h + 3, w: o.w - 6, h: o.h - 3 };
        if (hb.x < ob.x + ob.w && hb.x + hb.w > ob.x && hb.y < ob.y + ob.h && hb.y + hb.h > ob.y) die();
      });
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-3, 3), rand(-3, 3));
      ctx.fillStyle = C.lacquer; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(190,207,226,.1)';
      clouds.forEach((c) => { roundRect(ctx, c.x, c.y, 56 * c.s, 16 * c.s, 8); ctx.fill(); });
      ctx.fillStyle = C.lacquer2; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = C.yellow; ctx.fillRect(0, GROUND, W, 3);
      ctx.fillStyle = 'rgba(190,207,226,.25)';
      for (let x = -(dist % 60); x < W; x += 60) ctx.fillRect(x, GROUND + 14, 18, 3);
      obs.forEach((o) => {
        if (o.kind === 'bird') {
          ctx.fillStyle = C.pink; ctx.fillRect(o.x, o.y - o.h + 6, o.w, 10);
          const up = Math.sin(t * 16) > 0;
          ctx.fillRect(o.x + 8, o.y - o.h + (up ? -4 : 12), 16, 8);
          ctx.fillStyle = C.ink; ctx.fillRect(o.x + 4, o.y - o.h + 8, 4, 4);
        } else {
          ctx.fillStyle = C.green;
          for (let i = 0; i < o.n; i += 1) {
            const h = o.h - (i % 2) * 8;
            ctx.fillRect(o.x + 3 + i * 16, o.y - h, 10, h);
            ctx.fillRect(o.x + i * 16, o.y - h * 0.6, 16, 5);
          }
        }
      });
      // runner
      const x = 62;
      ctx.fillStyle = C.paper;
      if (p.duck && p.y >= GROUND - 0.5) {
        ctx.fillRect(x - 2, p.y - 22, 42, 20);
        ctx.fillStyle = C.ink; ctx.fillRect(x + 30, p.y - 18, 4, 4);
      } else {
        ctx.fillRect(x, p.y - 42, 26, 26);
        ctx.fillRect(x + 10, p.y - 52, 22, 18);
        ctx.fillStyle = C.ink; ctx.fillRect(x + 24, p.y - 47, 4, 4);
        ctx.fillStyle = C.paper;
        const step = p.y < GROUND - 1 || state !== 'run' ? 0 : Math.sin(t * 22);
        ctx.fillRect(x + 4, p.y - 16, 8, 16 + (step > 0 ? -4 : 0));
        ctx.fillRect(x + 16, p.y - 16, 8, 16 + (step > 0 ? 0 : -4));
      }
      drawParticles(ctx, parts);
      if (state === 'ready' && !st.overlayOpen()) {
        ctx.fillStyle = C.paper; ctx.font = '700 16px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Space or tap to jump, down to duck', W / 2, 90);
      }
      ctx.restore();
    }

    reset();
    const stopLoop = runLoop((dt) => { update(dt); draw(); });
    const stopKeys = onKeys((e) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') jump(); });
    const tap = (e) => { e.preventDefault(); jump(); };
    st.canvas.addEventListener('pointerdown', tap);
    const stopPad = pad(st.root, [
      { label: 'Jump', down: jump },
      { label: 'Duck', down: () => keys.add('ArrowDown'), up: () => keys.del('ArrowDown') }
    ]);
    st.showOverlay({ title: 'Runner', text: 'Space, up or a tap jumps. Hold down to duck under birds. Your score is the distance.', button: 'Start', onClick: () => {} });
    return () => { stopLoop(); keys.stop(); stopKeys(); stopPad(); st.canvas.removeEventListener('pointerdown', tap); };
  }

  return [
    {
      id: 'pong', title: 'Pong', text: 'Beat the pink paddle. Three lives, rising speed.', color: C.green, start: startPong,
      art: art('<rect x="18" y="30" width="8" height="40" rx="3" fill="#c5f36b"/><rect x="134" y="42" width="8" height="40" rx="3" fill="#b1a4d8"/><rect x="76" y="44" width="10" height="10" fill="#0b1208"/><path d="M80 8v84" stroke="#0b1208" stroke-opacity=".3" stroke-width="3" stroke-dasharray="8 8"/>')
    },
    {
      id: 'simon', title: 'Simon', text: 'Watch the pattern, then repeat it from memory.', color: C.pink, start: startSimon,
      art: art('<path d="M80 50V10a40 40 0 0 1 40 40z" fill="#7fd9b0"/><path d="M80 50h40a40 40 0 0 1-40 40z" fill="#c5f36b"/><path d="M80 50v40a40 40 0 0 1-40-40z" fill="#8ca8c5"/><path d="M80 50H40a40 40 0 0 1 40-40z" fill="#edf2f7"/><circle cx="80" cy="50" r="10" fill="#0b1208"/>')
    },
    {
      id: 'connect4', title: 'Connect Four', text: 'Four in a row beats a smart computer. Build a streak.', color: C.yellow, start: startConnect,
      art: art('<rect x="24" y="10" width="112" height="82" rx="10" fill="#162230"/><g><circle cx="48" cy="34" r="9" fill="#0b1208"/><circle cx="80" cy="34" r="9" fill="#0b1208"/><circle cx="112" cy="34" r="9" fill="#0b1208"/><circle cx="48" cy="66" r="9" fill="#c5f36b"/><circle cx="80" cy="66" r="9" fill="#c5f36b"/><circle cx="112" cy="66" r="9" fill="#b1a4d8"/><circle cx="80" cy="34" r="9" fill="#b1a4d8"/></g>')
    },
    {
      id: 'runner', title: 'Runner', text: 'Jump the cacti and duck the birds. How far can you go?', color: C.orange, start: startRunner,
      art: art('<rect x="0" y="74" width="160" height="4" fill="#0b1208" opacity=".5"/><rect x="34" y="34" width="22" height="22" fill="#edf2f7"/><rect x="44" y="26" width="18" height="16" fill="#edf2f7"/><rect x="40" y="56" width="7" height="18" fill="#edf2f7"/><rect x="50" y="56" width="7" height="14" fill="#edf2f7"/><rect x="108" y="46" width="9" height="30" fill="#0b1208"/><rect x="104" y="54" width="17" height="5" fill="#0b1208"/>')
    }
  ];
}
