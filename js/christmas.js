// ===== christmas.js =====
// Seasonal Christmas decorations: lights under the menu, a Santa hat on the logo
// and hanging ornaments in the homepage hero. Uses the same date window as the snow.
// All motion is CSS (opacity/transform only), so it stays smooth on phones.

import { isSnowSeason } from './snow.js?v=5';

// Classic Christmas, tuned to sit beside the salon's pink and cocoa brown
const COLORS = ['#b3122e', '#d4a537', '#1d6b45']; // cranberry, antique gold, pine

const SANTA_HAT = `
<svg class="xmas-hat" viewBox="0 0 64 60" aria-hidden="true">
  <path d="M10 44 C12 22 28 6 46 10 C54 12 60 20 58 30 L52 30 C50 22 44 19 39 23 C38 30 42 37 46 44 Z" fill="#b3122e"/>
  <path d="M14 40 C18 26 28 16 40 15" stroke="#d63a52" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.6"/>
  <rect x="4" y="40" width="48" height="13" rx="6.5" fill="#fff" stroke="#e6e0dc" stroke-width="1"/>
  <circle cx="56" cy="33" r="7" fill="#fff" stroke="#e6e0dc" stroke-width="1"/>
</svg>`;

const isMobile = () => window.matchMedia('(max-width: 768px)').matches;

// ----- Lights under the menu -----
function buildLights(container) {
  const count = Math.max(6, Math.round(container.offsetWidth / (isMobile() ? 42 : 55)));

  // Wire: one sagging curve between each bulb
  let path = 'M0 2';
  for (let i = 0; i < count; i++) {
    const mid = ((i + 0.5) / count) * 100;
    const end = ((i + 1) / count) * 100;
    path += ` Q${mid} 14 ${end} 2`;
  }

  let bulbs = '';
  for (let i = 0; i < count; i++) {
    const color = COLORS[i % COLORS.length];
    const delay = (Math.random() * 4).toFixed(2);
    const duration = (2.6 + Math.random() * 2).toFixed(2);
    bulbs += `<span class="xmas-bulb" style="left:${((i + 0.5) / count) * 100}%;--bulb:${color};animation-delay:-${delay}s;animation-duration:${duration}s"></span>`;
  }

  container.innerHTML = `
    <svg class="xmas-wire" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
      <path d="${path}" vector-effect="non-scaling-stroke"/>
    </svg>${bulbs}`;
}

function addLights() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  const lights = document.createElement('div');
  lights.className = 'xmas-lights';
  lights.setAttribute('aria-hidden', 'true');
  nav.appendChild(lights);
  buildLights(lights);

  // Rebuild only when the width changes (phones fire resize while scrolling)
  let lastWidth = window.innerWidth;
  let timer = null;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(() => buildLights(lights), 200);
  });
}

// ----- Santa hat on the woman's head in the logo -----
// The img is wrapped in a box the same size as the image, so the hat can be placed
// in percentages of the logo (see .xmas-hat in styles.css) and stays on her head
// at every logo size.
function addSantaHat() {
  const logoLink = document.querySelector('nav .container > a');
  const img = logoLink && logoLink.querySelector('img');
  if (!img) return;

  const box = document.createElement('span');
  box.className = 'xmas-logo-box';
  img.replaceWith(box);
  box.append(img);
  box.insertAdjacentHTML('beforeend', SANTA_HAT);
}

// ----- Hanging ornaments -----
// left %, string length (px), ball size (px). Kept to the sides so they never cover titles.
const ORNAMENTS = {
  // Homepage hero: the fullest set
  home: {
    desktop: [[5, 120, 38], [12, 60, 30], [20, 160, 34], [80, 150, 34], [88, 70, 30], [95, 115, 38]],
    // Phones: at the very edges, hanging past the eyebrow text to sit beside the title
    mobile: [[3, 125, 16], [97, 150, 16]],
    // the hero's own fade-ups end at ~1.4s; drop in right after
    startDelay: 1.1,
  },
  // Other pages' title sections: a small, quieter set
  page: {
    desktop: [[6, 70, 28], [13, 35, 22], [87, 45, 24], [94, 80, 28]],
    mobile: [[4, 22, 16], [96, 36, 18]],
    startDelay: 0.3,
  },
};

function hangOrnaments(target, { desktop, mobile, startDelay }) {
  const wrap = document.createElement('div');
  wrap.className = 'xmas-ornaments';
  wrap.setAttribute('aria-hidden', 'true');

  (isMobile() ? mobile : desktop).forEach(([left, length, size], i) => {
    const color = COLORS[i % COLORS.length];
    const sway = (4 + Math.random() * 2).toFixed(2);
    // Drop in one after another, then sway gently
    const drop = (startDelay + i * 0.12).toFixed(2);
    wrap.insertAdjacentHTML(
      'beforeend',
      `<div class="xmas-ornament" style="left:${left}%;--string:${length}px;--size:${size}px;--ball:${color};--drop-delay:${drop}s;--sway:${sway}s">
        <div class="xmas-swing"><span class="xmas-ball"></span></div>
      </div>`
    );
  });

  target.classList.add('xmas-has-ornaments');
  target.prepend(wrap);
}

function addOrnaments() {
  const home = document.querySelector('.hero');
  if (home) hangOrnaments(home, ORNAMENTS.home);
  document.querySelectorAll('.page-hero, .usluge-hero').forEach((el) => hangOrnaments(el, ORNAMENTS.page));
}

// ----- Snow resting on the top edge of the service cards -----
// Three slightly different drifts so neighbouring cards don't look stamped.
const SNOW_DRIFTS = [
  'M2 18 C0 12 8 8 20 8 C28 2 52 1 64 6 C80 0 110 0 128 5 C146 -1 178 0 192 5 C210 1 240 1 254 6 C266 3 290 4 296 10 C302 14 300 19 294 20 C286 22 276 21 268 21 C264 27 256 28 253 21 C214 23 168 20 132 22 C128 28 119 29 116 22 C78 23 36 21 10 21 C4 21 3 20 2 18 Z',
  'M2 18 C0 12 6 7 18 7 C30 1 58 2 70 6 C86 1 116 0 132 5 C150 0 186 1 200 6 C216 2 248 2 262 6 C278 4 292 6 296 11 C301 15 299 19 293 20 C260 22 230 20 214 21 C210 27 201 28 199 21 C150 23 90 20 64 21 C60 26 53 27 51 21 C32 22 14 21 9 21 C4 21 2 20 2 18 Z',
  'M2 18 C0 13 8 8 22 8 C36 2 64 1 80 6 C100 1 128 0 146 5 C162 1 196 0 212 5 C230 2 262 2 276 7 C290 6 300 10 298 15 C297 19 294 20 288 20 C250 22 220 20 182 21 C178 26 170 27 168 21 C120 22 60 20 10 21 C5 21 2 20 2 18 Z',
];
const CARD_SELECTOR = '.service-card, .usluge-card, .masaza-card, .tretman-card, .paket-card';

function addSnowCaps() {
  document.querySelectorAll(CARD_SELECTOR).forEach((card, i) => {
    card.classList.add('xmas-card');
    card.insertAdjacentHTML(
      'afterbegin',
      `<svg class="xmas-snowcap" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
        <path d="${SNOW_DRIFTS[i % SNOW_DRIFTS.length]}"/>
      </svg>`
    );
  });
}

export function initChristmas() {
  if (!isSnowSeason()) return;
  addLights();
  addSantaHat();
  addOrnaments();
  addSnowCaps();
}
