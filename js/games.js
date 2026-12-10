
/**
 * Yohai Is a Dev
 * Six Playable Mini Games
 */

let currentGameId = null;
let activeCleanup = null;

const GAME_META = {
  snake: { title: 'Neon Snake', icon: '🐍' },
  memory: { title: 'Memory Match', icon: '🧠' },
  reaction: { title: 'Reaction Test', icon: '⚡' },
  clicker: { title: 'Cyber Clicker', icon: '🖱️' },
  breakout: { title: 'Neon Breakout', icon: '🧱' },
  tictactoe: { title: 'Tic Tac Toe', icon: '❌' }
};

function getElement(id) {
  return document.getElementById(id);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getGameContainer() {
  return getElement('game-container');
}

function addButton(parent, label, callback) {
  const button = createElement('button', 'game-button', label);
  button.type = 'button';
  button.addEventListener('click', callback);
  parent.appendChild(button);
  return button;
}

function setGameTitle() {
  const title = getElement('game-player-title');
  if (title && currentGameId) {
    title.textContent = GAME_META[currentGameId].title;
  }
}

function startGame(id) {
  stopCurrentGame();

  if (!GAME_META[id]) return;

  const container = getGameContainer();
  const player = getElement('game-player');

  if (!container || !player) return;

  currentGameId = id;
  player.hidden = false;
  container.replaceChildren();

  setGameTitle();

  const cleanup = {
    snake: startSnake,
    memory: startMemory,
    reaction: startReaction,
    clicker: startClicker,
    breakout: startBreakout,
    tictactoe: startTicTacToe
  }[id](container);

  activeCleanup = typeof cleanup === 'function' ? cleanup : null;
}

function stopCurrentGame() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const container = getGameContainer();
  if (container) container.replaceChildren();

  const player = getElement('game-player');
  if (player) player.hidden = true;

  currentGameId = null;
}

function startSnake(container) {
  const board = createElement('div', 'snake-board');
  const score = createElement('p', 'game-score', 'Score: 0');
  const restart = addButton(container, 'Restart', () => startGame('snake'));

  container.append(score, board, restart);

  const size = 12;
  let snake = [{ x: 5, y: 5 }];
  let food = { x: 8, y: 8 };
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let points = 0;
  let alive = true;

  function placeFood() {
    do {
      food = {
        x: Math.floor(Math.random() * size),
        y: Math.floor(Math.random() * size)
      };
    } while (snake.some((part) =>
      part.x === food.x && part.y === food.y
    ));
  }

  function draw() {
    board.replaceChildren();

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cell = createElement('div', 'snake-cell');

        if (snake.some((part) => part.x === x && part.y === y)) {
          cell.classList.add('snake-body');
        }

        if (food.x === x && food.y === y) {
          cell.classList.add('snake-food');
        }

        board.appendChild(cell);
      }
    }
  }

  function tick() {
    if (!alive) return;

    direction = nextDirection;

    const head = {
      x: snake[0].x + direction.x,
      y: snake[0].y + direction.y
    };

    const ate = head.x === food.x && head.y === food.y;

    const collisionBody = ate ? snake : snake.slice(0, -1);

    if (
      head.x < 0 || head.y < 0 ||
      head.x >= size || head.y >= size ||
      collisionBody.some((part) =>
        part.x === head.x && part.y === head.y
      )
    ) {
      alive = false;
      score.textContent = `Game Over! Score: ${points}`;
      return;
    }

    snake.unshift(head);

    if (ate) {
      points++;
      score.textContent = `Score: ${points}`;
      placeFood();
    } else {
      snake.pop();
    }

    draw();
  }

  function onKey(event) {
    const keys = {
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      w: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      d: { x: 1, y: 0 }
    };

    const next = keys[event.key] || keys[event.key.toLowerCase()];

    if (next) {
      event.preventDefault();

      if (
        next.x !== -direction.x ||
        next.y !== -direction.y
      ) {
        nextDirection = next;
      }
    }
  }

  document.addEventListener('keydown', onKey);

  const timer = window.setInterval(tick, 140);
  draw();

  return () => {
    window.clearInterval(timer);
    document.removeEventListener('keydown', onKey);
  };
}

function startMemory(container) {
  const score = createElement('p', 'game-score', 'Find all matching pairs!');
  const board = createElement('div', 'memory-board');

  container.append(score, board);

  const symbols = ['🚀', '🎮', '💎', '👾', '⚡', '🌙', '🔥', '⭐'];
  const cards = [...symbols, ...symbols]
    .sort(() => Math.random() - 0.5);

  let first = null;
  let locked = false;
  let matches = 0;

  cards.forEach((symbol, index) => {
    const button = createElement('button', 'memory-card', '?');
    button.type = 'button';

    button.addEventListener('click', () => {
      if (
        locked ||
        button.classList.contains('matched') ||
        button === first
      ) return;

      button.textContent = symbol;
      button.classList.add('revealed');

      if (!first) {
        first = button;
        return;
      }

      if (first.textContent === symbol) {
        first.classList.add('matched');
        button.classList.add('matched');
        first = null;
        matches++;

        if (matches === symbols.length) {
          score.textContent = 'You won! All pairs found!';
        }
      } else {
        locked = true;
        const previous = first;
        first = null;

        window.setTimeout(() => {
          previous.textContent = '?';
          button.textContent = '?';
          previous.classList.remove('revealed');
          button.classList.remove('revealed');
          locked = false;
        }, 800);
      }
    });

    button.dataset.index = String(index);
    board.appendChild(button);
  });

  addButton(container, 'Restart', () => startGame('memory'));

  return () => {};
}

function startReaction(container) {
  const message = createElement('p', 'game-score', 'Press Start when ready.');
  const area = createElement('button', 'reaction-area', 'Start');
  area.type = 'button';

  let state = 'idle';
  let startTime = 0;
  let timer = null;

  function reset() {
    if (timer) window.clearTimeout(timer);
    timer = null;
    state = 'idle';
    area.textContent = 'Start';
    area.className = 'reaction-area';
    message.textContent = 'Press Start when ready.';
  }

  area.addEventListener('click', () => {
    if (state === 'idle') {
      state = 'waiting';
      area.textContent = 'Wait for green...';
      area.classList.add('waiting');

      timer = window.setTimeout(() => {
        state = 'ready';
        startTime = performance.now();
        area.textContent = 'CLICK NOW!';
        area.classList.remove('waiting');
        area.classList.add('ready');
      }, 1500 + Math.random() * 2500);

      return;
    }

    if (state === 'waiting') {
      if (timer) window.clearTimeout(timer);
      state = 'idle';
      message.textContent = 'Too early! Try again.';
      area.textContent = 'Start Again';
      area.className = 'reaction-area';
      return;
    }

    if (state === 'ready') {
      const reaction = Math.round(performance.now() - startTime);
      message.textContent = `Your reaction time: ${reaction} ms`;
      area.textContent = 'Try Again';
      area.className = 'reaction-area';
      state = 'idle';
    }
  });

  container.append(message, area);
  addButton(container, 'Reset', reset);

  return () => {
    if (timer) window.clearTimeout(timer);
  };
}

function startClicker(container) {
  const score = createElement('p', 'game-score', 'Score: 0');
  const time = createElement('p', 'game-score', 'Time: 10');

  let points = 0;
  let seconds = 10;
  let running = true;

  const clickButton = addButton(container, 'CLICK!', () => {
    if (!running) return;
    points++;
    score.textContent = `Score: ${points}`;
  });

  container.prepend(score, time);

  const timer = window.setInterval(() => {
    seconds--;
    time.textContent = `Time: ${seconds}`;

    if (seconds <= 0) {
      running = false;
      clickButton.disabled = true;
      clickButton.textContent = 'Finished!';
      time.textContent = `Final Score: ${points}`;
      window.clearInterval(timer);
    }
  }, 1000);

  addButton(container, 'Restart', () => startGame('clicker'));

  return () => window.clearInterval(timer);
}

function startBreakout(container) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 320;
  canvas.className = 'breakout-canvas';

  const score = createElement('p', 'game-score', 'Score: 0');
  container.append(score, canvas);

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    score.textContent = 'Your browser does not support this game.';
    return () => {};
  }

  let x = 240;
  let y = 250;
  let dx = 3;
  let dy = -3;
  let paddle = 190;
  let points = 0;
  let running = true;

  const bricks = [];

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      bricks.push({
        x: 12 + col * 58,
        y: 25 + row * 25,
        active: true
      });
    }
  }

  function draw() {
    if (!running) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#00eaff';
    ctx.fill();

    ctx.fillStyle = '#a855f7';
    ctx.fillRect(paddle, 295, 100, 10);

    bricks.forEach((brick) => {
      if (!brick.active) return;
      ctx.fillStyle = '#00eaff';
      ctx.fillRect(brick.x, brick.y, 50, 14);
    });

    x += dx;
    y += dy;

    if (x < 7 || x > canvas.width - 7) dx *= -1;
    if (y < 7) dy *= -1;

    if (y > 285 && y < 305 && x > paddle && x < paddle + 100) {
      dy = -Math.abs(dy);
    }

    bricks.forEach((brick) => {
      if (
        brick.active &&
        x >= brick.x &&
        x <= brick.x + 50 &&
        y >= brick.y &&
        y <= brick.y + 14
      ) {
        brick.active = false;
        dy *= -1;
        points++;
        score.textContent = `Score: ${points}`;
      }
    });

    if (y > canvas.height) {
      running = false;
      score.textContent = `Game Over! Score: ${points}`;
    }

    if (bricks.every((brick) => !brick.active)) {
      running = false;
      score.textContent = `You won! Score: ${points}`;
    }

    if (running) animationFrame = requestAnimationFrame(draw);
  }

  function movePaddle(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    paddle = Math.max(
      0,
      Math.min(380, (event.clientX - rect.left) * scale - 50)
    );
  }

  canvas.addEventListener('pointermove', movePaddle);

  let animationFrame = requestAnimationFrame(draw);

  addButton(container, 'Restart', () => startGame('breakout'));

  return () => {
    running = false;
    cancelAnimationFrame(animationFrame);
    canvas.removeEventListener('pointermove', movePaddle);
  };
}

function startTicTacToe(container) {
  const status = createElement('p', 'game-score', 'Player X turn');
  const board = createElement('div', 'tic-tac-toe-board');

  let cells = Array(9).fill('');
  let turn = 'X';
  let finished = false;

  function checkWinner() {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    return lines.find(([a, b, c]) =>
      cells[a] &&
      cells[a] === cells[b] &&
      cells[a] === cells[c]
    );
  }

  function render() {
    board.replaceChildren();

    cells.forEach((value, index) => {
      const button = createElement('button', 'tic-cell', value || ' ');
      button.type = 'button';

      button.addEventListener('click', () => {
        if (finished || cells[index]) return;

        cells[index] = turn;

        if (checkWinner()) {
          finished = true;
          status.textContent = `Player ${turn} wins!`;
        } else if (cells.every(Boolean)) {
          finished = true;
          status.textContent = 'It is a draw!';
        } else {
          turn = turn === 'X' ? 'O' : 'X';
          status.textContent = `Player ${turn} turn`;
        }

        render();
      });

      board.appendChild(button);
    });
  }

  container.append(status, board);

  addButton(container, 'Restart', () => startGame('tictactoe'));

  render();

  return () => {};
}

export function initializeGames() {
  document.querySelectorAll('[data-game]').forEach((button) => {
    button.addEventListener('click', () => {
      startGame(button.dataset.game);
    });
  });

  getElement('close-game-btn')
    ?.addEventListener('click', stopCurrentGame);
}



/* CYBER ARCADE 2.0 — twenty distinct, fully playable games */
const EXTRA_GAMES = {
 whack:['Whack-a-Mole','🔨','Hit the glowing target.'],
 color:['Color Clash','🎨','Match the ink color, not the word.'],
 guess:['Number Hunt','🔢','Find the secret number.'],
 rps:['Rock Paper Scissors','✊','Win the best-of-five match.'],
 lights:['Lights Out','💡','Turn every light off.'],
 math:['Math Sprint','➗','Solve as many sums as you can.'],
 aim:['Neon Aim','🎯','Hit moving targets before time runs out.'],
 dodge:['Meteor Dodge','☄️','Dodge falling meteors by changing lanes.'],
 pong:['Mini Pong','🏓','Keep the ball in play against the CPU.'],
 simon:['Simon Says','🟣','Repeat the growing color sequence.'],
 typing:['Typing Dash','⌨️','Type each word accurately.'],
 higher:['Higher or Lower','📈','Predict whether the next card is higher.'],
 sequence:['Number Memory','🧩','Remember increasingly long numbers.'],
 maze:['Mini Maze','🧭','Navigate to the exit.'],
 merge:['2048 Mini','🔲','Merge tiles to reach 2048.'],
 connect:['Connect Three','🔵','Connect three symbols.'],
 scramble:['Word Scramble','🔤','Unscramble the mixed-up word.'],
 quiz:['Quick Quiz','❓','Answer five mixed questions.'],
 tap:['Tap Order','👆','Tap numbers in ascending order.'],
 odd:['Odd One Out','👀','Spot the item that does not belong.']
};
function arcadeNode(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function arcadeButton(parent,label,fn){const b=arcadeNode('button','arcade-v2-button',label);b.type='button';b.addEventListener('click',fn);parent.append(b);return b;}
function arcadeRand(n){return Math.floor(Math.random()*n);}
function arcadeShuffle(a){return [...a].sort(()=>Math.random()-.5);}
function arcadeUI(root,id){
 const wrap=arcadeNode('div','arcade-v2-wrap'),stats=arcadeNode('div','arcade-v2-stats'),prompt=arcadeNode('h2','arcade-v2-prompt',''),note=arcadeNode('p','arcade-v2-note',''),board=arcadeNode('div','arcade-v2-board',''),actions=arcadeNode('div','arcade-v2-actions','');
 wrap.append(stats,prompt,note,board,actions);root.append(wrap);
 const stat=(name,val)=>{const box=arcadeNode('div','arcade-v2-stat'),v=arcadeNode('b','',String(val));box.append(arcadeNode('small','',name),v);stats.append(box);return n=>v.textContent=String(n);};
 const say=(t,good)=>{note.textContent=t;note.className='arcade-v2-note '+(good?'good':'');};
 const btn=(p,t,fn)=>arcadeButton(p,t,fn);
 const grid=(p,cols)=>{const g=arcadeNode('div','arcade-v2-grid');g.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';p.append(g);return g;};
 const input=(placeholder,type)=>{const e=arcadeNode('input','arcade-v2-input');e.placeholder=placeholder;e.type=type||'text';e.autocomplete='off';board.append(e);return e;};
 const restart=()=>btn(actions,'↻ Restart',()=>startGame(id));
 return {wrap,stats,prompt,note,board,actions,stat,say,btn,grid,input,restart};
}
function startExtraGame(id,container){
 const ui=arcadeUI(container,id),timers=[],listeners=[];let stopped=false;
 const later=(fn,ms)=>{const t=setTimeout(()=>{if(!stopped)fn();},ms);timers.push(t);return t;};
 const every=(fn,ms)=>{const t=setInterval(()=>{if(!stopped)fn();},ms);timers.push(t);return t;};
 const on=(target,event,fn)=>{target.addEventListener(event,fn);listeners.push(()=>target.removeEventListener(event,fn));};
 const finish=(text,good)=>{ui.say(text,good);ui.board.querySelectorAll('button,input').forEach(e=>e.disabled=true);};
 const games={};
 games.whack=()=>{
  const score=ui.stat('HITS',0),time=ui.stat('TIME','25s'),miss=ui.stat('MISSES',0),g=ui.grid(ui.board,3);let pts=0,misses=0,sec=25,target=0;
  const cells=Array.from({length:9},(_,i)=>{const b=ui.btn(g,'·',()=>{if(i===target){pts++;score(pts);draw();}else{misses++;miss(misses);}});b.classList.add('arcade-v2-cell');return b;});
  function draw(){target=arcadeRand(9);cells.forEach((b,i)=>{b.textContent=i===target?'✦':'·';b.classList.toggle('target',i===target);});}draw();
  every(()=>{sec--;time(sec+'s');if(!sec)finish('Time! You hit '+pts+' targets.',true);},1000);
 };
 games.color=()=>{
  const score=ui.stat('SCORE',0),colors=[['RED','#ff5268'],['BLUE','#4da8ff'],['GREEN','#42e69b'],['PURPLE','#b58aff'],['YELLOW','#ffe16b']];let pts=0,round=0,answer=0;
  function next(){if(round===15){finish('Challenge complete: '+pts+'/15 correct.',true);return;}round++;const word=colors[arcadeRand(5)][0];answer=arcadeRand(5);ui.prompt.textContent=word;ui.prompt.style.color=colors[answer][1];ui.board.replaceChildren();colors.forEach((c,i)=>{const b=ui.btn(ui.board,c[0],()=>{if(i===answer){pts++;score(pts);ui.say('Correct!');}else ui.say('Wrong ink color.');next();});b.style.borderColor=c[1];});}next();
 };
 games.guess=()=>{
  const left=ui.stat('GUESSES LEFT',8),field=ui.input('Number from 1 to 100','number');let secret=arcadeRand(100)+1,n=8,done=false;ui.prompt.textContent='Find the secret number in eight guesses.';
  const check=()=>{if(done)return;const v=Number(field.value);if(!Number.isInteger(v)||v<1||v>100){ui.say('Enter a whole number from 1 to 100.');return;}n--;left(n);if(v===secret){done=true;finish('You found '+secret+'! Amazing!',true);}else if(!n){done=true;finish('Out of guesses. The number was '+secret+'.');}else ui.say(v<secret?'Too low — go higher!':'Too high — go lower!');field.value='';};
  ui.btn(ui.actions,'GUESS',check);on(field,'keydown',e=>{if(e.key==='Enter')check();});
 };
 games.rps=()=>{
  const you=ui.stat('YOU',0),cpu=ui.stat('CPU',0),round=ui.stat('ROUND','0/5'),names=['✊ Rock','✋ Paper','✌️ Scissors'];let a=0,b=0,n=0;
  names.forEach((name,i)=>ui.btn(ui.board,name,()=>{if(n>=5)return;const c=arcadeRand(3);n++;if(i!==c&&(i-c+3)%3===1){a++;ui.say('You win this round! CPU chose '+names[c],true);}else if(i===c)ui.say('Tie round. CPU chose '+names[c]);else{b++;ui.say('CPU wins this round. CPU chose '+names[c]);}you(a);cpu(b);round(n+'/5');if(n===5)finish(a>b?'Match won! '+a+'–'+b:a<b?'CPU wins '+b+'–'+a:'Match draw!',a>=b);}));
 };
 games.lights=()=>{
  const moves=ui.stat('MOVES',0),g=ui.grid(ui.board,5);let n=0,lights=Array.from({length:25},()=>Math.random()<.45);if(lights.every(v=>!v))lights[12]=true;
  function draw(){g.replaceChildren();lights.forEach((v,i)=>{const b=ui.btn(g,v?'✦':'·',()=>{const r=Math.floor(i/5),c=i%5;[i,r?i-5:-1,r<4?i+5:-1,c?i-1:-1,c<4?i+1:-1].forEach(j=>{if(j>=0)lights[j]=!lights[j];});moves(++n);draw();if(lights.every(x=>!x))finish('Puzzle solved in '+n+' moves!',true);});b.classList.add('arcade-v2-cell');b.classList.toggle('lit',v);});}draw();
 };
 games.math=()=>{
  const score=ui.stat('SCORE',0),time=ui.stat('TIME','45s'),field=ui.input('Answer','number');let pts=0,sec=45,a,b,ans,done=false;
  function q(){a=arcadeRand(20)+1;b=arcadeRand(20)+1;const op=arcadeRand(3);if(op===0){ans=a+b;ui.prompt.textContent=a+' + '+b+' = ?';}else if(op===1){if(b>a)[a,b]=[b,a];ans=a-b;ui.prompt.textContent=a+' − '+b+' = ?';}else{a=arcadeRand(10)+1;b=arcadeRand(10)+1;ans=a*b;ui.prompt.textContent=a+' × '+b+' = ?';}field.value='';}
  const check=()=>{if(done||field.value==='')return;if(+field.value===ans){pts+=10;score(pts);ui.say('Correct! +10',true);}else ui.say('Not quite — answer: '+ans);q();};ui.btn(ui.actions,'SUBMIT',check);on(field,'keydown',e=>{if(e.key==='Enter')check();});q();
  every(()=>{sec--;time(sec+'s');if(!sec){done=true;finish('Time! Final score: '+pts,true);}},1000);
 };
 games.aim=()=>{
  const score=ui.stat('HITS',0),time=ui.stat('TIME','20s'),canvas=arcadeNode('canvas','arcade-v2-canvas');canvas.width=600;canvas.height=340;ui.board.append(canvas);const ctx=canvas.getContext('2d');let pts=0,sec=20,x=300,y=170,r=24,alive=true,raf;
  function move(){r=18+arcadeRand(14);x=r+arcadeRand(600-2*r);y=r+arcadeRand(340-2*r);}function draw(){if(stopped||!alive)return;ctx.clearRect(0,0,600,340);ctx.beginPath();ctx.arc(x,y,r+8,0,Math.PI*2);ctx.strokeStyle='#38dff5';ctx.stroke();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#51eaff';ctx.shadowBlur=22;ctx.shadowColor='#51eaff';ctx.fill();ctx.shadowBlur=0;raf=requestAnimationFrame(draw);}on(canvas,'pointerdown',e=>{const z=canvas.getBoundingClientRect(),px=(e.clientX-z.left)*600/z.width,py=(e.clientY-z.top)*340/z.height;if(Math.hypot(px-x,py-y)<r){pts++;score(pts);move();}});move();draw();every(()=>{sec--;time(sec+'s');if(!sec){alive=false;cancelAnimationFrame(raf);finish('Time! '+pts+' targets hit.',true);}},1000);timers.push(()=>cancelAnimationFrame(raf));
 };
 games.dodge=()=>{
  const score=ui.stat('SCORE',0),laneStat=ui.stat('LANE','2/3'),g=ui.grid(ui.board,3);let lane=1,pts=0,rocks=[],ticks=0,over=false;
  const buttons=[0,1,2].map(i=>{const b=ui.btn(g,'LANE '+(i+1),()=>{lane=i;laneStat((i+1)+'/3');});b.classList.add('arcade-v2-lane');return b;});
  const key=e=>{if(e.key==='ArrowLeft')lane=Math.max(0,lane-1);if(e.key==='ArrowRight')lane=Math.min(2,lane+1);laneStat((lane+1)+'/3');};on(document,'keydown',key);
  every(()=>{if(over)return;ticks++;if(ticks%4===0)rocks.push({lane:arcadeRand(3),y:0});rocks.forEach(r=>r.y+=1);rocks=rocks.filter(r=>r.y<9);if(rocks.some(r=>r.lane===lane&&r.y>6)){over=true;finish('Meteor hit! Score: '+pts);return;}pts++;score(pts);buttons.forEach((b,i)=>{b.textContent=(i===lane?'🚀 YOU':'LANE '+(i+1))+' '+rocks.filter(r=>r.lane===i).map(()=> '☄').join(' ');});},180);
 };
 games.pong=()=>{
  const you=ui.stat('YOU',0),cpu=ui.stat('CPU',0),canvas=arcadeNode('canvas','arcade-v2-canvas');canvas.width=640;canvas.height=400;ui.board.append(canvas);const ctx=canvas.getContext('2d');let py=160,cy=160,x=320,y=200,vx=4,vy=2.5,a=0,b=0,raf;
  const move=e=>{const r=canvas.getBoundingClientRect();py=Math.max(0,Math.min(320,(e.clientY-r.top)*400/r.height-40));};on(canvas,'pointermove',move);
  function reset(dir){x=320;y=200;vx=4*dir;vy=(Math.random()*4-2)||2;}
  function draw(){if(stopped)return;x+=vx;y+=vy;if(y<8||y>392)vy*=-1;if(x<28&&y>py&&y<py+80)vx=Math.abs(vx)*1.03;if(x>612&&y>cy&&y<cy+80)vx=-Math.abs(vx)*1.03;cy+=(y-40-cy)*.05;if(x<0){b++;cpu(b);reset(1);}if(x>640){a++;you(a);reset(-1);}ctx.clearRect(0,0,640,400);ctx.fillStyle='#55eaff';ctx.fillRect(12,py,12,80);ctx.fillStyle='#b88cff';ctx.fillRect(616,cy,12,80);ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fillStyle='#fff';ctx.fill();if(a>=5||b>=5){finish(a>b?'You win the rally!':'CPU wins this time.',a>b);return;}raf=requestAnimationFrame(draw);}draw();timers.push(()=>cancelAnimationFrame(raf));
 };
 games.simon=()=>{
  const level=ui.stat('LEVEL',1),colors=[['CYAN','#27d8ee'],['PINK','#ff5da8'],['PURPLE','#a77bff'],['GOLD','#ffc857']],g=ui.grid(ui.board,2);let seq=[],step=0,locked=true,round=1;
  const bs=colors.map(c=>{const b=ui.btn(g,c[0],()=>press(bs.indexOf(b)));b.style.background=c[1];b.style.color='#091321';b.style.minHeight='90px';return b;});
  function flash(i){bs[i].classList.add('flash');later(()=>bs[i].classList.remove('flash'),240);}
  function show(){locked=true;step=0;let i=0;const t=setInterval(()=>{if(stopped){clearInterval(t);return;}if(i>=seq.length){clearInterval(t);locked=false;ui.say('Your turn — repeat the sequence.');return;}flash(seq[i++]);},520);timers.push(t);}
  function next(){seq.push(arcadeRand(4));round=seq.length;level(round);show();}
  function press(i){if(locked)return;flash(i);if(seq[step]!==i){locked=true;finish('Sequence ended at level '+round+'.');return;}step++;if(step===seq.length){locked=true;ui.say('Correct! Next level.',true);later(next,600);}}next();
 };
 games.typing=()=>{
  const words=['galaxy','keyboard','developer','javascript','neon','arcade','pixel','rocket','function','browser','memory','creative','computer','challenge','website'];const score=ui.stat('WORDS',0),time=ui.stat('TIME','45s'),accuracy=ui.stat('ACCURACY','100%'),field=ui.input('Type the word…');let pts=0,sec=45,correct=0,total=0,word='',done=false;
  function next(){word=words[arcadeRand(words.length)];ui.prompt.textContent=word;field.value='';field.focus();}
  function submit(){if(done||!field.value)return;total++;if(field.value.trim().toLowerCase()===word){pts++;correct++;score(pts);ui.say('Correct!',true);}else ui.say('Missed: '+word);accuracy(Math.round(correct/total*100)+'%');next();}
  on(field,'keydown',e=>{if(e.key==='Enter')submit();});next();every(()=>{sec--;time(sec+'s');if(!sec){done=true;finish('Time! '+pts+' words, '+Math.round(correct/Math.max(total,1)*100)+'% accuracy.',true);}},1000);
 };
 games.higher=()=>{
  const streak=ui.stat('STREAK',0),best=ui.stat('BEST',Number(localStorage.getItem('arcade-higher-best')||0));let current=arcadeRand(13)+2,n=0,dead=false;const card=arcadeNode('div','arcade-v2-card',String(current));ui.board.append(card);
  function pick(high){if(dead)return;const next=arcadeRand(13)+2;card.textContent=['2','3','4','5','6','7','8','9','10','J','Q','K','A'][next-2];if((high&&next>current)||(!high&&next<current)){n++;streak(n);const v=Math.max(n,Number(localStorage.getItem('arcade-higher-best')||0));localStorage.setItem('arcade-higher-best',v);best(v);ui.say('Correct prediction!',true);}else{dead=true;finish('Wrong — next card was '+card.textContent+'. Streak: '+n);}current=next;}
  ui.btn(ui.actions,'⬆ HIGHER',()=>pick(true));ui.btn(ui.actions,'⬇ LOWER',()=>pick(false));
 };
 games.sequence=()=>{
  const level=ui.stat('LEVEL',1),field=ui.input('Enter the number');let n=1,seq='',showing=true,timer;
  function begin(){showing=true;seq=Array.from({length:3+n},()=>arcadeRand(10)).join('');ui.prompt.textContent=seq;field.value='';field.disabled=true;ui.say('Memorize the digits…');timer=setTimeout(()=>{showing=false;ui.prompt.textContent='• '.repeat(seq.length);field.disabled=false;field.focus();ui.say('Type the number from memory.');},Math.max(850,2500-n*100));timers.push(timer);}
  function check(){if(showing)return;if(field.value===seq){n++;level(n);ui.say('Perfect memory! Next level.',true);begin();}else finish('Not quite — the number was '+seq+'. Reached level '+n+'.');}
  ui.btn(ui.actions,'CHECK',check);on(field,'keydown',e=>{if(e.key==='Enter')check();});begin();
 };
 games.maze=()=>{
  const size=9,g=ui.grid(ui.board,size),walls=new Set(['1,0','1,1','3,1','4,1','6,1','6,2','2,3','3,3','5,3','7,3','1,4','5,4','1,5','3,5','7,5','3,6','4,6','6,6','2,7','6,7']);let p={x:0,y:0},done=false,moves=0;const cells=[];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const b=ui.btn(g,'',()=>move(x-p.x,y-p.y));b.classList.add('arcade-v2-cell');cells.push(b);}
  function draw(){cells.forEach((b,i)=>{const x=i%size,y=Math.floor(i/size);b.textContent=x===p.x&&y===p.y?'🟦':x===8&&y===8?'🏁':walls.has(x+','+y)?'⬛':'';});}
  function move(dx,dy){if(done)return;const x=p.x+Math.sign(dx),y=p.y+Math.sign(dy);if(x<0||y<0||x>=size||y>=size||walls.has(x+','+y))return;p={x,y};moves++;draw();if(x===8&&y===8){done=true;finish('Maze solved in '+moves+' moves!',true);}}
  on(document,'keydown',e=>{const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(m[e.key]){e.preventDefault();move(...m[e.key]);}});
  [['↑',0,-1],['←',-1,0],['↓',0,1],['→',1,0]].forEach(([s,x,y])=>ui.btn(ui.actions,s,()=>move(x,y)));draw();
 };
 games.merge=()=>{
  const score=ui.stat('SCORE',0),g=ui.grid(ui.board,4);let cells=Array(16).fill(0),pts=0,dead=false;const bs=Array.from({length:16},()=>{const b=ui.btn(g,'',()=>{});b.classList.add('arcade-v2-cell');return b;});
  function draw(){bs.forEach((b,i)=>{b.textContent=cells[i]||'';b.style.background=cells[i]?'hsl('+(190-Math.log2(cells[i])*12)+' 65% 38%)':'#102033';});}
  function spawn(){const e=cells.map((v,i)=>v?null:i).filter(v=>v!==null);if(e.length)cells[e[arcadeRand(e.length)]]=Math.random()<.9?2:4;}
  function move(dir){if(dead)return;let changed=false;for(let line=0;line<4;line++){let ids=[];for(let j=0;j<4;j++){const r=dir==='up'?j:dir==='down'?3-j:line,c=dir==='left'?j:dir==='right'?3-j:line;ids.push(r*4+c);}let v=ids.map(i=>cells[i]).filter(Boolean);for(let j=0;j<v.length-1;j++)if(v[j]===v[j+1]){v[j]*=2;pts+=v[j];v.splice(j+1,1);}while(v.length<4)v.push(0);ids.forEach((id,j)=>{if(cells[id]!==v[j])changed=true;cells[id]=v[j];});}if(changed){spawn();score(pts);draw();if(cells.includes(2048)){dead=true;finish('2048! Tile master!',true);}else if(!cells.includes(0)){dead=true;finish('Board full. Score: '+pts);}}}
  on(document,'keydown',e=>{const m={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};if(m[e.key]){e.preventDefault();move(m[e.key]);}});let sx=0,sy=0;on(g,'touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY;});on(g,'touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))>25)move(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));});spawn();spawn();draw();
 };
 games.connect=()=>{
  const turnStat=ui.stat('TURN','🔴'),g=ui.grid(ui.board,3);let cells=Array(9).fill(''),turn='🔴',over=false;const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function draw(){g.replaceChildren();cells.forEach((v,i)=>{const b=ui.btn(g,v||'·',()=>play(i));b.classList.add('arcade-v2-cell');b.disabled=!!v||over;});}
  function play(i){if(over||cells[i])return;cells[i]=turn;draw();if(lines.some(l=>l.every(k=>cells[k]===turn))){over=true;finish(turn+' connects three!',true);return;}if(cells.every(Boolean)){over=true;finish('Draw game.');return;}turn=turn==='🔴'?'🔵':'🔴';turnStat(turn);}draw();
 };
 games.scramble=()=>{
  const words=['javascript','galaxy','developer','keyboard','rocket','pixel','computer','neon','creative','browser','challenge','planet'];const score=ui.stat('SCORE',0),time=ui.stat('TIME','60s'),field=ui.input('Your answer');let pts=0,sec=60,word='',done=false;
  function next(){word=words[arcadeRand(words.length)];let mixed=arcadeShuffle(word.split('')).join('');while(mixed===word)mixed=arcadeShuffle(word.split('')).join('');ui.prompt.textContent=mixed.toUpperCase();field.value='';}
  function check(){if(done)return;if(field.value.trim().toLowerCase()===word){pts++;score(pts);ui.say('Correct — '+word+'!',true);next();}else ui.say('Try another arrangement.');}
  ui.btn(ui.actions,'CHECK',check);on(field,'keydown',e=>{if(e.key==='Enter')check();});next();every(()=>{sec--;time(sec+'s');if(!sec){done=true;finish('Time! You solved '+pts+' words.',true);}},1000);
 };
 games.quiz=()=>{
  const score=ui.stat('SCORE',0),qnum=ui.stat('QUESTION','1/5'),qs=[['Which language runs in the browser?',['Python','JavaScript','C++'],1],['How many sides does a hexagon have?',['5','6','8'],1],['Which planet is the Red Planet?',['Mars','Venus','Jupiter'],0],['What does CPU stand for?',['Central Processing Unit','Computer Power Utility','Core Program Unit'],0],['Which number is prime?',['21','27','29'],2],['What is 12 × 8?',['86','96','108'],1],['Which ocean is largest?',['Atlantic','Indian','Pacific'],2],['How many bits are in a byte?',['4','8','16'],1]];let list=arcadeShuffle(qs).slice(0,5),i=0,pts=0;
  function draw(){if(i===5){ui.prompt.textContent='Quiz complete!';ui.board.replaceChildren();finish('Final score: '+pts+'/50',true);return;}qnum((i+1)+'/5');ui.prompt.textContent=list[i][0];ui.board.replaceChildren();list[i][1].forEach((v,j)=>ui.btn(ui.board,v,()=>{if(j===list[i][2]){pts+=10;score(pts);ui.say('Correct!',true);}else ui.say('Incorrect.');i++;later(draw,350);}));}draw();
 };
 games.tap=()=>{
  const time=ui.stat('TIME','0.0s'),next=ui.stat('NEXT',1),g=ui.grid(ui.board,4);let n=1,start=0,done=false,timer;arcadeShuffle(Array.from({length:16},(_,i)=>i+1)).forEach(v=>{const b=ui.btn(g,String(v),()=>{if(done)return;if(v===n){if(!start){start=performance.now();timer=every(()=>time(((performance.now()-start)/1000).toFixed(1)+'s'),100);}b.disabled=true;b.classList.add('done');n++;next(n);if(n===17){done=true;finish('Completed in '+((performance.now()-start)/1000).toFixed(2)+' seconds!',true);}}else{b.classList.add('wrong');later(()=>b.classList.remove('wrong'),180);}});b.classList.add('arcade-v2-cell');});
  timers.push(()=>clearInterval(timer));
 };
 games.odd=()=>{
  const score=ui.stat('SCORE',0),round=ui.stat('ROUND','1/10'),sets=[[['🍎','🍌','🍇','🚗'],3],[['🐶','🐱','🐭','🌹'],3],[['⚽','🏀','🎾','🍕'],3],[['🚲','🚗','🚌','🍉'],3],[['🔴','🔵','🟢','🎸'],3],[['✈️','🚁','🚀','🍔'],3],[['1','2','3','A'],3],[['🌞','🌙','⭐','🐟'],3],[['👟','🧢','🧥','🍓'],3],[['🎹','🥁','🎸','🌳'],3]];let i=0,pts=0;
  function draw(){if(i===10){finish('Challenge complete: '+pts+'/10.',true);return;}round((i+1)+'/10');const [arr,odd]=sets[i],items=arcadeShuffle(arr.map((v,j)=>({v,odd:j===odd})));ui.prompt.textContent='Which one is different?';ui.board.replaceChildren();items.forEach(item=>ui.btn(ui.board,item.v,()=>{if(item.odd){pts++;score(pts);ui.say('Exactly right!',true);}else ui.say('Not that one.');i++;later(draw,320);}));}draw();
 };
 const run=games[id];if(run)run();ui.restart();
 return()=>{stopped=true;timers.forEach(t=>{if(typeof t==='function')t();else{clearTimeout(t);clearInterval(t);}});listeners.forEach(fn=>fn());};
}
function installArcadeV2Styles(){
 if(document.getElementById('arcade-v2-style'))return;
 const s=document.createElement('style');s.id='arcade-v2-style';
 s.textContent='.arcade-v2-wrap{max-width:820px;margin:auto;padding:clamp(12px,3vw,26px);text-align:center}.arcade-v2-stats{display:flex;justify-content:center;gap:9px;flex-wrap:wrap;margin:12px 0 20px}.arcade-v2-stat{min-width:95px;padding:10px 14px;border:1px solid #25445b;border-radius:13px;background:#0c1b2c}.arcade-v2-stat small{display:block;color:#8ca9c0;font-size:.7rem}.arcade-v2-stat b{display:block;color:#69edff;font-size:1.35rem}.arcade-v2-prompt{font-size:clamp(1.15rem,3vw,1.8rem);color:#e8faff;margin:18px 0}.arcade-v2-note{min-height:26px;color:#9bb8cd}.arcade-v2-note.good{color:#79efb8}.arcade-v2-actions{display:flex;justify-content:center;gap:9px;flex-wrap:wrap;margin:15px}.arcade-v2-button{min-height:46px;padding:10px 15px;border:1px solid #2b526b;border-radius:12px;background:linear-gradient(135deg,#152e49,#1a2040);color:#f4fbff;font-weight:700;cursor:pointer}.arcade-v2-button:hover{border-color:#53e7ff;transform:translateY(-2px)}.arcade-v2-button:disabled{opacity:.4}.arcade-v2-grid{display:grid;gap:8px;justify-content:center;max-width:520px;margin:15px auto}.arcade-v2-grid .arcade-v2-button{min-width:0}.arcade-v2-cell{width:clamp(46px,10vw,76px);height:clamp(46px,10vw,76px);padding:0;font-size:clamp(1rem,3vw,1.5rem)}.arcade-v2-cell.target,.arcade-v2-cell.lit{background:linear-gradient(135deg,#d92f83,#7533a6);box-shadow:0 0 18px #d92f83}.arcade-v2-cell.done{opacity:.2}.arcade-v2-cell.wrong{border-color:#ff557c}.arcade-v2-lane{height:220px}.arcade-v2-input{width:min(100%,280px);padding:13px;border:1px solid #365774;border-radius:12px;background:#081525;color:white;text-align:center;font-size:1.1rem;margin:12px}.arcade-v2-canvas{display:block;width:min(100%,640px);height:auto;margin:14px auto;border:1px solid #25445b;border-radius:15px;background:#071321;touch-action:pan-y}.arcade-v2-card{font-size:4rem;width:140px;margin:15px auto;padding:18px;border:1px solid #315b74;border-radius:16px;color:#71edff;background:#10243a}.arcade-v2-button.flash{filter:brightness(1.8);box-shadow:0 0 22px white}.game-select-card{transition:transform .2s,border-color .2s,box-shadow .2s}.game-select-card:hover{transform:translateY(-5px);border-color:#43ddf2;box-shadow:0 12px 30px #00cfff1c}@media(max-width:560px){.arcade-v2-wrap{padding:8px 2px}.arcade-v2-stat{min-width:76px;padding:8px}.arcade-v2-grid{gap:5px}}';
 document.head.append(s);
}
const previousStartGame=startGame;
startGame=function(id){
 if(!EXTRA_GAMES[id])return previousStartGame(id);
 stopCurrentGame();const c=getGameContainer(),p=document.getElementById('game-player');if(!c||!p)return;
 currentGameId=id;p.hidden=false;c.replaceChildren();const title=document.getElementById('game-player-title');if(title)title.textContent=EXTRA_GAMES[id][0];
 installArcadeV2Styles();activeCleanup=startExtraGame(id,c);
};
const previousInitializeGames=initializeGames;
initializeGames=function(){
 previousInitializeGames();installArcadeV2Styles();
 const grid=document.querySelector('#page-games .games-grid');
 if(grid)Object.entries(EXTRA_GAMES).forEach(([id,m])=>{if(grid.querySelector('[data-game="'+id+'"]'))return;const card=arcadeNode('button','game-select-card glass-panel');card.type='button';card.dataset.game=id;card.append(arcadeNode('div','game-icon',m[1]),arcadeNode('h3','',m[0]),arcadeNode('p','',m[2]),arcadeNode('span','mono-xs','PLAY GAME →'));card.addEventListener('click',()=>startGame(id));grid.append(card);});
 const sub=document.querySelector('#page-games .page-subtitle');if(sub)sub.textContent='26 upgraded mini-games — choose your challenge.';
 const stat=document.querySelector('#page-home .stats-grid .stat-card:last-child .stat-value');if(stat)stat.textContent='26';
};
