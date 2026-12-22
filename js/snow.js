// ===== snow.js =====
// Seasonal falling-snow overlay. Active only inside the date window below.

// Season window (month is 1-12). Spans the new year: Dec 1 -> Jan 15.
const SNOW_START = { month: 12, day: 1 };
const SNOW_END = { month: 1, day: 15 };

function isSnowSeason(date = new Date()) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const start = SNOW_START.month * 100 + SNOW_START.day;
  const end = SNOW_END.month * 100 + SNOW_END.day;
  // Window wraps around the new year when start > end
  return start <= end ? md >= start && md <= end : md >= start || md <= end;
}

export function initSnow() {
  if (!isSnowSeason()) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let flakes = [];
  let rafId = null;

  const flakeCount = () => Math.round(Math.min(120, (window.innerWidth * window.innerHeight) / 12000));

  const makeFlake = (randomY = true) => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -10,
    r: Math.random() * 2.5 + 1,          // radius
    vy: Math.random() * 0.6 + 0.4,       // fall speed
    drift: Math.random() * 0.6 - 0.3,    // horizontal drift
    phase: Math.random() * Math.PI * 2,  // sway offset
    opacity: Math.random() * 0.4 + 0.6,
  });

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = flakeCount();
    while (flakes.length < target) flakes.push(makeFlake());
    flakes.length = target;
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.phase += 0.01;
      f.y += f.vy;
      f.x += f.drift + Math.sin(f.phase) * 0.3;

      if (f.y > height + 10) Object.assign(f, makeFlake(false));
      if (f.x > width + 10) f.x = -10;
      if (f.x < -10) f.x = width + 10;

      // Faint warm outline so white flakes stay visible on the light pink background
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r + 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(74, 46, 46, ${0.12 * f.opacity})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();
    }
    rafId = requestAnimationFrame(draw);
  };

  const start = () => { if (!rafId) rafId = requestAnimationFrame(draw); };
  const stop = () => { cancelAnimationFrame(rafId); rafId = null; };

  resize();
  start();
  window.addEventListener('resize', resize);
  // Pause when the tab isn't visible to save battery
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}
