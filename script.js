const LOGICAL_WIDTH = 900;
const LOGICAL_HEIGHT = 520;
const LAVA_LEVEL = LOGICAL_HEIGHT - 56;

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

// Safe playable area inside the rocky walls, ceiling, and above the lava
const BOUNDS = {
  minX: 60,
  maxX: LOGICAL_WIDTH - 60,
  minY: 64,
  maxY: LAVA_LEVEL - 4,
};

// Track currently pressed movement keys
const keys = {
  left: false,
  right: false,
  up: false,
  down: false,
};

// Explorer character with basic position and movement properties
const playerStart = { x: 96, y: 330 };
const player = {
  x: playerStart.x,
  y: playerStart.y,
  width: 28,
  height: 48,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: true,
  speed: 220,
  jumpPower: 460,
};

const embers = Array.from({ length: 48 }, () => createEmber(true));

// Safe walking platforms inside the volcanic room
const platforms = [
  { x: 34, y: 378, w: 170, h: 32, kind: 'ledge' },
  { x: 248, y: 332, w: 120, h: 24, kind: 'rock' },
  { x: 406, y: 286, w: 148, h: 26, kind: 'bridge' },
  { x: 594, y: 342, w: 112, h: 24, kind: 'rock' },
  { x: 718, y: 268, w: 148, h: 30, kind: 'ledge' },
  { x: 286, y: 214, w: 92, h: 20, kind: 'rock' },
];

const crystals = [
  { x: 308, y: 300 },
  { x: 332, y: 184 },
  { x: 480, y: 254 },
  { x: 650, y: 310 },
  { x: 792, y: 236 },
];

const bubbles = Array.from({ length: 10 }, () => createLavaBubble());

function createEmber(randomY = false) {
  return {
    x: 40 + Math.random() * (LOGICAL_WIDTH - 80),
    y: randomY ? 60 + Math.random() * (LAVA_LEVEL - 80) : LAVA_LEVEL - 4,
    r: 1.2 + Math.random() * 2.5,
    vy: 0.4 + Math.random() * 1.1,
    vx: (Math.random() - 0.5) * 0.55,
    alpha: 0.35 + Math.random() * 0.6,
  };
}

function createLavaBubble() {
  return {
    x: 60 + Math.random() * (LOGICAL_WIDTH - 120),
    phase: Math.random() * Math.PI * 2,
    speed: 1.4 + Math.random() * 1.8,
    maxR: 4 + Math.random() * 6,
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

function drawRoomBackdrop() {
  // Deep volcanic cavern interior
  const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  bg.addColorStop(0, '#0f0809');
  bg.addColorStop(0.5, '#1e0e0e');
  bg.addColorStop(0.84, '#3d1510');
  bg.addColorStop(1, '#752010');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Subtle back-wall basalt pillars for depth
  ctx.fillStyle = '#180c0c';
  const pillars = [
    { x: 145, w: 68 },
    { x: 360, w: 54 },
    { x: 548, w: 72 },
    { x: 702, w: 58 },
  ];
  pillars.forEach((p) => {
    ctx.fillRect(p.x, 0, p.w, LOGICAL_HEIGHT);
  });

  // Warm ambient glow bouncing up from the lava floor
  const pulse = 0.28 + Math.sin(gameState.time * 2.2) * 0.04;
  const ambient = ctx.createRadialGradient(
    LOGICAL_WIDTH * 0.5,
    LAVA_LEVEL + 20,
    40,
    LOGICAL_WIDTH * 0.5,
    LAVA_LEVEL - 40,
    520
  );
  ambient.addColorStop(0, `rgba(255, 108, 28, ${pulse})`);
  ambient.addColorStop(0.55, `rgba(180, 46, 14, ${pulse * 0.45})`);
  ambient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Back-wall glowing lava cracks
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = '#ff5a14';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = 'rgba(255, 110, 34, 0.55)';
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.moveTo(182, 95);
  ctx.lineTo(170, 150);
  ctx.lineTo(192, 208);
  ctx.lineTo(178, 275);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(582, 70);
  ctx.lineTo(596, 132);
  ctx.lineTo(572, 198);
  ctx.lineTo(588, 260);
  ctx.stroke();
  ctx.restore();
}

function drawRockyWalls() {
  // Left rocky wall
  const leftGrad = ctx.createLinearGradient(0, 0, 68, 0);
  leftGrad.addColorStop(0, '#0d0707');
  leftGrad.addColorStop(0.75, '#261412');
  leftGrad.addColorStop(1, '#3b1e18');
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(54, 0);
  ctx.lineTo(42, 68);
  ctx.lineTo(62, 138);
  ctx.lineTo(38, 210);
  ctx.lineTo(56, 286);
  ctx.lineTo(36, 360);
  ctx.lineTo(58, 430);
  ctx.lineTo(44, LOGICAL_HEIGHT);
  ctx.lineTo(0, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Right rocky wall
  const rightGrad = ctx.createLinearGradient(LOGICAL_WIDTH, 0, LOGICAL_WIDTH - 68, 0);
  rightGrad.addColorStop(0, '#0d0707');
  rightGrad.addColorStop(0.75, '#261412');
  rightGrad.addColorStop(1, '#3b1e18');
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(LOGICAL_WIDTH, 0);
  ctx.lineTo(LOGICAL_WIDTH - 58, 0);
  ctx.lineTo(LOGICAL_WIDTH - 40, 74);
  ctx.lineTo(LOGICAL_WIDTH - 64, 152);
  ctx.lineTo(LOGICAL_WIDTH - 36, 224);
  ctx.lineTo(LOGICAL_WIDTH - 58, 304);
  ctx.lineTo(LOGICAL_WIDTH - 42, 378);
  ctx.lineTo(LOGICAL_WIDTH - 62, 442);
  ctx.lineTo(LOGICAL_WIDTH - 46, LOGICAL_HEIGHT);
  ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Ceiling with stalactites
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, 72);
  ceilGrad.addColorStop(0, '#090505');
  ceilGrad.addColorStop(1, '#2a1512');
  ctx.fillStyle = ceilGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(LOGICAL_WIDTH, 0);
  ctx.lineTo(LOGICAL_WIDTH, 38);
  ctx.lineTo(820, 48);
  ctx.lineTo(776, 30);
  ctx.lineTo(732, 62);
  ctx.lineTo(682, 32);
  ctx.lineTo(615, 50);
  ctx.lineTo(564, 28);
  ctx.lineTo(506, 68);
  ctx.lineTo(458, 34);
  ctx.lineTo(392, 54);
  ctx.lineTo(334, 26);
  ctx.lineTo(278, 60);
  ctx.lineTo(222, 30);
  ctx.lineTo(164, 52);
  ctx.lineTo(110, 28);
  ctx.lineTo(56, 48);
  ctx.lineTo(0, 36);
  ctx.closePath();
  ctx.fill();

  // Warm rim highlight on inner rock edges from the lava glow
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 118, 42, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 68);
  ctx.lineTo(62, 138);
  ctx.lineTo(38, 210);
  ctx.lineTo(56, 286);
  ctx.lineTo(36, 360);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(LOGICAL_WIDTH - 40, 74);
  ctx.lineTo(LOGICAL_WIDTH - 64, 152);
  ctx.lineTo(LOGICAL_WIDTH - 36, 224);
  ctx.lineTo(LOGICAL_WIDTH - 58, 304);
  ctx.lineTo(LOGICAL_WIDTH - 42, 378);
  ctx.stroke();
  ctx.restore();
}

function drawExitPortal() {
  const x = 804;
  const y = 268;

  ctx.save();
  // Stone arch frame
  ctx.fillStyle = '#2b1916';
  ctx.strokeStyle = '#ff9238';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 24, y - 62, 48, 62, [24, 24, 4, 4]);
  ctx.fill();
  ctx.stroke();

  // Glowing interior
  const glow = ctx.createRadialGradient(x, y - 28, 4, x, y - 28, 30);
  glow.addColorStop(0, 'rgba(255, 224, 130, 0.9)');
  glow.addColorStop(0.55, 'rgba(255, 122, 32, 0.65)');
  glow.addColorStop(1, 'rgba(120, 24, 8, 0.15)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.roundRect(x - 17, y - 55, 34, 55, [18, 18, 2, 2]);
  ctx.fill();
  ctx.restore();
}

function drawPlatforms() {
  platforms.forEach((p) => {
    // Underside molten light bounce
    ctx.fillStyle = 'rgba(255, 96, 28, 0.28)';
    ctx.fillRect(p.x + 3, p.y + p.h - 2, p.w - 6, 5);

    // Jagged basalt rock underside for floating platforms
    if (p.kind === 'rock') {
      ctx.fillStyle = '#1b0f0e';
      ctx.beginPath();
      ctx.moveTo(p.x + 6, p.y + p.h - 2);
      ctx.lineTo(p.x + p.w * 0.28, p.y + p.h + 14);
      ctx.lineTo(p.x + p.w * 0.56, p.y + p.h + 8);
      ctx.lineTo(p.x + p.w * 0.78, p.y + p.h + 16);
      ctx.lineTo(p.x + p.w - 8, p.y + p.h - 2);
      ctx.closePath();
      ctx.fill();
    }

    // Main safe stone platform body
    const rockGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    rockGrad.addColorStop(0, '#5a3c32');
    rockGrad.addColorStop(0.35, '#3b241f');
    rockGrad.addColorStop(1, '#1d1110');
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 6);
    ctx.fill();

    // Stone border
    ctx.strokeStyle = 'rgba(255, 168, 112, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Bright safe walking surface stripe
    ctx.fillStyle = p.kind === 'bridge' ? '#c98e62' : '#9c7258';
    ctx.beginPath();
    ctx.roundRect(p.x + 3, p.y + 1, p.w - 6, 5, 3);
    ctx.fill();

    // Subtle stone block seams
    ctx.fillStyle = 'rgba(18, 8, 8, 0.45)';
    for (let sx = p.x + 28; sx < p.x + p.w - 16; sx += 30) {
      ctx.fillRect(sx, p.y + 6, 2, p.h - 8);
    }
  });
}

function drawCrystals() {
  crystals.forEach((c, idx) => {
    const bob = Math.sin(gameState.time * 3 + idx * 1.4) * 4.5;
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
  // Glowing haze rising above lava
  const haze = ctx.createLinearGradient(0, LAVA_LEVEL - 70, 0, LAVA_LEVEL + 10);
  haze.addColorStop(0, 'rgba(255, 84, 18, 0)');
  haze.addColorStop(1, 'rgba(255, 102, 24, 0.48)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, LAVA_LEVEL - 70, LOGICAL_WIDTH, 80);

  // Flowing lava wave surface
  const lavaGrad = ctx.createLinearGradient(0, LAVA_LEVEL, 0, LOGICAL_HEIGHT);
  lavaGrad.addColorStop(0, '#ffd15c');
  lavaGrad.addColorStop(0.24, '#ff731d');
  lavaGrad.addColorStop(0.7, '#c42810');
  lavaGrad.addColorStop(1, '#6f0f06');

  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.moveTo(0, LOGICAL_HEIGHT);
  for (let x = 0; x <= LOGICAL_WIDTH; x += 18) {
    const wave =
      Math.sin(x * 0.02 + gameState.time * 2.5) * 4.5 +
      Math.cos(x * 0.036 - gameState.time * 1.9) * 2.8;
    ctx.lineTo(x, LAVA_LEVEL + wave);
  }
  ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Animated lava bubbles
  bubbles.forEach((b) => {
    const t = (Math.sin(gameState.time * b.speed + b.phase) + 1) * 0.5;
    const r = 1.5 + t * b.maxR;
    const alpha = 0.25 + (1 - t) * 0.65;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffe28a';
    ctx.beginPath();
    ctx.arc(b.x, LAVA_LEVEL + 6 - t * 6, r, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  });
}

function updateAndDrawEmbers(dt) {
  const step = dt * 60;
  embers.forEach((e, i) => {
    e.y -= e.vy * step;
    e.x += (e.vx + Math.sin(gameState.time * 2 + i) * 0.22) * step;

    if (e.y < 36 || e.x < 40 || e.x > LOGICAL_WIDTH - 40) {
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

function drawExplorer() {
  const { x, y, width, height, facing } = player;
  const centerX = x + width / 2;
  const footY = y + height;
  const bob = Math.sin(gameState.time * 3.2) * 1.4;

  // Ground shadow on the platform
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(centerX, footY + 1, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(centerX, footY + bob);
  ctx.scale(facing, 1);

  // Backpack
  ctx.fillStyle = '#6e472b';
  ctx.strokeStyle = '#3b2414';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-16, -33, 10, 20, 3);
  ctx.fill();
  ctx.stroke();

  // Legs / trousers
  ctx.fillStyle = '#3c4147';
  ctx.beginPath();
  ctx.roundRect(-8, -14, 7, 11, 2);
  ctx.roundRect(1, -14, 7, 11, 2);
  ctx.fill();

  // Adventure boots
  ctx.fillStyle = '#4a2e19';
  ctx.beginPath();
  ctx.roundRect(-9, -6, 9, 6, 2);
  ctx.roundRect(1, -6, 10, 6, 2);
  ctx.fill();

  // Adventure jacket / tunic
  ctx.fillStyle = '#c89d54';
  ctx.strokeStyle = '#6e4e1f';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-10, -34, 20, 22, 5);
  ctx.fill();
  ctx.stroke();

  // Leather belt & brass buckle
  ctx.fillStyle = '#4a2e19';
  ctx.fillRect(-10, -19, 20, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, -19.5, 5, 5);

  // Scarf / bandana accent for visibility
  ctx.fillStyle = '#d94826';
  ctx.beginPath();
  ctx.roundRect(-9, -35, 18, 5, 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#f2c6a0';
  ctx.beginPath();
  ctx.arc(0, -41, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#241715';
  ctx.beginPath();
  ctx.arc(4, -41.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Explorer hat (brim + crown)
  ctx.fillStyle = '#6b4226';
  ctx.beginPath();
  ctx.ellipse(0, -46.5, 13, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(-7.5, -54, 15, 8.5, [5, 5, 1, 1]);
  ctx.fill();

  // Hatband
  ctx.fillStyle = '#3b2414';
  ctx.fillRect(-7.5, -48.5, 15, 2.5);

  // Small glowing headlamp on front of hat
  ctx.save();
  ctx.shadowColor = '#ffe28a';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(6.5, -48, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function updatePlayer(dt) {
  let moveX = 0;
  let moveY = 0;

  if (keys.left) moveX -= 1;
  if (keys.right) moveX += 1;
  if (keys.up) moveY -= 1;
  if (keys.down) moveY += 1;

  // Normalize diagonal movement speed
  if (moveX !== 0 && moveY !== 0) {
    const invLen = 1 / Math.SQRT2;
    moveX *= invLen;
    moveY *= invLen;
  }

  player.vx = moveX * player.speed;
  player.vy = moveY * player.speed;

  if (moveX !== 0) {
    player.facing = moveX > 0 ? 1 : -1;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep explorer inside the volcanic room boundaries
  player.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX - player.width, player.x));
  player.y = Math.max(BOUNDS.minY, Math.min(BOUNDS.maxY - player.height, player.y));
}

function update(dt) {
  gameState.time += dt * (gameState.isRunning ? 1.45 : 1);
  if (gameState.isRunning) {
    updatePlayer(dt);
  }
}

function render(dt) {
  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  drawRoomBackdrop();
  drawExitPortal();
  drawPlatforms();
  drawCrystals();
  drawExplorer();
  drawLava();
  drawRockyWalls();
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
  player.x = playerStart.x;
  player.y = playerStart.y;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  keys.left = false;
  keys.right = false;
  keys.up = false;
  keys.down = false;
  screenOverlay.classList.remove('hidden');
  statusValue.textContent = 'Ready';
}

function setKeyState(key, isPressed) {
  switch (key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      keys.left = isPressed;
      return true;
    case 'ArrowRight':
    case 'd':
    case 'D':
      keys.right = isPressed;
      return true;
    case 'ArrowUp':
    case 'w':
    case 'W':
      keys.up = isPressed;
      return true;
    case 'ArrowDown':
    case 's':
    case 'S':
      keys.down = isPressed;
      return true;
    default:
      return false;
  }
}

startBtn.addEventListener('click', startGame);
overlayStartBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', resetGame);

window.addEventListener('keydown', (e) => {
  if (setKeyState(e.key, true) && gameState.isRunning) {
    e.preventDefault();
  }
  if (e.key === 'r' || e.key === 'R') {
    resetGame();
  }
});

window.addEventListener('keyup', (e) => {
  setKeyState(e.key, false);
});

window.addEventListener('blur', () => {
  keys.left = false;
  keys.right = false;
  keys.up = false;
  keys.down = false;
});

initRenderer();
