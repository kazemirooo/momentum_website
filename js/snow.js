// ===== snow.js =====
// Seasonal falling-snow overlay. Active only inside the date window below.

// Season window (month is 1-12). Spans the new year: Dec 1 -> Jan 15.
const SNOW_START = { month: 12, day: 1 };
const SNOW_END = { month: 1, day: 15 };

// Phones get a much lighter version so scrolling and the glass/blur effects stay smooth
const DESKTOP = { maxFlakes: 120, fps: 60, maxDpr: 2, pauseOnScroll: false };
const MOBILE = { maxFlakes: 22, fps: 30, maxDpr: 1, pauseOnScroll: true };

function isSnowSeason(date = new Date()) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const start = SNOW_START.month * 100 + SNOW_START.day;
  const end = SNOW_END.month * 100 + SNOW_END.day;
  // Window wraps around the new year when start > end
  return start <= end ? md >= start && md <= end : md >= start || md <= end;
}

// Pre-render one flake (white dot with a faint warm edge so it shows on the light
// pink background). Drawing this image is much cheaper than drawing circles every frame.
function makeSprite(radius, dpr) {
  const size = Math.ceil((radius + 2) * 2 * dpr);
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const c = sprite.getContext('2d');
  const mid = size / 2;
  c.beginPath();
  c.arc(mid, mid, (radius + 0.8) * dpr, 0, Math.PI * 2);
  c.fillStyle = 'rgba(74, 46, 46, 0.12)';
  c.fill();
  c.beginPath();
  c.arc(mid, mid, radius * dpr, 0, Math.PI * 2);
  c.fillStyle = '#fff';
  c.fill();
  return sprite;
}

export function initSnow() {
  if (!isSnowSeason()) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const isMobile = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
  const cfg = isMobile ? MOBILE : DESKTOP;
  const dpr = Math.min(window.devicePixelRatio || 1, cfg.maxDpr);
  const frameInterval = 1000 / cfg.fps;

  const canvas = document.createElement('canvas');
  canvas.className = 'snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // A few flake sizes, each rendered once
  const sprites = [1.2, 2, 2.8].map((r) => makeSprite(r, dpr));

  let width = 0;
  let height = 0;
  let flakes = [];
  let rafId = null;
  let lastFrame = 0;
  let scrollTimer = null;
  let scrolling = false;

  const flakeCount = () =>
    Math.round(Math.min(cfg.maxFlakes, Math.max(15, (width * height) / 12000)));

  const makeFlake = (randomY = true) => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -10,
    sprite: sprites[Math.floor(Math.random() * sprites.length)],
    vy: Math.random() * 0.6 + 0.4,       // fall speed (px per 60fps frame)
    drift: Math.random() * 0.6 - 0.3,    // horizontal drift
    phase: Math.random() * Math.PI * 2,  // sway offset
    opacity: Math.random() * 0.4 + 0.6,
  });

  const resize = () => {
    // On phones the address bar showing/hiding while scrolling fires resize with
    // only a height change. Ignore those; rebuild only when the width changes.
    const newWidth = window.innerWidth;
    if (newWidth === width) return;

    width = newWidth;
    // Tallest possible viewport, so the canvas still covers the screen when the address bar collapses
    height = Math.max(window.innerHeight, document.documentElement.clientHeight, screen.height);
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = flakeCount();
    while (flakes.length < target) flakes.push(makeFlake());
    flakes.length = target;
  };

  const draw = (now) => {
    rafId = requestAnimationFrame(draw);

    // Limit frame rate (30fps on phones)
    const elapsed = now - lastFrame;
    if (lastFrame && elapsed < frameInterval - 1) return;
    // Keep speed the same whatever the frame rate
    const dt = lastFrame ? Math.min(elapsed / 16.67, 4) : 1;
    lastFrame = now;

    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.phase += 0.01 * dt;
      f.y += f.vy * dt;
      f.x += (f.drift + Math.sin(f.phase) * 0.3) * dt;

      if (f.y > height + 10) Object.assign(f, makeFlake(false));
      if (f.x > width + 10) f.x = -10;
      if (f.x < -10) f.x = width + 10;

      const size = f.sprite.width / dpr;
      ctx.globalAlpha = f.opacity;
      ctx.drawImage(f.sprite, f.x - size / 2, f.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  };

  const start = () => {
    if (rafId || document.hidden || scrolling) return;
    lastFrame = 0;
    rafId = requestAnimationFrame(draw);
  };
  const stop = () => {
    cancelAnimationFrame(rafId);
    rafId = null;
  };

  resize();
  start();
  window.addEventListener('resize', resize);
  // Pause when the tab isn't visible to save battery
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  // On phones, freeze the snow while scrolling so the page scrolls smoothly
  if (cfg.pauseOnScroll) {
    window.addEventListener(
      'scroll',
      () => {
        scrolling = true;
        stop();
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          scrolling = false;
          start();
        }, 200);
      },
      { passive: true }
    );
  }
}
