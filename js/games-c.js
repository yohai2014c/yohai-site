/**
 * Yohai Is a Dev
 * Arcade, part two (3 of 3): Asteroids and Invaders.
 */

export function gamesC(k) {
  const { C, rand, clamp, beep, burst, stepParticles, drawParticles, runLoop, onKeys, buildStage, trackKeys, pad } = k;
  const art = (inner) => `<svg viewBox="0 0 160 100" aria-hidden="true">${inner}</svg>`;

  /* =========================================
     ASTEROIDS
  ========================================= */

  function startAsteroids(container) {
    const W = 560;
    const H = 560;
    const st = buildStage(container, { id: 'asteroids', w: W, h: H });
    const { ctx } = st;
    const keys = trackKeys();
    let ship; let rocks; let shots; let score; let lives; let wave; let state; let cool; let shake = 0; let waveBanner = 0;
    const parts = [];

    function makeRock(size, x, y) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(30, 70) * (4 - size) * 0.6 + 25;
      const n = 9 + Math.floor(Math.random() * 4);
      const r = [0, 16, 28, 46][size];
      const shape = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2, d: r * rand(0.78, 1.15) }));
      return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size, r, shape, rot: rand(0, 6), spin: rand(-1, 1) };
    }

    function spawnWave() {
      rocks = [];
      const n = 3 + wave;
      for (let i = 0; i < n; i += 1) {
        let x; let y;
        do { x = rand(0, W); y = rand(0, H); } while (Math.hypot(x - ship.x, y - ship.y) < 170);
        rocks.push(makeRock(3, x, y));
      }
      waveBanner = 1.6;
    }

    function newShip() { ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, inv: 2.2, alive: true }; }

    function reset() {
      score = 0; lives = 3; wave = 1; shots = []; state = 'ready'; cool = 0;
      newShip(); spawnWave();
      st.setScore(0);
    }

    function die() {
      ship.alive = false; shake = 0.35;
      burst(parts, ship.x, ship.y, C.yellow, 24, 240);
      beep(140, 0.5, 'sawtooth', 0.07, -90);
      lives -= 1;
      window.setTimeout(() => {
        if (state !== 'play') return;
        if (lives <= 0) {
          state = 'dead';
          const best = st.submit(score);
          st.showOverlay({ title: best && score ? 'New best!' : 'Ship lost', text: `Score ${score}, wave ${wave}.`, button: 'Play again', onClick: reset });
        } else newShip();
      }, 900);
    }

    function crack(i) {
      const r = rocks[i];
      rocks.splice(i, 1);
      score += [0, 100, 50, 20][r.size]; st.setScore(score);
      burst(parts, r.x, r.y, C.paper, 8 + r.size * 3, 150);
      beep(180 + r.size * 40, 0.12, 'sawtooth', 0.05, -60);
      if (r.size > 1) { rocks.push(makeRock(r.size - 1, r.x, r.y), makeRock(r.size - 1, r.x, r.y)); }
      if (!rocks.length) { wave += 1; window.setTimeout(() => { if (state === 'play') spawnWave(); }, 900); }
    }

    function fire() {
      if (!ship.alive || cool > 0 || state === 'dead') return;
      if (state === 'ready') state = 'play';
      cool = 0.22;
      shots.push({ x: ship.x + Math.cos(ship.a) * 16, y: ship.y + Math.sin(ship.a) * 16, vx: Math.cos(ship.a) * 520 + ship.vx * 0.3, vy: Math.sin(ship.a) * 520 + ship.vy * 0.3, life: 1.1 });
      beep(720, 0.07, 'square', 0.04, -300);
    }

    const wrap = (o, pad2 = 0) => { if (o.x < -pad2) o.x += W + pad2 * 2; if (o.x > W + pad2) o.x -= W + pad2 * 2; if (o.y < -pad2) o.y += H + pad2 * 2; if (o.y > H + pad2) o.y -= H + pad2 * 2; };

    function update(dt) {
      stepParticles(parts, dt);
      shake = Math.max(0, shake - dt); cool -= dt; waveBanner = Math.max(0, waveBanner - dt);
      if (st.overlayOpen()) return;
      if (ship.alive && state !== 'dead') {
        const left = keys.has('ArrowLeft', 'a'); const right = keys.has('ArrowRight', 'd');
        if (left) ship.a -= 4.2 * dt;
        if (right) ship.a += 4.2 * dt;
        if (keys.has('ArrowUp', 'w')) {
          if (state === 'ready') state = 'play';
          ship.vx += Math.cos(ship.a) * 260 * dt; ship.vy += Math.sin(ship.a) * 260 * dt;
          if (Math.random() < 0.7) burst(parts, ship.x - Math.cos(ship.a) * 12, ship.y - Math.sin(ship.a) * 12, C.orange, 1, 60);
        }
        if (keys.has(' ')) fire();
        const drag = Math.pow(0.55, dt);
        ship.vx *= drag; ship.vy *= drag;
        ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);
        ship.inv = Math.max(0, ship.inv - dt);
      }
      if (state === 'ready') { rocks.forEach((r) => { r.x += r.vx * dt * 0.3; r.y += r.vy * dt * 0.3; r.rot += r.spin * dt; wrap(r, r.r); }); return; }
      shots.forEach((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; wrap(s); });
      shots = shots.filter((s) => s.life > 0);
      rocks.forEach((r) => { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.spin * dt; wrap(r, r.r); });
      for (let i = rocks.length - 1; i >= 0; i -= 1) {
        const r = rocks[i];
        const si = shots.findIndex((s) => Math.hypot(s.x - r.x, s.y - r.y) < r.r);
        if (si >= 0) { shots.splice(si, 1); crack(i); continue; }
        if (ship.alive && ship.inv <= 0 && Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 9) { die(); }
      }
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-4, 4) * shake * 3, rand(-4, 4) * shake * 3);
      ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(190,207,226,.35)';
      for (let i = 0; i < 50; i += 1) ctx.fillRect((i * 97) % W, (i * 61) % H, 2, 2);
      ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      rocks.forEach((r) => {
        ctx.strokeStyle = r.size === 3 ? C.sky : r.size === 2 ? C.pink : C.green;
        ctx.beginPath();
        r.shape.forEach((p, i) => { const x = r.x + Math.cos(p.a + r.rot) * p.d; const y = r.y + Math.sin(p.a + r.rot) * p.d; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.closePath(); ctx.stroke();
      });
      ctx.fillStyle = C.yellow;
      shots.forEach((s) => ctx.fillRect(s.x - 2, s.y - 2, 4, 4));
      if (ship.alive && (ship.inv <= 0 || Math.floor(performance.now() / 90) % 2)) {
        ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a);
        ctx.strokeStyle = C.paper; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-6, 0); ctx.lineTo(-11, 10); ctx.closePath(); ctx.stroke();
        ctx.restore();
      }
      drawParticles(ctx, parts);
      ctx.fillStyle = C.paper; ctx.font = '700 14px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(`Lives ${'▲ '.repeat(Math.max(0, lives)).trim()}   Wave ${wave}`, 14, 24);
      if (waveBanner > 0 && state === 'play') { ctx.textAlign = 'center'; ctx.font = '800 28px "Space Grotesk", sans-serif'; ctx.globalAlpha = Math.min(1, waveBanner); ctx.fillText(`Wave ${wave}`, W / 2, H / 2 - 80); ctx.globalAlpha = 1; }
      ctx.restore();
    }

    reset();
    const stopLoop = runLoop((dt) => { update(dt); draw(); });
    const stopKeys = onKeys(() => {});
    const stopPad = pad(st.root, [
      { label: '◀', down: () => keys.add('ArrowLeft'), up: () => keys.del('ArrowLeft') },
      { label: '▶', down: () => keys.add('ArrowRight'), up: () => keys.del('ArrowRight') },
      { label: 'Thrust', down: () => keys.add('ArrowUp'), up: () => keys.del('ArrowUp') },
      { label: 'Fire', down: () => keys.add(' '), up: () => keys.del(' ') }
    ]);
    st.showOverlay({ title: 'Asteroids', text: 'Left and right turn, up thrusts, space fires. Rocks split into smaller rocks. You have three ships.', button: 'Start', onClick: () => { state = 'play'; } });
    return () => { stopLoop(); keys.stop(); stopKeys(); stopPad(); };
  }

  /* =========================================
     INVADERS
  ========================================= */

  function startInvaders(container) {
    const W = 480;
    const H = 560;
    const st = buildStage(container, { id: 'invaders', w: W, h: H });
    const { ctx } = st;
    const keys = trackKeys();
    const COLS = 9;
    const ROWS = 4;
    let px; let aliens; let dir; let stepT; let shots; let bombs; let score; let lives; let wave; let state; let cool; let inv; let shields; let shake = 0; let march = 0;
    const parts = [];

    function spawnAliens() {
      aliens = [];
      for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) aliens.push({ r, c, x: 60 + c * 44, y: 70 + r * 38, alive: true });
      dir = 1; stepT = 0; bombs = [];
      shields = [80, 200, 320, 440].map((x) => ({ x: x - 30, y: H - 120, hp: Array(6 * 3).fill(3) }));
    }

    function reset() {
      px = W / 2; score = 0; lives = 3; wave = 1; shots = []; state = 'ready'; cool = 0; inv = 0; march = 0;
      spawnAliens();
      st.setScore(0);
    }

    function lose() {
      state = 'dead';
      const best = st.submit(score);
      beep(130, 0.6, 'sawtooth', 0.07, -80);
      st.showOverlay({ title: best && score ? 'New best!' : 'Earth has fallen', text: `Score ${score}, wave ${wave}.`, button: 'Play again', onClick: reset });
    }

    function hitPlayer() {
      if (inv > 0) return;
      lives -= 1; inv = 1.6; shake = 0.3;
      burst(parts, px, H - 40, C.yellow, 18, 220);
      beep(150, 0.4, 'sawtooth', 0.07, -90);
      if (lives <= 0) lose();
    }

    function fire() {
      if (state === 'dead' || cool > 0 || st.overlayOpen()) return;
      if (state === 'ready') state = 'play';
      cool = 0.38;
      shots.push({ x: px, y: H - 56 });
      beep(820, 0.07, 'square', 0.04, -400);
    }

    function shieldHit(o) {
      for (const sh of shields) {
        const lx = Math.floor((o.x - sh.x) / 10); const ly = Math.floor((o.y - sh.y) / 10);
        if (lx < 0 || lx >= 6 || ly < 0 || ly >= 3) continue;
        const i = ly * 6 + lx;
        if (sh.hp[i] > 0) { sh.hp[i] -= 1; return true; }
      }
      return false;
    }

    function update(dt) {
      stepParticles(parts, dt);
      shake = Math.max(0, shake - dt); cool -= dt; inv = Math.max(0, inv - dt);
      if (st.overlayOpen() || state === 'dead') return;
      const sp = 260;
      if (keys.has('ArrowLeft', 'a')) px -= sp * dt;
      if (keys.has('ArrowRight', 'd')) px += sp * dt;
      px = clamp(px, 24, W - 24);
      if (keys.has(' ')) fire();
      if (state === 'ready') return;
      shots.forEach((s) => { s.y -= 520 * dt; });
      shots = shots.filter((s) => s.y > -10 && !shieldHit(s));
      bombs.forEach((b) => { b.y += (170 + wave * 12) * dt; });
      bombs = bombs.filter((b) => b.y < H && !shieldHit(b));
      const live = aliens.filter((a) => a.alive);
      stepT += dt;
      const interval = Math.max(0.06, (0.62 - wave * 0.04) * (live.length / (COLS * ROWS)) + 0.04);
      if (stepT >= interval) {
        stepT = 0; march += 1;
        const minX = Math.min(...live.map((a) => a.x)); const maxX = Math.max(...live.map((a) => a.x));
        if ((dir > 0 && maxX > W - 40) || (dir < 0 && minX < 40)) { dir *= -1; live.forEach((a) => { a.y += 18; }); } else live.forEach((a) => { a.x += dir * 10; });
        beep(110 + (march % 4) * 18, 0.05, 'square', 0.03);
        if (Math.random() < 0.55 + wave * 0.05 && live.length) {
          const cols = {};
          live.forEach((a) => { if (!cols[a.c] || a.y > cols[a.c].y) cols[a.c] = a; });
          const pick = Object.values(cols)[Math.floor(Math.random() * Object.values(cols).length)];
          bombs.push({ x: pick.x, y: pick.y + 12 });
        }
      }
      shots.forEach((s) => {
        const a = live.find((al) => al.alive && Math.abs(al.x - s.x) < 16 && Math.abs(al.y - s.y) < 14);
        if (a) { a.alive = false; s.y = -99; score += 10 + (ROWS - a.r) * 5; st.setScore(score); burst(parts, a.x, a.y, [C.pink, C.sky, C.green, C.orange][a.r], 10, 150); beep(300 + a.r * 60, 0.08, 'square', 0.05, -120); }
      });
      if (live.every((a) => !a.alive)) { wave += 1; shots = []; spawnAliens(); beep(660, 0.25, 'triangle', 0.06, 300); }
      bombs.forEach((b) => { if (Math.abs(b.x - px) < 18 && b.y > H - 56 && b.y < H - 26) { b.y = H + 99; hitPlayer(); } });
      if (live.some((a) => a.alive && a.y > H - 90)) { lives = 0; lose(); }
    }

    function drawAlien(a) {
      const color = [C.pink, C.sky, C.green, C.orange][a.r];
      ctx.fillStyle = color;
      const f = march % 2;
      ctx.fillRect(a.x - 14, a.y - 8, 28, 14);
      ctx.fillRect(a.x - 10, a.y - 12, 20, 6);
      ctx.fillRect(a.x - 14, a.y + (f ? 6 : 4), 6, 6); ctx.fillRect(a.x + 8, a.y + (f ? 6 : 4), 6, 6);
      ctx.fillStyle = C.ink; ctx.fillRect(a.x - 7, a.y - 4, 5, 5); ctx.fillRect(a.x + 2, a.y - 4, 5, 5);
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-4, 4) * shake * 3, rand(-4, 4) * shake * 3);
      ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(190,207,226,.3)';
      for (let i = 0; i < 40; i += 1) ctx.fillRect((i * 89) % W, (i * 53) % H, 2, 2);
      aliens.forEach((a) => { if (a.alive) drawAlien(a); });
      shields.forEach((sh) => sh.hp.forEach((hp, i) => { if (hp > 0) { ctx.fillStyle = ['', '#3c6b4f', '#5bb98f', C.green][hp]; ctx.fillRect(sh.x + (i % 6) * 10, sh.y + Math.floor(i / 6) * 10, 10, 10); } }));
      ctx.fillStyle = C.yellow; shots.forEach((s) => ctx.fillRect(s.x - 2, s.y - 8, 4, 14));
      ctx.fillStyle = C.paper; bombs.forEach((b) => { ctx.fillRect(b.x - 2, b.y - 6, 4, 12); });
      if (inv <= 0 || Math.floor(performance.now() / 90) % 2) {
        ctx.fillStyle = C.yellow;
        ctx.fillRect(px - 20, H - 40, 40, 12); ctx.fillRect(px - 8, H - 50, 16, 10); ctx.fillRect(px - 2, H - 58, 4, 8);
      }
      ctx.fillStyle = C.lacquer2; ctx.fillRect(0, H - 22, W, 2);
      drawParticles(ctx, parts);
      ctx.fillStyle = C.paper; ctx.font = '700 14px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(`Lives ${'▲ '.repeat(Math.max(0, lives)).trim()}   Wave ${wave}`, 14, 24);
      ctx.restore();
    }

    reset();
    const stopLoop = runLoop((dt) => { update(dt); draw(); });
    const stopKeys = onKeys(() => {});
    const stopPad = pad(st.root, [
      { label: '◀', down: () => keys.add('ArrowLeft'), up: () => keys.del('ArrowLeft') },
      { label: 'Fire', down: () => keys.add(' '), up: () => keys.del(' ') },
      { label: '▶', down: () => keys.add('ArrowRight'), up: () => keys.del('ArrowRight') }
    ]);
    st.showOverlay({ title: 'Invaders', text: 'Left and right move, space fires. Shoot every alien before they reach the ground. Shields wear down.', button: 'Start', onClick: () => { state = 'play'; } });
    return () => { stopLoop(); keys.stop(); stopKeys(); stopPad(); };
  }

  return [
    {
      id: 'asteroids', title: 'Asteroids', text: 'Thrust, turn and blast the rocks to pieces.', color: C.sky, start: startAsteroids,
      art: art('<path d="M30 30l16-10 18 6 6 18-10 16-20 2-14-14z" fill="none" stroke="#0b1208" stroke-width="4" stroke-linejoin="round"/><path d="M108 56l10-4 10 6-2 12-12 4-8-10z" fill="none" stroke="#0b1208" stroke-width="4" stroke-linejoin="round"/><path d="M84 88l-12-26 12 8 12-8z" fill="#edf2f7" transform="translate(6 -6) rotate(-30 84 70)"/>')
    },
    {
      id: 'invaders', title: 'Invaders', text: 'Hold the line against waves of pixel aliens.', color: C.green, start: startInvaders,
      art: art('<g fill="#0b1208"><rect x="40" y="20" width="40" height="20"/><rect x="48" y="12" width="24" height="10"/><rect x="40" y="38" width="8" height="10"/><rect x="72" y="38" width="8" height="10"/></g><rect x="52" y="26" width="6" height="6" fill="#7fd9b0"/><rect x="62" y="26" width="6" height="6" fill="#7fd9b0"/><g fill="#edf2f7"><rect x="92" y="78" width="40" height="10"/><rect x="104" y="70" width="16" height="10"/></g><rect x="110" y="52" width="4" height="14" fill="#c5f36b"/>')
    }
  ];
}
