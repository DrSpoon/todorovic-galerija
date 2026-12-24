import * as THREE from 'three';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';
import { painter, works } from './works.js?3';

const $ = s => document.querySelector(s);
const canvas = $('#view'), story = $('#story'), tag = $('#tag'), hint = $('#hint'), list = $('#list'), plan = $('#plan');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;
const { clamp, lerp, degToRad: rad } = THREE.MathUtils;
const ease = t => t * t * t * (t * (6 * t - 15) + 10);

/* ---------- the building (metres; x right, z towards the entrance) ---------- */
const EYE = 1.6;
const ROOMS = [
  { x0: -4.6, x1: 4.6, z0: -4, z1: 4 },          // daylight room
  { x0: -2.6, x1: 7, z0: -11.3, z1: -4.3 },      // dark room
];
const DOOR = { x: 2.2, half: 1.2, z0: -4.3, z1: -4 };
const BENCHES = [[-1.5, -.2, .23, .95], [2.2, -8, .95, .23]];
const start = () => W / H < .8 ? { x: -2.1, z: 3.5, yaw: 0, pitch: 0 } : START;   // on a phone, begin in front of the name
const START = { x: 1.25, z: 2.95, yaw: .13, pitch: .02 };
const roomOf = z => z > -4.15 ? 0 : 1;
function free(x, z) {
  const m = .45;
  if (BENCHES.some(([bx, bz, hx, hz]) => Math.abs(x - bx) < hx + .3 && Math.abs(z - bz) < hz + .3)) return false;
  if (ROOMS.some(r => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m)) return true;
  return Math.abs(x - DOOR.x) < DOOR.half - .3 && z > DOOR.z0 - .6 && z < DOOR.z1 + .6;
}

/* ---------- renderer ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { fail('This gallery needs WebGL, which is switched off in this browser. Try another browser.'); throw e; }
const maxRatio = Math.min(devicePixelRatio || 1, 2);
let ratio = maxRatio;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8b8a82');
const camera = new THREE.PerspectiveCamera(55, 1, .04, 40);
camera.rotation.order = 'YXZ';
const mirrorCam = new THREE.PerspectiveCamera(); mirrorCam.rotation.order = 'YXZ';
const mirror = new THREE.WebGLRenderTarget(16, 16, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType });
let floor, floorMat;

/* ---------- where the visitor is ---------- */
const me = { x: .4, z: 3.5, y: EYE, yaw: -.22, pitch: 0, fov: 55, sx: 0, sy: 0 };
const vel = { yaw: 0, pitch: 0, f: 0 };
const zoom = { k: 1, x: 0, y: 0, tk: 1, tx: 0, ty: 0 };   // looking closer at a painting
let W = 1, H = 1, dirty = true, tween = null, current = null, homePose = null, ready = false;
const arts = new Map(), pickables = [], keys = new Set();

const walkFov = () => W / H < 1 ? 70 : W / H < 1.4 ? 62 : 57;
function resize() {
  W = innerWidth; H = innerHeight; crisp = false; still = 0;
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
  const s = touch ? .4 : .5;
  mirror.setSize(Math.round(W * ratio * s), Math.round(H * ratio * s));
  if (!tween) Object.assign(me, current ? artPose(current) : { fov: walkFov() });
  dirty = true;
}

if (touch) hint.textContent = 'Drag to look around. Tap a painting to read its story.';

/* ---------- loading ---------- */
const file = u => (window.FILES && window.FILES[u]) || u;   // the one-file version carries its pictures inside
const manager = new THREE.LoadingManager();
manager.onProgress = (u, a, b) => $('#curtain').style.setProperty('--p', a / b);
const texLoader = new THREE.TextureLoader(manager);
const tex = (url, srgb = true) => new Promise((ok, no) => texLoader.load(file(url), t => {
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; ok(t);
}, undefined, () => no(new Error(url))));

const COLOURS = { wallA: '#cfd0ca', wallB: '#3d5753', ceil: '#efeeea', oak: '#a8835a', walnut: '#3f2c20', black: '#1a1a19', bench: '#7d5f43' };

async function build() {
  const [glb, lights, floorTex, wallTex, ...lm] = await Promise.all([
    new GLTFLoader(manager).loadAsync(file('img/room.glb')),
    fetch(file('img/light.json')).then(r => r.json()),
    tex('img/floor.webp'), tex('img/wall.webp'),
    ...['shellA', 'shellB', 'floors', 'props', 'art'].map(n => tex(`img/light-${n}.webp`)),
    document.fonts.load('500 40px Piazzolla', 'Todorović'), document.fonts.load('500 20px Commissioner', 'ć'),
  ]);
  const light = Object.fromEntries(['shellA', 'shellB', 'floors', 'props', 'art'].map((n, i) => (Object.assign(lm[i], { channel: 1, generateMipmaps: false, minFilter: THREE.LinearFilter }), [n, lm[i]])));
  const small = await Promise.all(works.map(w => tex(`img/${w.id}.webp`)));
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const t of [floorTex, wallTex]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; }

  scene.add(glb.scene); glb.scene.updateMatrixWorld(true);
  glb.scene.traverse(o => {
    if (!o.isMesh) return;
    o.matrixAutoUpdate = false;
    const set = nameUp(o), mat = o.material.name;
    if (set.startsWith('art_')) return addArt(o, set.slice(4), small, light.art, lights.art, aniso);
    if (set === 'floors') { floor = o; o.material = floorMat = floorMaterial(floorTex, light.floors, lights.floors); return; }
    if (mat.startsWith('glow')) { o.material = new THREE.MeshBasicMaterial({ color: mat === 'glowB' ? '#dfe6e8' : '#f7fafb' }); return; }
    o.material = new THREE.MeshBasicMaterial({ color: COLOURS[mat] || '#888', dithering: true });
    if (light[set]) { o.material.lightMap = light[set]; o.material.lightMapIntensity = Math.PI * lights[set]; }
    if (mat.startsWith('wall')) o.material.map = wallTex;
  });
  lettering();
  works.forEach((w, i) => wallLabel(w));
  // everything goes to the graphics card now, so nothing stutters on the walk
  scene.traverse(o => { const m = o.material; if (m) for (const t of [m.map, m.lightMap, ...(m.uniforms ? [m.uniforms.map.value, m.uniforms.lm.value] : [])]) if (t) renderer.initTexture(t); });
  resize(); renderer.compile(scene, camera);
  if (floor) drawMirror();
}
function nameUp(o) { while (o.parent && o.parent !== scene && !/^(shell|floors|props|glows|fixtures|art_)/.test(o.name)) o = o.parent; return o.name.replace(/_\d+$/, m => o.name.startsWith('art_') ? m : ''); }

function floorMaterial(map, lm, k) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, lm: { value: lm }, k: { value: k }, refl: { value: mirror.texture }, vp: { value: new THREE.Matrix4() } },
    vertexShader: `attribute vec2 uv1; varying vec2 vL; varying vec3 vW; varying vec4 vR; uniform mat4 vp;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vL=uv1; vR=vp*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D map,lm,refl; uniform float k; varying vec2 vL; varying vec3 vW; varying vec4 vR;
      void main(){
        vec3 wood=texture2D(map,vW.xz/4.).rgb;
        vec3 v=normalize(cameraPosition-vW);
        float f=.045+.5*pow(1.-max(v.y,0.),3.2);
        vec2 p=vR.xy/vR.w*.5+.5; p.x+=(wood.r-.35)*.012;
        vec3 r=texture2D(refl,p,2.4).rgb*.55+texture2D(refl,p,4.2).rgb*.45;
        gl_FragColor=vec4(mix(wood*texture2D(lm,vL).rgb*k,r,f),1.);
        #include <colorspace_fragment>
      }`,
  });
}

/* ---------- paintings ---------- */
function addArt(mesh, id, small, lm, k, aniso) {
  const i = works.findIndex(w => w.id === id); if (i < 0) return;
  const t = small[i]; t.anisotropy = aniso;
  mesh.material = new THREE.MeshBasicMaterial({ map: t, lightMap: lm, lightMapIntensity: Math.PI * k * .95 });
  mesh.geometry.computeBoundingBox();
  const s = mesh.geometry.boundingBox.getSize(new THREE.Vector3());
  const q = mesh.getWorldQuaternion(new THREE.Quaternion()), pos = mesh.getWorldPosition(new THREE.Vector3());
  const n = new THREE.Vector3(0, 1, 0).applyQuaternion(q), u = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  const a = { id, i, work: works[i], mesh, pos, n, u, w: s.x, h: s.z, room: roomOf(pos.z), yaw: Math.atan2(n.x, n.z) };
  arts.set(id, a);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(a.w + .16, .6), Math.max(a.h + .16, .6)), new THREE.MeshBasicMaterial());
  hit.position.copy(pos).addScaledVector(n, .02); hit.rotation.y = a.yaw; hit.updateMatrixWorld(); hit.userData.art = a; pickables.push(hit);
}
function onWall(a, right, y, w, h, c) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: a.room ? '#c9c6be' : '#f1f0ec', transparent: true }));
  m.position.copy(a.pos).addScaledVector(a.n, -.031).addScaledVector(a.u, right); m.position.y = y; m.rotation.y = a.yaw; scene.add(m); return m;
}
function wallLabel(w) {
  const a = arts.get(w.id); if (!a) return;
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#23211e';
  g.font = '500 40px Piazzolla'; let y = 74, line = '';
  for (const word of w.title.split(' ')) { if (g.measureText(line + word).width > 430) { g.fillText(line, 40, y); y += 46; line = ''; } line += word + ' '; }
  g.fillText(line, 40, y); g.font = '400 24px Commissioner'; y += 48;
  for (const p of w.facts.split(/, (?=oil)/)) { g.fillText(p[0].toUpperCase() + p.slice(1), 40, y); y += 33; }
  a.label = onWall(a, a.w / 2 + .19, 1.27, .16, .1, c);
}
function lettering() {      // the painter's name, cut in vinyl on the title wall
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1200; const g = c.getContext('2d');
  g.fillStyle = '#1d2422'; g.textBaseline = 'alphabetic';
  try { g.letterSpacing = '-8px'; } catch (e) {}
  g.font = '500 420px Piazzolla'; const k = Math.min(1, 2020 / Math.max(...painter.name.map(s => g.measureText(s).width)));
  g.font = `500 ${420 * k}px Piazzolla`; g.fillText(painter.name[0], 6, 370); g.fillText(painter.name[1], 6, 370 + 385 * k);
  try { g.letterSpacing = '0px'; } catch (e) {}
  g.font = '500 92px Commissioner'; g.fillText(painter.place, 14, 370 + 385 * k + 190);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true;
  const w = 4.15, m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 1200 / 2048), new THREE.MeshBasicMaterial({ map: t, transparent: true, premultipliedAlpha: true }));
  m.position.set(-4.6 + .62 + w / 2, 1.72, -3.997); scene.add(m);
}

/* ---------- poses ---------- */
function artPose(a) {
  const tall = W / H < 1, low = H < 520 && !tall, fov = 38, t = Math.tan(rad(fov / 2));
  const rw = tall ? .84 : .5, rh = tall ? .37 : low ? .74 : .7;
  const d = Math.max(a.h / (2 * t * rh), a.w / (2 * t * rw * W / H), .8);
  return { x: a.pos.x + a.n.x * d, y: a.pos.y, z: a.pos.z + a.n.z * d, yaw: a.yaw, pitch: 0, fov, sx: tall ? 0 : .185, sy: tall ? .2 : 0, d };
}
const near = (a, b) => b + Math.round((a - b) / (2 * Math.PI)) * 2 * Math.PI;
function go(to, { time, done } = {}) {
  const from = { ...me }; vel.yaw = vel.pitch = vel.f = 0;
  to = { ...from, ...to }; to.yaw = near(from.yaw, to.yaw);
  const pts = [new THREE.Vector3(from.x, from.y, from.z)], r0 = roomOf(from.z), r1 = roomOf(to.z);
  if (r0 !== r1) { const z = [-3.2, -5.1]; pts.push(new THREE.Vector3(DOOR.x, EYE, z[r0]), new THREE.Vector3(DOOR.x, EYE, z[r1])); }
  pts.push(new THREE.Vector3(to.x, to.y, to.z));
  const path = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(pts[0], pts[1]);
  const len = path.getLength(), turn = Math.abs(to.yaw - from.yaw);
  const through = r0 !== r1 ? near(r0 < r1 ? 0 : Math.PI, (from.yaw + to.yaw) / 2) : null;
  if (through !== null) to.yaw = near(through, to.yaw);
  tween = { from, to, path, through, t: 0, dur: calm ? .001 : time || clamp(.75 + len * .3 + turn * .28, 1, 4.6), done };
  if (through !== null) { from.yaw = near(through, from.yaw); }
  dirty = true;
}
function stepTween(dt) {
  const w = tween; w.t = Math.min(1, w.t + dt / w.dur);
  const e = ease(w.t), p = w.path.getPointAt(clamp(e, 0, 1));
  me.x = p.x; me.y = p.y; me.z = p.z;
  if (w.through !== null) {     // face the doorway while passing it
    const a = ease(clamp(w.t / .5, 0, 1)), b = ease(clamp((w.t - .5) / .5, 0, 1));
    me.yaw = lerp(lerp(w.from.yaw, w.through, a), w.to.yaw, b);
  } else me.yaw = lerp(w.from.yaw, w.to.yaw, e);
  for (const k of ['pitch', 'fov', 'sx', 'sy']) me[k] = lerp(w.from[k], w.to[k], e);
  for (const a of arts.values()) if (a.label) { const m = a.label.material, o = a === current ? 1 - e : Math.max(m.opacity, e); m.opacity = Math.min(o, a === current ? m.opacity : 1); a.label.visible = m.opacity > .01; }
  if (w.t === 1) { tween = null; w.done && w.done(); }
}

/* ---------- reading a painting ---------- */
const address = u => { try { history.replaceState(null, '', u); } catch (e) {} };
let turnId = 0;
function open(a, fromHash) {
  if (!a) return; const id = ++turnId;
  if (!current) homePose = { x: me.x, z: me.z };
  resetZoom(true); current = a; hideList(); tagOff(); hint.classList.add('gone');
  story.classList.remove('on'); document.body.classList.add('reading');
  if (!fromHash) address('#' + a.id);
  const pose = artPose(a);
  const room = () => document.body.classList.toggle('dim', a.room === 1);
  setTimeout(() => {
    if (id !== turnId) return;
    $('#story h1').textContent = a.work.title; $('#story .facts').textContent = a.work.facts;
    $('#story .body').replaceChildren(...a.work.story.map(s => Object.assign(document.createElement('p'), { textContent: s })));
    $('#story .standin').textContent = a.work.standin || ''; $('#story .standin').hidden = !a.work.standin;
    $('#story .text').scrollTop = 0;
  }, 350);
  go(pose, { done: () => { room(); story.hidden = false; story.offsetWidth; story.classList.add('on'); $('#story h1').focus({ preventScroll: true }); detail(a, id); } });
  markPlan();
}
async function detail(a, id) {   // the large picture arrives once the visitor stands still
  if (a.big) return;
  try {
    const t = await tex(`img/${a.id}-l.webp`); await t.image.decode?.();
    while (tween || id !== turnId) { if (id !== turnId) return t.dispose(); await new Promise(r => setTimeout(r, 120)); }
    t.anisotropy = 8; renderer.initTexture(t); a.mesh.material.map = t; a.big = t; dirty = true;
    for (const o of arts.values()) if (o !== a && o.big) { o.mesh.material.map = o.small; o.big.dispose(); o.big = null; }
  } catch (e) { /* the smaller picture stays */ }
}
function close() {
  if (!current) return; const a = current; ++turnId; current = null; resetZoom(true);
  story.classList.remove('on'); document.body.classList.remove('reading'); address(location.pathname + location.search);
  setTimeout(() => { if (!current) story.hidden = true; }, 350);
  let d = 2.6, x, z; do { x = a.pos.x + a.n.x * d; z = a.pos.z + a.n.z * d; d -= .15; } while (!free(x, z) && d > .8);
  go({ x, z, y: EYE, yaw: a.yaw, pitch: 0, fov: walkFov(), sx: 0, sy: 0 }); canvas.focus({ preventScroll: true }); markPlan();
}
const step = n => { const l = works.length, i = current ? current.i : n > 0 ? -1 : 0; open(arts.get(works[(i + n + l) % l].id)); };
function setZoom(k, px = W / 2, py = H / 2) {
  if (!current || tween) return;
  k = clamp(k, 1, 7);
  const a = current, p = artPose(a), t = Math.tan(rad(p.fov / 2)), d0 = p.d / zoom.tk, d1 = p.d / k;
  const nx = (px / W * 2 - 1) * W / H, ny = 1 - py / H * 2;   // keep the point under the finger in place
  const s0 = k => (1 - clamp((k - 1) / .5, 0, 1)), ox = 2 * p.sx * W / H, oy = 2 * p.sy;
  zoom.tx += (nx + ox * s0(zoom.tk)) * t * d0 - (nx + ox * s0(k)) * t * d1;
  zoom.ty += (ny - oy * s0(zoom.tk)) * t * d0 - (ny - oy * s0(k)) * t * d1;
  zoom.tk = k; if (k === 1) zoom.tx = zoom.ty = 0; limit(); zoomUI(); dirty = true;
}
function limit() { zoom.tx = clamp(zoom.tx, -current.w / 2, current.w / 2); zoom.ty = clamp(zoom.ty, -current.h / 2, current.h / 2); }
function zoomUI() { const z = zoom.tk > 1.04; story.classList.toggle('on', !z && !!current && !tween); $('#unzoom').hidden = !z; }
function resetZoom(now) { zoom.tk = 1; zoom.tx = zoom.ty = 0; if (now) { bakeZoom(); } zoomUI(); dirty = true; }
function bakeZoom() {   // continue from where the eye really is
  const c = view(); Object.assign(me, { x: c.x, y: c.y, z: c.z, sx: c.sx, sy: c.sy }); zoom.k = 1; zoom.x = zoom.y = 0;
}
function view() {
  if (!current || tween || zoom.k === 1) return me;
  const a = current, d = artPose(a).d / zoom.k, s = 1 - clamp((zoom.k - 1) / .5, 0, 1);
  return { x: a.pos.x + a.n.x * d + a.u.x * zoom.x, y: a.pos.y + zoom.y, z: a.pos.z + a.n.z * d + a.u.z * zoom.x, yaw: me.yaw, pitch: me.pitch, fov: me.fov, sx: me.sx * s, sy: me.sy * s };
}

/* ---------- pointer ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
const spot = new THREE.Mesh(new THREE.RingGeometry(.2, .225, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75, depthWrite: false }));
spot.position.y = .004; spot.visible = false; scene.add(spot);
function under(x, y) {
  ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(pickables, false).find(h => roomOf(me.z) === h.object.userData.art.room || crossesDoor(h.point));
  if (h) return { art: h.object.userData.art };
  if (ray.ray.intersectPlane(ground, hitP) && free(hitP.x, hitP.z) && (roomOf(hitP.z) === roomOf(me.z) || crossesDoor(hitP))) return { x: hitP.x, z: hitP.z };
  return {};
}
function crossesDoor(p) {     // is the point seen through the doorway?
  const o = camera.position, at = z => { const t = (z - o.z) / (p.z - o.z); return t <= 0 || t >= 1 || (Math.abs(o.x + (p.x - o.x) * t - DOOR.x) < DOOR.half && o.y + (p.y - o.y) * t < 3.1); };
  return at(DOOR.z0) && at(DOOR.z1);
}
function tagOff() { tag.classList.remove('on'); canvas.classList.remove('point'); if (spot.visible) { spot.visible = false; dirty = true; } }
let ptrs = new Map(), moved = 0, last = null, pinch = 0, lastT = 0, tapAt = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = ptrs.size > 1 ? 99 : 0; last = [e.clientX, e.clientY]; lastT = e.timeStamp;
  vel.yaw = vel.pitch = 0; if (ptrs.size === 2) pinch = gap(); if (e.pointerType !== 'mouse') tagOff(); if (!list.hidden) hideList();
});
const gap = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
canvas.addEventListener('pointermove', e => {
  if (!ready) return;
  if (!ptrs.has(e.pointerId)) return hover(e);
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { const g = gap(), [a, b] = [...ptrs.values()]; if (current) setZoom(zoom.tk * g / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); else vel.f = clamp((g - pinch) * .06, -2, 2); pinch = g; last = null; return; }
  if (!last) { last = [e.clientX, e.clientY]; return; }
  const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY];
  if (moved < 6 || tween) return; canvas.classList.add('drag'); tagOff();
  const f = 2 * Math.tan(rad(me.fov / 2)) / H;
  if (current) { if (zoom.tk > 1) { const d = artPose(current).d / zoom.k; zoom.tx -= dx * f * d; zoom.ty += dy * f * d; limit(); dirty = true; } return; }
  const dt = Math.max(8, e.timeStamp - lastT) / 1000; lastT = e.timeStamp;
  me.yaw += dx * f * 1.15; me.pitch = clamp(me.pitch + dy * f * 1.15, -.75, .75);
  vel.yaw = lerp(vel.yaw, dx * f * 1.15 / dt, .4); vel.pitch = lerp(vel.pitch, dy * f * 1.15 / dt, .4); dirty = true;
  if (moved > 160) hint.classList.add('gone');
});
function up(e) {
  if (!ptrs.delete(e.pointerId)) return; canvas.classList.remove('drag'); last = null;
  if (e.timeStamp - lastT > 60) vel.yaw = vel.pitch = 0;
  if (!ready || e.type === 'pointercancel' || moved >= 6) return;
  if (current) {
    if (tween) return;
    const u = under(e.clientX, e.clientY);
    if (u.art === current || zoom.tk > 1) { const n = e.timeStamp; if (zoom.tk > 1 && e.pointerType !== 'mouse' && n - tapAt > 350) { tapAt = n; return; } setZoom(zoom.tk > 1 ? 1 : 2.6, e.clientX, e.clientY); }
    else if (u.art) open(u.art); else close();
    return;
  }
  const u = under(e.clientX, e.clientY);
  if (u.art) open(u.art); else if (u.x !== undefined) { tagOff(); go({ x: u.x, z: u.z, y: EYE, pitch: me.pitch * .3 }); }
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('pointerleave', tagOff);
let lastHover = null;
function hover(e) { if (e.pointerType === 'mouse') { lastHover = e; } }
function doHover() {
  const e = lastHover; lastHover = null; if (!e || tween || ptrs.size) return;
  const u = under(e.clientX, e.clientY), over = u.art && u.art !== current && !(zoom.tk > 1);
  tag.classList.toggle('on', !!over); canvas.classList.toggle('point', !!u.art);
  if (over) { tag.textContent = u.art.work.title; tag.style.transform = `translate(${Math.min(e.clientX + 16, W - tag.offsetWidth - 12)}px,${e.clientY + 18}px)`; }
  const show = !current && !u.art && u.x !== undefined;
  if (show) spot.position.set(u.x, .004, u.z); if (show || spot.visible) dirty = true; spot.visible = show;
}
canvas.addEventListener('wheel', e => {
  e.preventDefault(); if (!ready) return; const d = clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120);
  if (current) setZoom(zoom.tk * Math.exp(-d * .0022), e.clientX, e.clientY);
  else if (!tween) { vel.f = clamp(vel.f - d * .011, -2.6, 2.6); dirty = true; hint.classList.add('gone'); }
}, { passive: false });

/* ---------- keys ---------- */
addEventListener('keydown', e => {
  if (!ready || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { if (!list.hidden) { hideList(); $('#openlist').focus(); } else if (zoom.tk > 1) resetZoom(); else close(); return; }
  if (!list.hidden) return;
  if (current) {
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === '+' || e.key === '=') setZoom(zoom.tk * 1.5); else if (e.key === '-') setZoom(zoom.tk / 1.5);
    return;
  }
  if (/^(Arrow|Key[WASD])/.test(e.code)) { keys.add(e.code); e.preventDefault(); dirty = true; hint.classList.add('gone'); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

/* ---------- walking ---------- */
function walk(dt) {
  const k = c => keys.has(c), fwd = (k('ArrowUp') || k('KeyW')) - (k('ArrowDown') || k('KeyS')), side = k('KeyD') - k('KeyA'), rot = k('ArrowLeft') - k('ArrowRight');
  const ease1 = 1 - Math.exp(-dt * 7);
  if (fwd) vel.f = lerp(vel.f, fwd * 1.9, ease1); else vel.f *= Math.exp(-dt * 3.4);
  vel.s = lerp(vel.s || 0, side * 1.5, ease1);
  if (rot) vel.yaw = lerp(vel.yaw, rot * 1.3, ease1);
  if (!ptrs.size) {
    me.yaw += vel.yaw * dt; me.pitch = clamp(me.pitch + vel.pitch * dt, -.75, .75);
    if (!rot) vel.yaw *= Math.exp(-dt * 4.5); vel.pitch *= Math.exp(-dt * 4.5);
  }
  const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), dx = (-sn * vel.f + cs * vel.s) * dt, dz = (-cs * vel.f - sn * vel.s) * dt;
  if (free(me.x + dx, me.z) || !free(me.x, me.z)) me.x += dx; if (free(me.x, me.z + dz) || !free(me.x, me.z)) me.z += dz;
  return Math.abs(vel.f) + Math.abs(vel.s) + Math.abs(vel.yaw) + Math.abs(vel.pitch) > .002;
}

/* ---------- drawing ---------- */
function place(v) {
  camera.position.set(v.x, v.y, v.z); camera.rotation.set(v.pitch, v.yaw, 0); camera.fov = v.fov; camera.aspect = W / H;
  camera.clearViewOffset(); camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = v.sx * 2; camera.projectionMatrix.elements[9] = -v.sy * 2;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
}
function drawMirror() {
  mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z); mirrorCam.rotation.set(-camera.rotation.x, camera.rotation.y, 0);
  mirrorCam.projectionMatrix.copy(camera.projectionMatrix); mirrorCam.projectionMatrix.elements[9] *= -1;
  mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert(); mirrorCam.updateMatrixWorld();
  floorMat.uniforms.vp.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
  const s = spot.visible; floor.visible = spot.visible = false;
  renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null); floor.visible = true; spot.visible = s;
}
let slow = 0, count = 0, total = 0, trial = null, settled = false, before = 0, still = 0, crisp = false;
const sharpen = on => { crisp = on; renderer.setPixelRatio(on ? maxRatio : ratio); draw(); };   // full detail whenever the picture stands still
function frame(now) {
  requestAnimationFrame(frame); const gapMs = now - before, dt = Math.min(gapMs / 1000, .05); before = now;
  const moving = tick(dt);
  if (moving) { still = 0; if (crisp) sharpen(false); }
  else if (ratio < maxRatio && !crisp && ++still > 12) sharpen(true);
  if (moving && gapMs < 200 && !settled) {   // if the machine struggles, draw fewer pixels rather than fewer frames
    total += gapMs; if (gapMs > 21) slow++;
    if (++count === 40) {
      const mean = total / count;
      if (trial && mean > trial.mean * .85) { ratio = trial.ratio; settled = true; resize(); }   // no gain: the screen itself is slower, keep full detail
      else if (slow > 22 && ratio > .8) { trial = { mean, ratio }; ratio = Math.max(.8, ratio * .75); resize(); }
      else trial = null;
      slow = count = total = 0;
    }
  }
}
function tick(dt) {
  let moving = false;
  if (tween) { stepTween(dt); moving = true; }
  else if (!current) moving = walk(dt);
  else {
    const e = 1 - Math.exp(-dt * 9); let r = 0;
    for (const [k, t] of [['k', 'tk'], ['x', 'tx'], ['y', 'ty']]) { const d = zoom[t] - zoom[k]; if (Math.abs(d) < .0004) zoom[k] = zoom[t]; else { zoom[k] += d * e; r = 1; } }
    moving = !!r;
  }
  doHover();
  if (!moving && !dirty) return false;
  dirty = false; draw(); return moving;
}
function draw() {
  const v = view(); place(v);
  if (!current || tween) { drawMirror(); drawPlan(); if (!current) document.body.classList.toggle('dim', roomOf(me.z) === 1); }
  renderer.render(scene, camera);
}

/* ---------- floor plan and list ---------- */
let dot;
function makePlan() {
  const r = ROOMS.map(r => `<rect class="wall" x="${r.x0}" y="${r.z0}" width="${r.x1 - r.x0}" height="${r.z1 - r.z0}"/>`).join('');
  plan.innerHTML = `<svg viewBox="-4.9 -11.6 12.2 16"><g>${r}<rect class="gap" x="1" y="-4.42" width="2.4" height=".54"/></g><g id="me"><path class="cone" d="M0 0 L-1.5 -2.7 A3.1 3.1 0 0 1 1.5 -2.7Z"/><circle class="me" r=".42"/></g>${[...arts.values()].map(a => {
    const x = a.pos.x, z = a.pos.z, ux = a.u.x * .6, uz = a.u.z * .6, o = .1;
    return `<rect class="hit" data-id="${a.id}" x="${x - 1}" y="${z - 1}" width="2" height="2"><title>${a.work.title}</title></rect><line class="w" data-id="${a.id}" x1="${x - ux + a.n.x * o}" y1="${z - uz + a.n.z * o}" x2="${x + ux + a.n.x * o}" y2="${z + uz + a.n.z * o}"/>`; }).join('')}</svg>`;
  dot = $('#me'); plan.addEventListener('click', e => { const id = e.target.dataset.id; if (id) open(arts.get(id)); });
}
function drawPlan() { dot && dot.setAttribute('transform', `translate(${me.x.toFixed(2)} ${me.z.toFixed(2)}) rotate(${(-me.yaw * 57.2958).toFixed(1)})`); }
function markPlan() { plan.querySelectorAll('.w').forEach(l => l.classList.toggle('on', !!current && l.dataset.id === current.id)); }
function hideList() { list.hidden = true; $('#openlist').setAttribute('aria-expanded', 'false'); }
$('#list ul').append(...works.map(w => {
  const li = document.createElement('li'), b = document.createElement('button'), img = new Image(), t = document.createElement('span');
  img.loading = 'lazy'; img.alt = ''; img.src = file(`img/${w.id}-s.webp`); b.type = 'button';
  t.append(Object.assign(document.createElement('b'), { textContent: w.title }), Object.assign(document.createElement('small'), { textContent: w.facts.split(/, (?=oil)/)[0] }));
  b.append(img, t); b.onclick = () => open(arts.get(w.id)); li.append(b); return li;
}));
$('#openlist').onclick = () => { if (!ready) return; list.hidden = false; $('#openlist').setAttribute('aria-expanded', 'true'); $('#closelist').focus(); };
$('#closelist').onclick = () => { hideList(); $('#openlist').focus(); };
$('#back').onclick = close; $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
$('#closer').onclick = () => { const p = artPose(current); setZoom(2.6, W * (.5 - p.sx), H * (.5 - p.sy)); }; $('#unzoom').onclick = () => resetZoom();
$('#home').onclick = () => { if (!ready) return; ++turnId; resetZoom(true); current = null; story.classList.remove('on'); document.body.classList.remove('reading'); setTimeout(() => { if (!current) story.hidden = true; }, 350); address(location.pathname + location.search); go({ ...start(), y: EYE, fov: walkFov(), sx: 0, sy: 0 }); markPlan(); };
addEventListener('hashchange', () => { const a = arts.get(location.hash.slice(1)); if (a && a !== current) open(a, true); });
canvas.addEventListener('webglcontextrestored', () => { dirty = true; });

function fail(t) { const c = $('#curtain'); c.classList.add('error'); c.querySelector('p').textContent = t; }

addEventListener('resize', () => { if (ready) resize(); });
build().then(() => {
  for (const a of arts.values()) a.small = a.mesh.material.map;
  makePlan(); me.fov = walkFov(); tick(0); ready = true;
  document.body.classList.remove('loading');
  const a = arts.get(location.hash.slice(1));
  if (a) open(a, true); else go(start(), { time: 3.8 });
  before = performance.now(); if (!window.HOLD) requestAnimationFrame(frame);
}).catch(e => { console.error(e); fail('The gallery could not load. Check your connection and reload the page.'); });
export const _ = { tick, me, open, close, setZoom, arts, renderer, zoom, go, state: () => ({ tween: !!tween, current: current && current.id, ratio }) };
