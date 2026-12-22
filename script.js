const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const screenOverlay = document.getElementById('screenOverlay');
const statusValue = document.getElementById('statusValue');
const startBtn = document.getElementById('startBtn');
const overlayStartBtn = document.getElementById('overlayStartBtn');
const resetBtn = document.getElementById('resetBtn');

const { width, height } = canvas;
let isRunning = false;
let time = 0;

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
    x: Math.random() * width,
    y: randomY ? Math.random() * height : height - 45,
    r: 1.2 + Math.random() * 2.6,
    vy: 0.45 + Math.random() * 1.15,
    vx: (Math.random() - 0.5) * 0.6,
    alpha: 0.35 + Math.random() * 0.6,
  };
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0d0608');
  sky.addColorStop(0.42, '#240f10');
  sky.addColorStop(0.76, '#521a12');
  sky.addColorStop(1, '#8c2912');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Atmospheric volcano glow
  const glowPulse = 0.24 + Math.sin(time * 2) * 0.04;
  const craterGlow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.27,
    12,
    width * 0.5,
    height * 0.27,
    260
  );
  craterGlow.addColorStop(0, `rgba(255, 130, 36, ${glowPulse + 0.18})`);
  craterGlow.addColorStop(0.5, `rgba(220, 58, 16, ${glowPulse})`);
  craterGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = craterGlow;
  ctx.fillRect(0, 0, width, height);
}

function drawMountains() {
  // Distant ridge
  ctx.fillStyle = '#1b0d0d';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, 340);
  ctx.lineTo(140, 260);
  ctx.lineTo(280, 320);
  ctx.lineTo(450, 220);
  ctx.lineTo(620, 315);
  ctx.lineTo(780, 245);
  ctx.lineTo(width, 325);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Main volcano silhouette
  ctx.fillStyle = '#140a0a';
  ctx.beginPath();
  ctx.moveTo(110, height);
  ctx.lineTo(380, 145);
  ctx.lineTo(520, 145);
  ctx.lineTo(790, height);
  ctx.closePath();
  ctx.fill();

  // Flowing lava veins down the volcano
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

  // Glowing crater rim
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
    // Underside molten rim reflection
    ctx.fillStyle = 'rgba(255, 92, 24, 0.25)';
    ctx.fillRect(p.x + 2, p.y + p.h - 2, p.w - 4, 6);

    // Basalt body
    const rockGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    rockGrad.addColorStop(0, '#3a231e');
    rockGrad.addColorStop(1, '#1a0e0d');
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 6);
    ctx.fill();

    // Top highlight
    ctx.fillStyle = 'rgba(255, 178, 120, 0.28)';
    ctx.fillRect(p.x + 6, p.y + 2, p.w - 12, 3);
  });
}

function drawCrystals() {
  crystals.forEach((c, idx) => {
    const bob = Math.sin(time * 3 + idx * 1.4) * 5;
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
  const lavaTop = height - 58;

  // Ambient glow above lava
  const lavaGlow = ctx.createLinearGradient(0, lavaTop - 65, 0, height);
  lavaGlow.addColorStop(0, 'rgba(255, 80, 16, 0)');
  lavaGlow.addColorStop(1, 'rgba(255, 92, 20, 0.45)');
  ctx.fillStyle = lavaGlow;
  ctx.fillRect(0, lavaTop - 65, width, 123);

  // Flowing lava wave
  const lavaGrad = ctx.createLinearGradient(0, lavaTop, 0, height);
  lavaGrad.addColorStop(0, '#ffcb47');
  lavaGrad.addColorStop(0.28, '#ff6a1a');
  lavaGrad.addColorStop(0.75, '#c82b12');
  lavaGrad.addColorStop(1, '#7a1208');

  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 20) {
    const wave =
      Math.sin(x * 0.018 + time * 2.4) * 5 +
      Math.cos(x * 0.032 - time * 1.8) * 3;
    ctx.lineTo(x, lavaTop + wave);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawEmbers() {
  embers.forEach((e, i) => {
    e.y -= e.vy;
    e.x += e.vx + Math.sin(time * 2 + i) * 0.25;

    if (e.y < -10 || e.x < -10 || e.x > width + 10) {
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
  const y = 368 + Math.sin(time * 3) * 1.5;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, 390, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Simple explorer silhouette with glowing visor
  ctx.fillStyle = '#2d2424';
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 10, 20, 30, 6);
  ctx.fill();

  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(x - 2, y - 4, 9, 5);
}

function startGame() {
  isRunning = true;
  screenOverlay.classList.add('hidden');
  statusValue.textContent = 'Exploring';
}

function resetGame() {
  isRunning = false;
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

function render() {
  time += isRunning ? 0.028 : 0.018;
  ctx.clearRect(0, 0, width, height);

  drawSky();
  drawMountains();
  drawPlatforms();
  drawCrystals();
  drawExplorerMarker();
  drawLava();
  drawEmbers();

  requestAnimationFrame(render);
}

render();
