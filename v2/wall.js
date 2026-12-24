import { works } from './works.js?3';

const $ = s => document.querySelector(s);
const wall = $('#wall'), strip = document.createElement('div'), full = $('#full'), big = $('#full .frame'), pic = $('#full img');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- hang the paintings ---------- */
const items = works.map((w, i) => {
  const b = document.createElement('button'), slip = document.createElement('span'), img = new Image();
  b.type = 'button'; b.className = 'frame'; b.setAttribute('aria-label', w.title);
  img.alt = ''; img.decoding = 'async'; img.draggable = false; if (i > 9) img.loading = 'lazy';
  slip.style.backgroundImage = `url(img/${w.id}-s.webp)`;   // a light preview until the picture is in
  img.src = `img/${w.id}.webp`; slip.append(img); b.append(slip); strip.append(b);
  b.addEventListener('click', () => show(i));
  return b;
});
wall.append(strip);

// Rows of paintings, each row exactly as wide as the screen. All the ways to break the rows are
// compared, and the one with the most even row heights wins.
let rim = 0;
function hang() {
  const W = wall.clientWidth, H = innerHeight, small = W < 700, gap = small ? 12 : Math.round(Math.max(20, W * .02)), n = works.length;
  const want = small && W < H ? W * .6 : Math.min(W / 3.2, H * .56);
  rim = Math.round(Math.min(20, Math.max(8, want * .046))); wall.style.setProperty('--rim', rim + 'px');
  const height = (i, j) => { let r = 0; for (let k = i; k < j; k++) r += works[k].ratio; return (W - gap * (j - i + 1) - 2 * rim * (j - i)) / r; };
  const best = [0], from = [0];
  for (let j = 1; j <= n; j++) { best[j] = Infinity;
    for (let i = Math.max(0, j - 7); i < j; i++) { const h = height(i, j); if (h < 40) continue; const c = best[i] + Math.log(h / want) ** 2; if (c < best[j]) { best[j] = c; from[j] = i; } } }
  const cuts = []; for (let j = n; j > 0; j = from[j]) cuts.unshift([from[j], j]);
  const at = wall.scrollTop / Math.max(1, wall.scrollHeight - H); let y = gap;
  for (const [i, j] of cuts) { const h = height(i, j); let x = gap;
    for (let k = i; k < j; k++) { const w = h * works[k].ratio + 2 * rim; Object.assign(items[k].style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 2 * rim + 'px' }); x += w + gap; }
    y += h + 2 * rim + gap; }
  y += 44; strip.style.height = y + 'px';   // room for the tab under the last row
  wall.scrollTop = at * (y - H);
}

/* ---------- the full painting ---------- */
let now = -1, moving = null;
const room = r => {     // the largest size that fits above the caption
  const bar = $('#full footer').offsetHeight || 64, m = Math.max(12, innerWidth * .02), w = Math.min(innerWidth - 2 * m - 2 * rim, (innerHeight - bar - m - 2 * rim) * r) + 2 * rim, h = (w - 2 * rim) / r + 2 * rim;
  return { x: (innerWidth - w) / 2, y: m + (innerHeight - bar - m - h) / 2, w, h };
};
const place = r => Object.assign(big.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
const fly = (from, to, back) => { moving?.cancel();
  const k = `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.w / to.w},${from.h / to.h})`;
  return moving = big.animate(back ? [{ transform: 'none' }, { transform: k }] : [{ transform: k }, { transform: 'none' }], { duration: calm ? 0 : back ? 340 : 460, easing: 'cubic-bezier(.3,.75,.2,1)', fill: 'both' }); };
const spot = i => { const r = items[i].getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
function fill(i) {
  const w = works[now = i]; pic.src = `img/${w.id}.webp`; pic.alt = w.title; $('#name').textContent = w.title; $('#facts').textContent = w.facts;
  try { history.replaceState(null, '', '#' + w.id); } catch (e) {}
  const large = new Image(); large.src = `img/${w.id}-l.webp`; large.decode().then(() => { if (now === i) pic.src = large.src; }).catch(() => {});
  items.forEach((b, j) => b.classList.toggle('out', j === i));
}
function show(i) {
  const from = spot(i); full.style.setProperty('--rim', rim + 'px'); if (!full.open) { full.showModal(); full.focus(); } const to = room(works[i].ratio); fill(i); place(to); fly(from, to); full.offsetWidth; full.classList.add('on');
}
function turn(d) {
  const i = (now + d + works.length) % works.length; moving?.cancel(); fill(i); place(room(works[i].ratio));
  if (!calm) moving = big.animate([{ transform: `translateX(${d * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
  bring(i);
}
function bring(i) { const b = items[i]; wall.scrollTop = b.offsetTop + b.offsetHeight / 2 - innerHeight / 2; }
function hide() {
  if (now < 0) return; const i = now; now = -1; full.classList.remove('on');
  const a = fly(spot(i), room(works[i].ratio), true);
  a.finished.then(() => { if (now >= 0) return; items[i].classList.remove('out'); full.close(); a.cancel(); items[i].focus({ preventScroll: true }); }).catch(() => {});
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
}
$('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1); $('#close').onclick = hide;
full.addEventListener('cancel', e => { e.preventDefault(); hide(); });
let swipe = null, swiped = false;
full.addEventListener('pointerdown', e => { swiped = false; swipe = e.isPrimary && e.pointerType !== 'mouse' ? [e.clientX, e.clientY] : null; });
full.addEventListener('pointerup', e => { if (!swipe) return; const dx = e.clientX - swipe[0], dy = e.clientY - swipe[1]; swipe = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; turn(dx < 0 ? 1 : -1); } });
full.addEventListener('click', e => { if (!swiped && !e.target.closest('footer')) hide(); });

addEventListener('keydown', e => { if (full.open) { if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); } });
addEventListener('resize', () => { hang(); if (now >= 0) { moving?.cancel(); place(room(works[now].ratio)); } });
hang(); wall.focus({ preventScroll: true });
const first = works.findIndex(w => '#' + w.id === location.hash); if (first >= 0) { bring(first); show(first); }
