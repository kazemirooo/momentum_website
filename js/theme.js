// =============================================================================
// Light / dark theme toggle
// The saved choice is applied before the page paints by a one-line script in
// each page's <head>; this module adds the toggle button to the menu.
// Light is the default. The choice is remembered in localStorage.
// =============================================================================

const KEY = 'momentum-theme';
const root = document.documentElement;

const MOON = '<svg class="theme-icon theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>';
const SUN = '<svg class="theme-icon theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';

const isDark = () => root.getAttribute('data-theme') === 'dark';

function label(dark) {
    const en = root.lang === 'en';
    if (en) return dark ? 'Switch to light theme' : 'Switch to dark theme';
    return dark ? 'Uključi svetlu temu' : 'Uključi tamnu temu';
}

function save(value) {
    try { localStorage.setItem(KEY, value); } catch (e) { /* private mode: still works for this page */ }
}

function apply(dark, button) {
    if (dark) root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', label(dark));
    button.title = label(dark);
    // Text label only shows in the phone menu
    const text = button.querySelector('.theme-toggle-text');
    if (text) text.textContent = root.lang === 'en' ? (dark ? 'Light theme' : 'Dark theme') : (dark ? 'Svetla tema' : 'Tamna tema');
}

// The new theme spreads in a circle from the button. Skipped when the browser
// can't do it or the visitor asked for reduced motion.
// The chosen theme is tracked here, not read back from the page: during the
// animation the page still shows the old theme, so a quick second tap would
// otherwise read the wrong one.
let wanted = null;
let running = null;

function switchTheme(button) {
    if (wanted === null) wanted = isDark();
    wanted = !wanted;
    const dark = wanted;
    save(dark ? 'dark' : 'light');
    if (running) running.skipTransition();   // finish the previous switch at once

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce) { apply(dark, button); return; }

    const b = button.getBoundingClientRect();
    const x = b.left + b.width / 2;
    const y = b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-switching');
    const vt = document.startViewTransition(() => apply(dark, button));
    running = vt;
    vt.ready.then(() => {
        root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
            { duration: 700, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
        );
    }).catch(() => {});
    vt.finished.finally(() => {
        if (running !== vt) return;
        running = null;
        root.classList.remove('theme-switching');
    });
}

export function initTheme() {
    const menu = document.querySelector('nav .nav-menu');
    if (!menu || menu.querySelector('.theme-toggle')) return;

    const li = document.createElement('li');
    li.className = 'theme-toggle-item';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.innerHTML = MOON + SUN + '<span class="theme-toggle-text"></span>';
    li.appendChild(button);

    // Before the language flag, or at the end if there is none
    const flag = menu.querySelector(':scope > li > .language-switcher');
    if (flag) menu.insertBefore(li, flag.parentElement);
    else menu.appendChild(li);

    apply(isDark(), button);
    button.addEventListener('click', () => switchTheme(button));
}
