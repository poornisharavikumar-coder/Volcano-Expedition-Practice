const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function drawScene() {
  const { width, height } = canvas;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#2c1614');
  sky.addColorStop(0.6, '#5c2618');
  sky.addColorStop(1, '#a83c18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Volcano silhouette
  ctx.fillStyle = '#1f1210';
  ctx.beginPath();
  ctx.moveTo(width * 0.15, height);
  ctx.lineTo(width * 0.42, height * 0.32);
  ctx.lineTo(width * 0.58, height * 0.32);
  ctx.lineTo(width * 0.85, height);
  ctx.closePath();
  ctx.fill();

  // Glowing crater
  ctx.fillStyle = '#ff6b2b';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.32, width * 0.08, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ground
  ctx.fillStyle = '#140c0a';
  ctx.fillRect(0, height - 48, width, 48);

  // Ready prompt
  ctx.fillStyle = 'rgba(247, 230, 212, 0.85)';
  ctx.font = '18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Volcano Expedition Ready', width / 2, height - 18);
}

drawScene();
