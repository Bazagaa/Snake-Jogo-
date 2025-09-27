(function(){
  // Premium Snake - single-file, no deps
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const highEl = document.getElementById('high');
  const overlay = document.getElementById('ui-overlay');
  const panel = document.getElementById('panel');
  const mobileControls = document.getElementById('mobile-controls');

  const TILE = 20;
  const COLS = Math.floor(canvas.width / TILE);
  const ROWS = Math.floor(canvas.height / TILE);

  let snake = [];
  let dir = {x:0,y:0};
  let nextDir = {x:0,y:0};
  let food = {x:0,y:0};
  let running = false;
  let score = 0;
  let high = 0;
  let tickId = null;
  let speed = 110;
  let awaitingRestart = false;

  function showOverlay(html, opts = {}){
    // opts.minimal -> keep the minimal styling (transparent look)
    if(!opts.minimal) panel.classList.remove('minimal');
    panel.innerHTML = html;
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden','false');
  }
  function hideOverlay(){
    overlay.classList.add('hidden');
    panel.classList.remove('minimal');
    overlay.setAttribute('aria-hidden','true');
  }

  function randomCell(){ return { x: Math.floor(Math.random()*COLS), y: Math.floor(Math.random()*ROWS) }; }

  function placeFood(){
    for(let i=0;i<1000;i++){
      const f = randomCell();
      if(!snake.some(s=>s.x===f.x && s.y===f.y)){ food = f; return; }
    }
    food = randomCell();
  }

  function loadHigh(){
    try{ high = parseInt(localStorage.getItem('snake_high')||'0',10) || 0; }catch(e){ high = 0 }
    highEl.textContent = high;
  }
  function saveHigh(){ try{ localStorage.setItem('snake_high', String(high)); }catch(e){} highEl.textContent = high; }

  function resetState(){
    snake = [{ x: Math.floor(COLS/2), y: Math.floor(ROWS/2) }];
    dir = {x:0,y:0}; nextDir = {x:0,y:0};
    score = 0; scoreEl.textContent = score;
    speed = 110; running = false; clearTimeout(tickId);
    loadHigh(); placeFood(); draw();
    // show minimal start hint (transparent panel)
    awaitingRestart = false;
    panel.classList.add('minimal');
    showOverlay(`
      <div style="padding:14px;">
        <h3>Pressione qualquer tecla para iniciar</h3>
        <p style="color:var(--muted);font-size:13px;margin-top:8px">Use setas ou W/A/S/D — swipe no mobile</p>
      </div>
    `, { minimal: true });
  }

  function renderMenu(){
    // menu principal (usado também por ESC)
    showOverlay(`
      <div class="menu-content">
        <h2>Snake — Premium</h2>
        <p>Highscore: ${high}</p>
        <div class="controls">
          <button id="resume" class="control-btn">Retomar</button>
          <button id="restart" class="control-btn">Reiniciar</button>
          <button id="how" class="control-btn">Como jogar</button>
        </div>
      </div>
    `);
  }

  function start(){ if(running) return; running = true; hideOverlay(); tick(); }

  function tick(){
    if(!running) return;
    // apply nextDir preventing direct reverse
    if(!(nextDir.x === -dir.x && nextDir.y === -dir.y)){
      if(nextDir.x !== 0 || nextDir.y !== 0) dir = nextDir;
    }
    const head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
    if(snake.some(s=>s.x===head.x && s.y===head.y)){ return endGame(); }
    snake.unshift(head);
    if(head.x === food.x && head.y === food.y){ score++; scoreEl.textContent = score; placeFood(); speed = Math.max(40, speed-3); }
    else snake.pop();
    draw();
    tickId = setTimeout(tick, speed);
  }

  function pause(){ if(!running) return; running = false; clearTimeout(tickId); showOverlay(`<h2>Pausado</h2><div class="controls"><button id="resume" class="control-btn">Retomar</button><button id="menu" class="control-btn">Menu</button></div>`); }

  function endGame(){
    running = false;
    clearTimeout(tickId);
    if(score > high){ high = score; saveHigh(); }
    // show minimal game over prompt
    awaitingRestart = true;
    showGameOverPrompt();
  }

  // Show Game Over as minimal prompt (press any key to restart)
  function showGameOverPrompt(){
    // keep minimal panel and instruct to press any key to restart
    panel.classList.add('minimal');
    showOverlay(`
      <div style="padding:10px; text-align:center;">
        <h3>Game Over</h3>
        <p style="color:var(--muted);margin:6px 0;">Score: ${score} — High: ${high}</p>
        <p style="color:var(--muted);font-size:13px;margin-top:6px">Pressione qualquer tecla para jogar novamente</p>
      </div>
    `, { minimal: true });
  }

  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    // background
    ctx.fillStyle = '#06111a'; ctx.fillRect(0,0,canvas.width,canvas.height);
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,0.02)'; ctx.lineWidth = 1;
    for(let x=0;x<=COLS;x++){ ctx.beginPath(); ctx.moveTo(x*TILE,0); ctx.lineTo(x*TILE,canvas.height); ctx.stroke(); }
    for(let y=0;y<=ROWS;y++){ ctx.beginPath(); ctx.moveTo(0,y*TILE); ctx.lineTo(canvas.width,y*TILE); ctx.stroke(); }
  // food (agora branco)
  ctx.fillStyle = '#ffffff'; ctx.fillRect(food.x*TILE+3, food.y*TILE+3, TILE-6, TILE-6);
    // snake
    for(let i=0;i<snake.length;i++){
      const s = snake[i];
      const grad = ctx.createLinearGradient(s.x*TILE, s.y*TILE, s.x*TILE+TILE, s.y*TILE+TILE);
      grad.addColorStop(0, i===0? '#3ee3a7' : '#0b6f4b');
      grad.addColorStop(1, i===0? '#1fbf7a' : '#084b32');
      ctx.fillStyle = grad; ctx.fillRect(s.x*TILE+2, s.y*TILE+2, TILE-4, TILE-4);
    }
  }

  // Keyboard
  window.addEventListener('keydown', e=>{
    const k = e.key;
    // ESC abre menu
    if(k === 'Escape'){
      if(running){ pause(); } else { renderMenu(); }
      return;
    }

    // se estamos aguardando restart, qualquer tecla reinicia uma vez
    if(awaitingRestart){
      resetState();
      // se o usuário forneceu uma direção nessa tecla, ela já estará em nextDir
      if(nextDir.x === 0 && nextDir.y === 0) nextDir = {x:1,y:0};
      start();
      return;
    }

    // movimentos
    if(['ArrowUp','w','W'].includes(k)) nextDir = {x:0,y:-1};
    if(['ArrowDown','s','S'].includes(k)) nextDir = {x:0,y:1};
    if(['ArrowLeft','a','A'].includes(k)) nextDir = {x:-1,y:0};
    if(['ArrowRight','d','D'].includes(k)) nextDir = {x:1,y:0};

    // qualquer tecla inicia o jogo (se não estiver rodando)
    if(!running){
      // se o usuário não moveu, começa para direita por padrão
      if(nextDir.x === 0 && nextDir.y === 0) nextDir = {x:1,y:0};
      start();
    }
  });

  // Touch swipe
  let touchStart = null;
  canvas.addEventListener('touchstart', e=>{ const t = e.touches[0]; touchStart = {x: t.clientX, y: t.clientY}; });
  canvas.addEventListener('touchend', e=>{
    if(!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    if(Math.abs(dx) > Math.abs(dy)){
      if(dx > 20) nextDir = {x:1,y:0}; else if(dx < -20) nextDir = {x:-1,y:0};
    } else {
      if(dy > 20) nextDir = {x:0,y:1}; else if(dy < -20) nextDir = {x:0,y:-1};
    }
    touchStart = null;
    if(!running && (nextDir.x !== 0 || nextDir.y !== 0)) start();
  });

  // Overlay clicks
  overlay.addEventListener('click', e=>{
    const id = e.target.id;
    if(id==='start') start();
    if(id==='how') showOverlay(`
      <div style="text-align:left;max-width:420px;margin:0 auto">
        <h3>Como jogar</h3>
        <ol style="text-align:left;color:var(--muted);">
          <li>Use as setas do teclado ou W/A/S/D para mover a cobrinha.</li>
          <li>Colete a comida (quadrado vermelho) para ganhar pontos — cada comida aumenta o tamanho.</li>
          <li>Se a cobrinha colidir com o próprio corpo, é Game Over.</li>
          <li>Você pode pausar pressionando <strong>P</strong> ou abrir o menu com <strong>Esc</strong>.</li>
          <li>Em dispositivos móveis, faça swipe sobre o canvas para controlar.</li>
        </ol>
        <p style="color:var(--muted)">Dica: Não rode direto contra si mesmo e use o wrap-around a seu favor.</p>
        <div class="controls"><button id="back" class="control-btn">Voltar</button></div>
      </div>
    `);
    if(id==='back' || id==='menu' || id==='menuBtn') { resetState(); }
    if(id==='restart'){ resetState(); start(); }
    if(id==='resume'){ hideOverlay(); start(); }
  });

  // Mobile controls
  if(mobileControls){
    mobileControls.addEventListener('click', e=>{
      const d = e.target.getAttribute('data-dir');
      if(!d) return;
      if(d==='up') nextDir = {x:0,y:-1};
      if(d==='down') nextDir = {x:0,y:1};
      if(d==='left') nextDir = {x:-1,y:0};
      if(d==='right') nextDir = {x:1,y:0};
      if(!running) start();
    });
  }

  // Responsive
  function updateMobileVisibility(){ if(!mobileControls) return; if(window.innerWidth <= 720) mobileControls.classList.remove('hidden'); else mobileControls.classList.add('hidden'); }
  window.addEventListener('resize', updateMobileVisibility);

  // Boot
  loadHigh(); resetState(); updateMobileVisibility();
})();
