// Shared header and footer, rendered once for every page (same pattern as consbruck.projects).
const page = document.body.dataset.page || '';
const current = name => (page === name ? ' aria-current="page"' : '');
// Email is put together here so it never appears whole in the page source, which keeps most spam bots from finding it.
const EMAIL = ['ryanconsbruck', 'gmail.com'].join('@');
// Site root, worked out from this script's own URL, so links work from a server or opened straight from disk.
const ROOT = document.currentScript.src.replace(/assets\/js\/site\.js.*$/, '');

document.querySelector('#site-header').innerHTML = `
  <a class="logo" href="${ROOT}index.html"><b>Ryan</b> Consbruck</a>
  <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="site-nav">
    <svg class="icon-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M3 7h18M3 17h18"/></svg>
    <svg class="icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>
  </button>
  <nav class="nav" id="site-nav">
    <a href="${ROOT}index.html"${current('work')}>Work</a><a href="${ROOT}about.html"${current('about')}>About</a><a href="${ROOT}contact.html"${current('contact')}>Contact</a>
  </nav>`;

document.querySelector('#site-footer').innerHTML = `
  <span class="footer-name">Ryan Consbruck, senior product designer in Brooklyn, NY</span>
  <span class="footer-links"><a href="https://www.consbruckprojects.com/" target="_blank" rel="noopener">Projects</a><a href="https://ryanconsbruck.com/" target="_blank" rel="noopener">Animation</a><span>2026</span></span>`;

const btn = document.querySelector('.menu-btn');
const setOpen = open => {
  document.documentElement.classList.toggle('menu-open', open);
  btn.setAttribute('aria-expanded', open);
  btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
};
btn.addEventListener('click', () => setOpen(!document.documentElement.classList.contains('menu-open')));
addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

// Sticky header: a hairline appears once the page scrolls.
const bar = document.querySelector('.site-header');
const update = () => bar.classList.toggle('is-scrolled', scrollY > 4);
addEventListener('scroll', update, { passive: true });
update();

// Color takeover (from consbruck.projects): clicking a project floods the screen with its
// color from the click point, then the project page opens and fades the color away.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('click', e => {
  const link = e.target.closest('a.row, a.next');
  if (!link || link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const cs = getComputedStyle(link);
  const color = (link.classList.contains('next') ? cs.getPropertyValue('--next-accent') : cs.getPropertyValue('--accent')).trim();
  if (!color) return;
  try { sessionStorage.setItem('flood', color); } catch (_) {}
  if (reduced) return;
  e.preventDefault();
  const f = document.createElement('div');
  f.className = 'flood';
  f.style.setProperty('--flood', color);
  f.style.setProperty('--fx', e.clientX + 'px');
  f.style.setProperty('--fy', e.clientY + 'px');
  document.body.appendChild(f);
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('go')));
  setTimeout(() => { location.href = link.href; }, 560);
});
let landing = null;
try { landing = sessionStorage.getItem('flood'); sessionStorage.removeItem('flood'); } catch (_) {}
if (landing && !reduced) {
  const f = document.createElement('div');
  f.className = 'flood in';
  f.style.setProperty('--flood', landing);
  document.body.appendChild(f);
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('out')));
  f.addEventListener('transitionend', () => f.remove());
}
// Coming back with the browser's Back button: clear a leftover flood.
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.flood').forEach(n => n.remove()); });

// Motion: title lines rise in on load, sections fade up as they scroll into view.
document.documentElement.classList.add('js');
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('loaded')));
const revealEls = document.querySelectorAll('.facts, .list-head, .list > .row, .list-label, .mod-text, .stage, .cap, .trio, .panel-dark > *, .next, .sec');
if ('IntersectionObserver' in window && !reduced) {
  revealEls.forEach(el => el.classList.add('reveal'));
  const io = new IntersectionObserver(entries => {
    let i = 0;
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.style.transitionDelay = (i++ * 70) + 'ms';
      en.target.classList.add('in');
      io.unobserve(en.target);
      en.target.addEventListener('transitionend', () => { en.target.style.transitionDelay = ''; }, { once: true });
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  revealEls.forEach(el => io.observe(el));
}

// Live local time in the home facts row.
const clock = document.querySelector('[data-clock]');
if (clock) {
  const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 20000);
}

// Home: a preview of the project follows the cursor while hovering its row.
const rows = [...document.querySelectorAll('.row[data-preview], .row[data-card]')];
if (rows.length && matchMedia('(hover: hover) and (min-width: 901px)').matches) {
  const box = document.createElement('div');
  box.className = 'preview';
  box.setAttribute('aria-hidden', 'true');
  const imgs = new Map(rows.map(r => {
    let el;
    if (r.dataset.preview) { el = new Image(); el.src = r.dataset.preview; el.alt = ''; }
    else {
      // No images yet: a type-only card in the project color.
      el = document.createElement('div'); el.className = 'pv-card'; el.textContent = r.dataset.card;
      el.style.setProperty('--c', getComputedStyle(r).getPropertyValue('--accent').trim());
      el.style.setProperty('--on-accent', getComputedStyle(r).getPropertyValue('--on-accent').trim());
    }
    box.appendChild(el); return [r, el];
  }));
  document.body.appendChild(box);
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const loop = () => {
    x += (tx - x) * (reduced ? 1 : 0.16); y += (ty - y) * (reduced ? 1 : 0.16);
    box.style.setProperty('--px', x + 'px'); box.style.setProperty('--py', y + 'px');
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  const move = e => {
    const w = box.offsetWidth, h = box.offsetHeight;
    tx = Math.min(e.clientX + 28, innerWidth - w - 16);
    ty = Math.min(Math.max(e.clientY - h / 2, 16), innerHeight - h - 16);
    if (!raf) raf = requestAnimationFrame(loop);
  };
  rows.forEach(r => {
    r.addEventListener('mouseenter', e => {
      if (!box.classList.contains('on')) { move(e); x = tx; y = ty; }
      imgs.forEach((im, row) => im.classList.toggle('on', row === r));
      box.classList.add('on');
    });
    r.addEventListener('mousemove', move);
    r.addEventListener('mouseleave', () => box.classList.remove('on'));
  });
  addEventListener('scroll', () => box.classList.remove('on'), { passive: true });
}

// Home: rows without a case study open their details in place.
// Only one is open at a time, and it closes when you move on to another project.
const xRows = [...document.querySelectorAll('button.row.x')];
const setRowOpen = (btn, open) => {
  const d = document.getElementById(btn.getAttribute('aria-controls'));
  if (!d) return;
  btn.setAttribute('aria-expanded', String(open));
  d.classList.toggle('open', open);
  d.inert = !open;
};
// Close other open rows. A panel above the row you're on closes instantly, and the page
// shifts once by the same amount, so that row stays still. (Correcting the scroll on every
// frame fought touch scrolling on iPhone and made the list jump.)
const closeOthers = (keep, anchor) => {
  const open = xRows.filter(b => b !== keep && b.getAttribute('aria-expanded') === 'true');
  if (!open.length) return;
  const before = anchor ? anchor.getBoundingClientRect().top : 0;
  open.forEach(b => {
    const d = document.getElementById(b.getAttribute('aria-controls'));
    const above = anchor && d && (d.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (above) d.style.transition = 'none';
    setRowOpen(b, false);
    if (above) { void d.offsetHeight; requestAnimationFrame(() => { d.style.transition = ''; }); }
  });
  if (anchor) {
    const shift = anchor.getBoundingClientRect().top - before;
    if (shift) scrollBy({ top: shift, behavior: 'instant' });
  }
};
xRows.forEach(btn => {
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    closeOthers(btn, btn);
    setRowOpen(btn, open);
  });
});
document.querySelectorAll('.row').forEach(row => {
  const enter = () => closeOthers(row, row);
  if (matchMedia('(hover:hover)').matches) row.addEventListener('pointerenter', enter);
  row.addEventListener('focus', enter);
});

// Contact page: fill in the email link.
document.querySelectorAll('[data-mail]').forEach(a => { a.href = 'mailto:' + EMAIL; a.textContent = EMAIL; });
document.querySelectorAll('[data-mailto]').forEach(a => { a.href = 'mailto:' + EMAIL; });
