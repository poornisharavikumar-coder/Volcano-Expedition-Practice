const LOGICAL_WIDTH = 900;
const LOGICAL_HEIGHT = 520;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const viewportFrame = canvas.parentElement;

const screenOverlay = document.getElementById('screenOverlay');
const statusValue = document.getElementById('statusValue');
const startBtn = document.getElementById('startBtn');
const overlayStartBtn = document.getElementById('overlayStartBtn');
const resetBtn = document.getElementById('resetBtn');

// Rendering system state
const renderer = {
  dpr: 1,
  displayWidth: LOGICAL_WIDTH,
  displayHeight: LOGICAL_HEIGHT,
  scaleX: 1,
  scaleY: 1,
  rafId: null,
  lastTimestamp: 0,
};

const gameState = {
  isRunning: false,
  time: 0,
};

const embers = Array.from({ length: 42 }, () => createEmber(true));

const platforms = [
  { x: 40, y: 390, w: 150, h: 24 },
  { x: 240, y: 335, w: 135, h: 22 },
  { x: 430, y: 290, w: 145, h: 22 },
  { x: 630, y: 345, w: 140, h: 22 },
  { x: 785, y: 270, w: 95, h: 22 },
];

const crystals = [
  { x: 307, y: 305 },
  { x: 502, y: 260 },
  { x: 700, y: 315 },
  { x: 832, y: 240 },
];

function createEmber(randomY = false) {
  return {
    x: Math.random() * LOGICAL_WIDTH,
    y: randomY ? Math.random() * LOGICAL_HEIGHT : LOGICAL_HEIGHT - 45,
    r: 1.2 + Math.random() * 2.6,
    vy: 0.45 + Math.random() * 1.15,
    vx: (Math.random() - 0.5) * 0.6,
    alpha: 0.35 + Math.random() * 0.6,
  };
}

/**
 * Resize the canvas backing store to match its container and device pixel ratio,
 * while preserving the logical coordinate space for consistent rendering.
 */
function resizeCanvas() {
  const rect = viewportFrame.getBoundingClientRect();
  const displayWidth = Math.max(1, Math.floor(rect.width));
  const displayHeight = Math.max(1, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  renderer.dpr = dpr;
  renderer.displayWidth = displayWidth;
  renderer.displayHeight = displayHeight;
  renderer.scaleX = displayWidth / LOGICAL_WIDTH;
  renderer.scaleY = displayHeight / LOGICAL_HEIGHT;

  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);

  // Reset transform so all draw calls use logical 900x520 coordinates
  ctx.setTransform(dpr * renderer.scaleX, 0, 0, dpr * renderer.scaleY, 0, 0);
}

function initRenderer() {
  resizeCanvas();

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(viewportFrame);
  }
  window.addEventListener('resize', resizeCanvas);

  renderer.lastTimestamp = performance.now();
  renderer.rafId = requestAnimationFrame(gameLoop);
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  sky.addColorStop(0, '#0d0608');
  sky.addColorStop(0.42, '#240f10');
  sky.addColorStop(0.76, '#521a12');
  sky.addColorStop(1, '#8c2912');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const glowPulse = 0.24 + Math.sin(gameState.time * 2) * 0.04;
  const craterGlow = ctx.createRadialGradient(
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.27,
    12,
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.27,
    260
  );
  craterGlow.addColorStop(0, `rgba(255, 130, 36, ${glowPulse + 0.18})`);
  craterGlow.addColorStop(0.5, `rgba(220, 58, 16, ${glowPulse})`);
  craterGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = craterGlow;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
}

function drawMountains() {
  ctx.fillStyle = '#1b0d0d';
  ctx.beginPath();
  ctx.moveTo(0, LOGICAL_HEIGHT);
  ctx.lineTo(0, 340);
  ctx.lineTo(140, 260);
  ctx.lineTo(280, 320);
  ctx.lineTo(450, 220);
  ctx.lineTo(620, 315);
  ctx.lineTo(780, 245);
  ctx.lineTo(LOGICAL_WIDTH, 325);
  ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#140a0a';
  ctx.beginPath();
  ctx.moveTo(110, LOGICAL_HEIGHT);
  ctx.lineTo(380, 145);
  ctx.lineTo(520, 145);
  ctx.lineTo(790, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = '#ff5a14';
  ctx.shadowBlur = 16;

  ctx.strokeStyle = '#ff6a1a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(430, 152);
  ctx.bezierCurveTo(410, 220, 445, 290, 385, 385);
  ctx.stroke();

  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(430, 152);
  ctx.bezierCurveTo(410, 220, 445, 290, 385, 385);
  ctx.stroke();

  ctx.strokeStyle = '#ff5214';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(475, 152);
  ctx.bezierCurveTo(500, 215, 480, 295, 535, 390);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = '#ff6a1a';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.ellipse(450, 145, 70, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(450, 145, 42, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlatforms() {
  platforms.forEach((p) => {
    ctx.fillStyle = 'rgba(255, 92, 24, 0.25)';
    ctx.fillRect(p.x + 2, p.y + p.h - 2, p.w - 4, 6);

    const rockGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    rockGrad.addColorStop(0, '#3a231e');
    rockGrad.addColorStop(1, '#1a0e0d');
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 6);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 178, 120, 0.28)';
    ctx.fillRect(p.x + 6, p.y + 2, p.w - 12, 3);
  });
}

function drawCrystals() {
  crystals.forEach((c, idx) => {
    const bob = Math.sin(gameState.time * 3 + idx * 1.4) * 5;
    const cy = c.y + bob;

    ctx.save();
    ctx.translate(c.x, cy);
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 16;

    ctx.fillStyle = '#ffae34';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

function drawLava() {
  const lavaTop = LOGICAL_HEIGHT - 58;

  const lavaGlow = ctx.createLinearGradient(0, lavaTop - 65, 0, LOGICAL_HEIGHT);
  lavaGlow.addColorStop(0, 'rgba(255, 80, 16, 0)');
  lavaGlow.addColorStop(1, 'rgba(255, 92, 20, 0.45)');
  ctx.fillStyle = lavaGlow;
  ctx.fillRect(0, lavaTop - 65, LOGICAL_WIDTH, 123);

  const lavaGrad = ctx.createLinearGradient(0, lavaTop, 0, LOGICAL_HEIGHT);
  lavaGrad.addColorStop(0, '#ffcb47');
  lavaGrad.addColorStop(0.28, '#ff6a1a');
  lavaGrad.addColorStop(0.75, '#c82b12');
  lavaGrad.addColorStop(1, '#7a1208');

  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.moveTo(0, LOGICAL_HEIGHT);
  for (let x = 0; x <= LOGICAL_WIDTH; x += 20) {
    const wave =
      Math.sin(x * 0.018 + gameState.time * 2.4) * 5 +
      Math.cos(x * 0.032 - gameState.time * 1.8) * 3;
    ctx.lineTo(x, lavaTop + wave);
  }
  ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function updateAndDrawEmbers(dt) {
  const step = dt * 60;
  embers.forEach((e, i) => {
    e.y -= e.vy * step;
    e.x += (e.vx + Math.sin(gameState.time * 2 + i) * 0.25) * step;

    if (e.y < -10 || e.x < -10 || e.x > LOGICAL_WIDTH + 10) {
      embers[i] = createEmber(false);
    }

    ctx.save();
    ctx.globalAlpha = e.alpha;
    ctx.fillStyle = i % 3 === 0 ? '#ffd166' : '#ff7b24';
    ctx.shadowColor = '#ff5a14';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawExplorerMarker() {
  const x = 115;
  const y = 368 + Math.sin(gameState.time * 3) * 1.5;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, 390, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d2424';
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 10, 20, 30, 6);
  ctx.fill();

  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(x - 2, y - 4, 9, 5);
}

function update(dt) {
  gameState.time += dt * (gameState.isRunning ? 1.5 : 1);
}

function render(dt) {
  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  drawSky();
  drawMountains();
  drawPlatforms();
  drawCrystals();
  drawExplorerMarker();
  drawLava();
  updateAndDrawEmbers(dt);
}

function gameLoop(timestamp) {
  const rawDt = (timestamp - renderer.lastTimestamp) / 1000;
  renderer.lastTimestamp = timestamp;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  update(dt);
  render(dt);

  renderer.rafId = requestAnimationFrame(gameLoop);
}

function startGame() {
  gameState.isRunning = true;
  screenOverlay.classList.add('hidden');
  statusValue.textContent = 'Exploring';
}

function resetGame() {
  gameState.isRunning = false;
  screenOverlay.classList.remove('hidden');
  statusValue.textContent = 'Ready';
}

startBtn.addEventListener('click', startGame);
overlayStartBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', resetGame);

window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    resetGame();
  }
});

initRenderer();
