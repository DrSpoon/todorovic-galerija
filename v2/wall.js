import { works } from './works.js?3';

const $ = s => document.querySelector(s);
const wall = $('#wall'), strip = document.createElement('div'), full = $('#full'), big = $('#full img');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- hang the paintings ---------- */
const items = works.map((w, i) => {
  const b = document.createElement('button'), img = new Image();
  b.type = 'button'; b.setAttribute('aria-label', w.title);
  img.alt = ''; img.decoding = 'async'; img.draggable = false; if (i > 9) img.loading = 'lazy';
  b.style.backgroundImage = `url(img/${w.id}-s.webp)`;   // a light preview until the picture is in
  img.src = `img/${w.id}.webp`; b.append(img); strip.append(b);
  b.addEventListener('click', () => { if (dragged) return; show(i); });
  return b;
});
wall.append(strip);

// Rows of paintings fill the height of the screen and all end at the same point.
function hang() {
  const W = innerWidth, H = innerHeight, gap = Math.round(Math.max(10, Math.min(W, H) * .027));
  const n = H < 460 ? 1 : W / H < .8 ? 3 : 2, rows = Array.from({ length: n }, () => ({ sum: 0, list: [] }));
  works.forEach((w, i) => { const r = rows.reduce((a, b) => (b.sum < a.sum - .01 ? b : a)); r.list.push(i); r.sum += w.ratio; });
  // width x gives row height (x - gaps) / sum; choose x so that the heights add up to the screen
  let a = 0, c = 0; for (const r of rows) { a += 1 / r.sum; c += gap * (r.list.length + 1) / r.sum; }
  const x = (H - gap * (n + 1) + c) / a;
  const at = wall.scrollLeft / Math.max(1, wall.scrollWidth - W); let y = gap;
  for (const r of rows) {
    const h = (x - gap * (r.list.length + 1)) / r.sum; let left = gap;
    for (const i of r.list) { const w = h * works[i].ratio; Object.assign(items[i].style, { left: left + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); left += w + gap; }
    y += h + gap;
  }
  strip.style.width = x + 'px'; wall.scrollLeft = target = at * (x - W);
}

/* ---------- scrolling: wheel, drag, keys, touch ---------- */
let target = 0, running = false, dragged = false, press = null, speed = 0;
const max = () => wall.scrollWidth - wall.clientWidth, clamp = v => Math.max(0, Math.min(max(), v));
let pos = 0, last = 0;
function glide() { if (running) return; running = true; pos = wall.scrollLeft; last = performance.now(); requestAnimationFrame(step); }
function step(now) {
  const dt = Math.min(50, now - last); last = now; pos += (target - pos) * (1 - Math.exp(-dt / 110));
  if (Math.abs(target - pos) < .4) { wall.scrollLeft = target; running = false; return; }
  wall.scrollLeft = pos; requestAnimationFrame(step);
}
const push = d => { if (!running) target = wall.scrollLeft; target = clamp(target + d); if (calm) wall.scrollLeft = target; else glide(); };
wall.addEventListener('wheel', e => {
  if (e.ctrlKey) return; e.preventDefault();
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; push(d * (e.deltaMode ? 32 : 1) * 1.4);
}, { passive: false });
wall.addEventListener('pointerdown', e => { dragged = false; if (e.pointerType !== 'mouse' || e.button) return; press = { x: e.clientX, s: wall.scrollLeft, t: e.timeStamp, px: e.clientX }; speed = 0; target = wall.scrollLeft; });
addEventListener('pointermove', e => {
  if (!press) return; const d = e.clientX - press.x;
  if (!dragged && Math.abs(d) < 6) return;
  dragged = true; running = false; wall.classList.add('drag'); wall.scrollLeft = press.s - d;
  speed = speed * .6 + (press.px - e.clientX) / Math.max(1, e.timeStamp - press.t) * .4; press.px = e.clientX; press.t = e.timeStamp;
});
const release = e => { if (!press) return; if (dragged && e.timeStamp - press.t < 60) push(speed * 260); press = null; wall.classList.remove('drag'); setTimeout(() => { dragged = false; }); };
addEventListener('pointerup', release); addEventListener('pointercancel', release);
addEventListener('keydown', e => {
  if (full.open) { if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); return; }
  const d = { ArrowRight: .35, ArrowDown: .35, ArrowLeft: -.35, ArrowUp: -.35, PageDown: .9, PageUp: -.9, Home: -1e4, End: 1e4 }[e.key];
  if (d) { e.preventDefault(); push(d * innerWidth); }
});

/* ---------- the full painting ---------- */
let now = -1, moving = null;
const room = r => {     // the largest size that fits above the caption
  const bar = $('#full footer').offsetHeight || 64, m = Math.max(12, innerWidth * .02), w = Math.min(innerWidth - 2 * m, (innerHeight - bar - m) * r), h = w / r;
  return { x: (innerWidth - w) / 2, y: m + (innerHeight - bar - m - h) / 2, w, h };
};
const place = r => Object.assign(big.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
const fly = (from, to, back) => { moving?.cancel();
  const k = `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.w / to.w},${from.h / to.h})`;
  return moving = big.animate(back ? [{ transform: 'none' }, { transform: k }] : [{ transform: k }, { transform: 'none' }], { duration: calm ? 0 : back ? 340 : 460, easing: 'cubic-bezier(.3,.75,.2,1)', fill: 'both' }); };
const spot = i => { const r = items[i].getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
function fill(i) {
  const w = works[now = i]; big.src = `img/${w.id}.webp`; big.alt = w.title; $('#name').textContent = w.title; $('#facts').textContent = w.facts;
  try { history.replaceState(null, '', '#' + w.id); } catch (e) {}
  const large = new Image(); large.src = `img/${w.id}-l.webp`; large.decode().then(() => { if (now === i) big.src = large.src; }).catch(() => {});
  items.forEach((b, j) => b.classList.toggle('out', j === i));
}
function show(i) {
  running = false; const from = spot(i); if (!full.open) full.showModal(); const to = room(works[i].ratio); fill(i); place(to); fly(from, to); full.offsetWidth; full.classList.add('on');
}
function turn(d) {
  const i = (now + d + works.length) % works.length; moving?.cancel(); fill(i); place(room(works[i].ratio));
  if (!calm) moving = big.animate([{ transform: `translateX(${d * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
  bring(i);
}
function bring(i) { const b = items[i]; wall.scrollLeft = target = clamp(b.offsetLeft + b.offsetWidth / 2 - innerWidth / 2); }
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

addEventListener('resize', () => { hang(); if (now >= 0) { moving?.cancel(); place(room(works[now].ratio)); } });
hang();
const first = works.findIndex(w => '#' + w.id === location.hash); if (first >= 0) { bring(first); show(first); }
