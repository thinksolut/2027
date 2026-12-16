const splash = document.getElementById('splash');
const openBtn = document.getElementById('open-btn');
const card = document.getElementById('card');
const celebrateBtn = document.getElementById('celebrate');
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');

let w, h, dots = [], rockets = [], burst = [], flashes = [], tags2027 = [], lastBurst = 0;

const resize = () => {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
};

addEventListener('resize', resize);
resize();

dots = Array.from({ length: 36 }, () => ({
  x: Math.random() * w,
  y: Math.random() * h,
  r: Math.random() * 2 + 0.8,
  v: Math.random() * 0.5 + 0.2,
  gold: Math.random() > 0.75
}));

function spawn2027(cx, cy) {
  const tokens = ['2027', '<2027/>', '{2027}', '2027_'];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.35;
    const sp = Math.random() * 2.3 + 1.1;
    tags2027.push({
      text: tokens[i % tokens.length],
      x: cx,
      y: cy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1,
      size: Math.floor(Math.random() * 6) + 15,
      life: 1,
      gold: i % 2 === 0
    });
  }
}

function explode(x, y) {
  const palettes = [
    ['#9d00ff', '#e0aaff', '#ffffff'],
    ['#ffd166', '#ff9f1c', '#ffffff'],
    ['#c77dff', '#ffd166', '#9d00ff']
  ];
  const palette = palettes[Math.floor(Math.random() * palettes.length)];

  flashes.push({ x, y, r: 8, life: 1 });

  for (let i = 0; i < 64; i++) {
    const isOuter = i < 38;
    const a = isOuter ? (Math.PI * 2 * i) / 38 + (Math.random() - 0.5) * 0.08 : Math.random() * Math.PI * 2;
    const sp = isOuter ? Math.random() * 2 + 4 : Math.random() * 3 + 0.8;
    burst.push({
      x, y, px: x, py: y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 1,
      decay: Math.random() * 0.012 + 0.013,
      c: palette[i % palette.length],
      twinkle: Math.random() > 0.5
    });
  }

  spawn2027(x, y);
}

function launchFireworks(count = 4) {
  const now = performance.now();
  if (now - lastBurst < 500) return;
  lastBurst = now;

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const startX = Math.random() * w * 0.72 + w * 0.14;
      const targetY = Math.random() * h * 0.35 + h * 0.12;
      rockets.push({
        x: startX, y: h + 10, px: startX, py: h + 10,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -((h - targetY) / 34),
        targetY,
        c: i % 2 === 0 ? '#ffd166' : '#c77dff'
      });
    }, i * 180);
  }
}

(function loop() {
  ctx.clearRect(0, 0, w, h);

  for (const d of dots) {
    d.y = (d.y + d.v) % h;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = d.gold ? 'rgba(255,209,102,0.5)' : 'rgba(199,125,255,0.35)';
    ctx.fill();
  }

  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i];
    f.r += 6;
    f.life -= 0.06;
    if (f.life <= 0) { flashes.splice(i, 1); continue; }
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
    g.addColorStop(0, `rgba(255,255,255,${f.life * 0.6})`);
    g.addColorStop(0.5, `rgba(157,0,255,${f.life * 0.3})`);
    g.addColorStop(1, 'rgba(157,0,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.px = r.x; r.py = r.y;
    r.x += r.vx; r.y += r.vy;
    r.vy *= 0.985;

    ctx.strokeStyle = r.c;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(r.px, r.py);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();

    if (r.y <= r.targetY || r.vy >= -1.2) {
      explode(r.x, r.y);
      rockets.splice(i, 1);
    }
  }

  for (let i = burst.length - 1; i >= 0; i--) {
    const p = burst[i];
    p.px = p.x; p.py = p.y;
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.975;
    p.vy = p.vy * 0.975 + 0.055;
    p.life -= p.decay;
    if (p.life <= 0) { burst.splice(i, 1); continue; }

    const alpha = p.twinkle && p.life < 0.45 ? p.life * (0.4 + Math.random() * 0.6) : p.life;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.strokeStyle = p.c;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.px, p.py);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (let i = tags2027.length - 1; i >= 0; i--) {
    const t = tags2027[i];
    t.x += t.vx; t.y += t.vy;
    t.vy *= 0.98;
    t.life -= 0.015;
    if (t.life <= 0) { tags2027.splice(i, 1); continue; }

    ctx.globalAlpha = t.life;
    ctx.font = `700 ${t.size}px 'Share Tech Mono', monospace`;
    ctx.fillStyle = t.gold ? '#ffd166' : '#e0aaff';
    ctx.fillText(t.text, t.x, t.y);
    ctx.globalAlpha = 1;
  }

  requestAnimationFrame(loop);
})();

// Inclinação 3D suave no cartão ao mover o cursor
card.addEventListener('mousemove', (e) => {
  const r = card.getBoundingClientRect();
  const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
  const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
  card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
});

card.addEventListener('mouseleave', () => {
  card.style.transform = '';
});

function openCard() {
  splash.classList.add('hide');
  setTimeout(() => {
    splash.remove();
    card.classList.remove('hidden');
    explode(w / 2, h * 0.25);
    launchFireworks(3);
  }, 450);
}

openBtn.onclick = openCard;
openBtn.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openCard();
  }
};
celebrateBtn.onclick = () => launchFireworks(4);