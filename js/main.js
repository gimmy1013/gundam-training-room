/* ---------- 頁面：鏡頭、操作、時間軸 ---------- */
const $ = s => document.querySelector(s);
const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h !== undefined) e.textContent = h;
  return e;
};

const FOV = 30 * DEG, wrap = a => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};

const cam = {
  yaw: -.52, pitch: .09, dist: 64, c: [0, 9, 0], w: 0, free: false,
      v: { yaw: -.52, pitch: .09, dist: 58, c: [0, 9, 0] }, now: {}
};

const ui = { form: 'A', play: true, speed: 1, fx: true, auto: true, spin: false, loop: false, cur: null, view: 1 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) ui.auto = false;
let sim, view, paint, cv, H, decal = { x: 0, z: 0, a: 1, to: 1 };
const aspect = () => (cv.clientWidth || 1) / (cv.clientHeight || 1);
const fit = a => Math.max(1, 1.16 / a);
const eyeLevel = () => {
  const p = sim.pos, k = sim.node("Bipcore");
  return 9.4 + p[1] * .92 + (k[1] - p[1] - 9) * .55;
};

function autoView(d, t) {
  const s = sim, p = s.pos, c = y => [p[0], eyeLevel(), p[2] + y];
  if (d.cam === 'melee') return { yaw: -1.05, pitch: .12, dist: 66, c: c(3) };
  if (d.cam === 'gun') {
    const a = aspect(), q = clamp((a - .7) / .6, 0, 1);
    return {
      yaw: mix(-2.6, -1.98, q), pitch: mix(.2, .13, q),
          dist: (q < 1 ? mix(96, 118, q) : Math.max(82, 118 * 1.31 / a)) / fit(a), c: c(mix(15, 26, q))
    };
  }
  if (d.cam === 'ray') {
    return t < .52 ? { yaw: -.3, pitch: .03, dist: 50, c: [p[0], 11, p[2]] } : (() => {
      const a = aspect(), q = clamp((a - .7) / .6, 0, 1);
      return {
        yaw: mix(-2.5, -1.92, q), pitch: mix(.22, .13, q),
            dist: (q < 1 ? mix(96, 126, q) : Math.max(92, 126 * 1.31 / a)) / fit(a), c: c(mix(15, 25, q))
      };
    })();
  }
  if (d.cam === 'super') {
    const k = s.node('Bipcore'), T = [s.pos[0], AIM, s.pos[2] + NEAR];
    const m = [0, 1, 2].map(i => (k[i] + T[i]) / 2);
    const L = Math.hypot(k[0] - T[0], k[1] - T[1], k[2] - T[2]);
    return { yaw: 1.16, pitch: .1, dist: 62 + L * 1.12, c: [m[0], Math.max(9, m[1]), m[2]] };
  }
  return null;
}

function moveCamera(real, snap) {
  const s = sim;
  if (!s.def.loop) {
    cam.last = { d: s.def, t: .7 };
  }
  else if (cam.last && ui.play) cam.last.t -= real * Math.max(.5, ui.speed);
  const stay = s.def.loop && ui.cur && cam.last?.d === ui.cur && cam.last.t > 0;
  const d = stay ? cam.last.d : s.def;
  const want = ui.auto && !cam.free && !d.loop ? autoView(d, stay ? 1e3 : s.t) : null;
  const k = r => snap ? 1 : 1 - Math.exp(-real * r);
  if (want) {
    const g = cam.w < .02 ? 1 : k(d.cam === 'super' ? 6 : 5);
    const v = cam.v;
    v.yaw += wrap(want.yaw - v.yaw) * g;
    v.pitch += (want.pitch - v.pitch) * g;
    v.dist += (want.dist - v.dist) * g;
  }
  cam.w += ((want ? 1 : 0) - cam.w) * k(want ? 4.5 : 2.8);
  if (ui.spin && d.loop && !drag.size) cam.yaw += real * .35;
  const w = smooth(cam.w), v = cam.v, p = s.pos, n = cam.now;
  n.yaw = cam.yaw + wrap(v.yaw - cam.yaw) * w;
  n.pitch = mix(cam.pitch, v.pitch, w);
  n.dist = mix(cam.dist, v.dist, w);
  const T = want ? want.c : [p[0], eyeLevel(), p[2]], g = k(want && d.cam === 'super' ? 7 : 9);
  for (let i = 0; i < 3; i++) {
    cam.c[i] += (T[i] - cam.c[i]) * g;
  }
}

function takeOver() {
  if (cam.w > .001 || !cam.free) {
    cam.yaw = wrap(cam.now.yaw);
    cam.pitch = cam.now.pitch;
    cam.dist = cam.now.dist;
    cam.w = 0;
    cam.free = true;
  }
}

const SC = {
  VP: new Float32Array(16), SM: new Float32Array(16), R: new Float32Array(9), K: [1, 1], O: [0, 0], eye: [0, 0, 0],
      root: [0, 0, 0], L: norm([-.55, .95, .68]), pl: new Float32Array(16), pc: new Float32Array(12), dc: [0, 0, 1],
      t: 0
};

function draw() {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  const q = Math.min(devicePixelRatio || 1, 2) * ui.view;
  view.resize(Math.max(2, Math.round(w * q)), Math.max(2, Math.round(h * q)));
  const asp = w / h, f = 1 / Math.tan(FOV / 2), n = cam.now, D = n.dist * fit(asp);
  const cp = Math.cos(n.pitch), c = cam.c;
  const eye = [c[0] + Math.sin(n.yaw) * cp * D, Math.max(.8, c[1] + Math.sin(n.pitch) * D),
      c[2] + Math.cos(n.yaw) * cp * D];
  const V = look(eye, c), N = 1, F = 1400;
  mul(SC.VP, new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F),
      0]), V);
  const r = [V[0], V[4], V[8]], u = [V[1], V[5], V[9]], b = [V[2], V[6], V[10]];
  SC.R.set([...r, ...u, ...b]);
  SC.K = [asp / f, 1 / f];
  SC.eye = eye;
  SC.t = sim.time;
  const k = sim.node('Bipcore'), m = [k[0], Math.max(8, k[1]), k[2]];
  const Q = look([m[0] + SC.L[0] * 85, m[1] + SC.L[1] * 85, m[2] + SC.L[2] * 85], m), R = 27, A = 5;
  const B = 190;
  mul(SC.SM, new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / (B - A), 0, 0, 0, -(B + A) / (B - A), 1]),
      Q);
  SC.root = [k[0], Math.max(0, k[1] - 10.5), k[2]];
  SC.dc = [decal.x, decal.z, decal.a];
  sim.eye = eye;
  paint.begin(eye, r, u, b, D);
  if (ui.fx) {
    sim.paint(paint);
    sim.lights(SC.pl, SC.pc);
  }
  else {
    SC.pc.fill(0);
  }
  view.draw(sim.rig, paint, SC);
}

function floorPaint(real) {
  const p = sim.pos, far = Math.hypot(p[0] - decal.x, p[2] - decal.z) > 26, rest = sim.def.loop;
  if (far && rest) {
    decal.a -= real * 2.5;
    if (decal.a <= 0) {
      decal.x = p[0];
      decal.z = p[2];
    }
  }
  else {
    decal.a = Math.min(1, decal.a + real * 1.6);
  }
  decal.a = clamp(decal.a, 0, 1);
}

/* ---------- 操作 ---------- */
const drag = new Map();
let pinch = 0;

function pointers() {
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, [e.clientX, e.clientY]);
    cv.classList.add('grab');
    pinch = 0;
  });
  cv.addEventListener('pointermove', e => {
    const a = drag.get(e.pointerId);
    if (!a) return;
    const dx = e.clientX - a[0], dy = e.clientY - a[1];
    if (!dx && !dy) return;
    takeOver();
    a[0] = e.clientX;
    a[1] = e.clientY;
    if (drag.size === 1) {
      cam.yaw -= dx * .0085;
      cam.pitch = clamp(cam.pitch + dy * .006, -.12, 1.45);
    }
    else {
      const [p, q] = [...drag.values()], l = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (pinch) cam.dist = clamp(cam.dist * pinch / l, 16, 240);
      pinch = l;
    }
  });
  const up = e => {
    drag.delete(e.pointerId);
    pinch = 0;
    if (!drag.size) cv.classList.remove('grab');
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    takeOver();
    cam.dist = clamp(cam.dist * Math.exp((e.deltaMode ? e.deltaY * 24 : e.deltaY) * .0011), 16, 240);
  }, { passive: false });
  cv.addEventListener('dblclick', resetView);
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => location.reload());
}

function resetView() {
  cam.free = false;
  cam.yaw = cam.now.yaw;
  cam.pitch = cam.now.pitch;
  cam.dist = cam.now.dist;
  cam.w = 0;
  const a = [cam.yaw, cam.pitch, cam.dist], t0 = performance.now();
  const go = () => {
    const u = smooth((performance.now() - t0) / 450);
    if (drag.size) return;
    cam.yaw = a[0] + wrap(-.52 - a[0]) * u;
    cam.pitch = mix(a[1], .09, u);
    cam.dist = mix(a[2], 64, u);
    if (u < 1) requestAnimationFrame(go);
  };
  go();
}

const defs = new Map();

function defOf(form, m, v) {
  const k = m.id + v;
  if (!defs.has(k)) {
    defs.set(k, {
      id: m.id, variant: v, form, name: m.name, label: m.v[v][0], special: m.type === '必殺', seq: m.v[v][1],
          kind: m.kind, hold: m.hold, cam: m.cam, from: m.from, w: m.w, hit: m.hit
    });
  }
  return defs.get(k);
}

function basicOf(g, [label, [id, seq]]) {
  if (!defs.has(id)) defs.set(id, { id, variant: '', name: g + '・' + label, label: '', seq, kind: 'none' });
  return defs.get(id);
}

const CHANGE = {
  A: {
    id: 'toB', variant: '', form: 'B', name: '背包分離', label: '',
        seq: [P('change_ma', { r: 1.15, show: ['rnd'], fade: .05 })], kind: 'none', next: 'B'
  }, B: {
    id: 'toA', variant: '', form: 'B', name: '背包合體', label: '', seq: [P('change_ms', { r: 1.15 })], kind: 'none',
        next: 'A'
  }
};

function run(def) {
  if (!def) return;
  cam.free = false;
  ui.cur = def;
  sim.start(def);
  setPlay(true);
  timeline();
  mark();
}

function idle() {
  ui.cur = null;
  sim.start(IDLE);
  setPlay(true);
  timeline();
  mark();
}

function swapForm(k) {
  if (k === ui.form) return;
  ui.form = k;
  run(CHANGE[k === 'B' ? 'A' : 'B']);
  list();
  mark();
}

function finished(def) {
  if (def.next && def.next !== sim.form) {
    sim.setForm(def.next);
    sim.start(IDLE);
    return;
  }
  if (ui.loop && !def.next) {
    sim.start(def);
  }
  else {
    sim.start(IDLE);
  }
}

function setPlay(on) {
  ui.play = on;
  const b = $('#play');
  b.classList.toggle('on', on);
  b.setAttribute('aria-label', on ? '暫停' : '播放');
  b.title = on ? '暫停（空白鍵）' : '播放（空白鍵）';
}

function chip(text, fn, key) {
  const b = el('button', 'chip', text);
  b.type = 'button';
  b.dataset.k = key;
  b.addEventListener('click', fn);
  return b;
}

function list() {
  const L = $('#weapons');
  L.replaceChildren();
  for (const m of MOVES[ui.form]) {
    const r = el('li', 'wep' + (m.type === '必殺' ? ' sp' : ''));
    r.dataset.id = m.id;
    const n = el('span', 'no', m.key), t = el('div', 'ttl');
    t.append(el('b', '', m.name), el('span', 'ty', m.type));
    const c = el('div', 'chips');
    for (const v in m.v) {
      c.append(chip(m.v[v][0], () => run(defOf(ui.form, m, v)), m.id + v));
    }
    r.append(n, t, c);
    L.append(r);
  }
  for (const b of document.querySelectorAll('#form button')) {
    b.setAttribute('aria-pressed', b.dataset.f === ui.form);
  }
}

function basics() {
  const L = $('#basics');
  for (const [g, a] of BASIC) {
    const r = el('div', 'row');
    r.append(el('span', 'g', g));
    const c = el('div', 'chips');
    for (const x of a) {
      const d = basicOf(g, x);
      c.append(chip(x[0], () => run(d), d.id));
    }
    r.append(c);
    L.append(r);
  }
}

function mark() {
  const k = ui.cur ? ui.cur.id + ui.cur.variant : '';
  for (const b of document.querySelectorAll('.chip')) {
    b.setAttribute('aria-pressed', b.dataset.k === k);
  }
  for (const w of document.querySelectorAll('.wep')) {
    w.classList.toggle('on', !!ui.cur && w.dataset.id === ui.cur.id);
  }
  const n = $('#now');
  n.classList.toggle('sp', !!ui.cur?.special);
  n.textContent = ui.cur ? ui.cur.name + (ui.cur.label && !ui.cur.special ? '・' + ui.cur.label : '') : '待機';
}

function timeline() {
  const T = $('#marks'), s = $('#seek');
  T.replaceChildren();
  if (!ui.cur) {
    s.disabled = true;
    s.value = 0;
    s.max = 1;
    shown = '';
    $('#time').textContent = '';
    paintBar();
    return;
  }
  const p = sim.def === ui.cur ? sim.p : sim.plan(ui.cur);
  ui.dur = p.dur;
  s.disabled = false;
  s.max = p.dur;
  s.value = 0;
  for (const I of p.items) {
    if (I.t0 > 0 && !I.i) {
      const e = el('i', 'cut');
      e.style.left = I.t0 / p.dur * 100 + '%';
      T.append(e);
    }
  }
  for (const h of p.hits) {
    const e = el('i', 'hit');
    e.style.left = h.t / p.dur * 100 + '%';
    T.append(e);
  }
  paintBar();
}

function paintBar() {
  const s = $('#seek');
  s.style.setProperty('--p', s.max > 0 ? s.value / s.max : 0);
}

let shown = '';

function tellTime() {
  if (!ui.cur) return;
  const on = sim.def === ui.cur, t = on ? sim.t : ui.dur;
  const x = t.toFixed(2) + ' / ' + ui.dur.toFixed(2) + ' 秒';
  if (x !== shown) {
    shown = x;
    $('#time').textContent = x;
    $('#seek').setAttribute('aria-valuetext', x);
    if (!scrub) {
      $('#seek').value = t;
      paintBar();
    }
  }
}

let scrub = false;

function seekTo(t) {
  if (!ui.cur) return;
  setPlay(false);
  sim.seek(ui.cur, t);
  moveCamera(0, ui.auto && !cam.free);
  tellTime();
}

function variant(i) {
  const m = MOVES[ui.form][i];
  if (!m) return;
  const V = Object.keys(m.v);
  const c = ui.cur && ui.cur.id === m.id ? V.indexOf(ui.cur.variant) : -1;
  run(defOf(ui.form, m, V[(c + 1) % V.length]));
}

function again() {
  if (ui.cur) {
    if (ui.cur.next) {
      const k = ui.cur.next;
      ui.form = k === 'B' ? 'A' : 'B';
      sim.setForm(ui.form);
      swapForm(k);
    }
    else {
      run(ui.cur);
    }
  }
}

function flip(id, key, fn) {
  const b = $(id);
  b.setAttribute('aria-pressed', ui[key]);
  b.addEventListener('click', () => {
    ui[key] = !ui[key];
    b.setAttribute('aria-pressed', ui[key]);
    fn?.();
  });
}

function controls() {
  pointers();
  $('#play').addEventListener('click', () => {
    if (!ui.play && ui.cur && sim.def === ui.cur && sim.t >= ui.dur - 2e-3) {
      run(ui.cur);
    }
    else {
      setPlay(!ui.play);
    }
  });
  $('#again').addEventListener('click', again);
  $('#stand').addEventListener('click', idle);
  const s = $('#seek');
  s.addEventListener('input', () => {
    scrub = true;
    paintBar();
    seekTo(+s.value);
  });
  s.addEventListener('change', () => {
    scrub = false;
  });
  s.addEventListener('pointerup', () => s.blur());
  for (const b of document.querySelectorAll('#speed button')) {
    b.addEventListener('click', () => {
      ui.speed = +b.dataset.s;
      for (const c of document.querySelectorAll('#speed button')) {
        c.setAttribute('aria-pressed', c === b);
      }
    });
  }
  flip('#fx', 'fx');
  flip('#auto', 'auto', () => {
    cam.free = false;
  });
  flip('#spin', 'spin');
  flip('#loop', 'loop');
  $('#home').addEventListener('click', resetView);
  for (const b of document.querySelectorAll('#form button')) {
    b.addEventListener('click', () => swapForm(b.dataset.f));
  }
  addEventListener('click', e => {
    const b = e.detail > 0 && e.target.closest('button');
    if (b) b.blur();
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target, inBtn = t.tagName === 'BUTTON', k = e.key;
    if (k === ' ' && !inBtn) {
      e.preventDefault();
      $('#play').click();
    }
    else if (/^[1-4]$/.test(k)) {
      variant(+k - 1);
    }
    else if (k === 'f' || k === 'F') {
      swapForm(ui.form === 'A' ? 'B' : 'A');
    }
    else if (k === 'r' || k === 'R') {
      again();
    }
    else if (k === '0') {
      idle();
    }
    else if (t === cv && k.startsWith('Arrow')) {
      e.preventDefault();
      takeOver();
      if (k === 'ArrowLeft') cam.yaw -= .12;
      if (k === 'ArrowRight') cam.yaw += .12;
      if (k === 'ArrowUp') cam.pitch = clamp(cam.pitch + .08, -.12, 1.45);
      if (k === 'ArrowDown') cam.pitch = clamp(cam.pitch - .08, -.12, 1.45);
    }
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && t.id !== 'seek' && ui.cur) {
      e.preventDefault();
      seekTo(clamp((sim.def === ui.cur ? sim.t : ui.dur) + (k === 'ArrowLeft' ? -1 : 1) / 30, 0, ui.dur));
    }
  });
}

function ground() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d'), u = 16;
  g.translate(512, 512);
  const ink = 'rgba(214,224,226,';
  const ring = (r, w, a, A = 0, B = TAU, col) => {
    g.beginPath();
    g.arc(0, 0, r * u, A, B);
    g.lineWidth = w * u;
    g.strokeStyle = col || ink + a + ')';
    g.stroke();
  };
  ring(29, .35, .5);
  ring(23.2, .18, .42);
  for (let i = 0; i < 72; i++) {
    g.save();
    g.rotate(i * TAU / 72);
    g.fillStyle = ink + (i % 6 ? .32 : .62) + ')';
    g.fillRect(-.09 * u, 29.4 * u, .18 * u, (i % 6 ? .7 : 1.5) * u);
    g.restore();
  }
  for (const a of [0, Math.PI]) {
    for (let i = 0; i < 9; i++) {
      const s = a - .27 + i * .06;
      ring(26.1, 3.2, 1, s, s + .032, 'rgba(222,96,140,.62)');
    }
  }
  const text = (s, r, mid, size, col) => {
    g.font = '600 ' + size * u + 'px Bahnschrift,"DIN Alternate","Arial Narrow",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = col;
    const W = [...s].map(x => g.measureText(x).width + size * u * .16);
    const T = W.reduce((a, b) => a + b, 0);
    let x = -T / 2;
    [...s].forEach((ch, i) => {
      const a = mid - (x + W[i] / 2) / (r * u);
      g.save();
      g.rotate(a);
      g.translate(0, r * u);
      g.fillText(ch, 0, 0);
      g.restore();
      x += W[i];
    });
  };
  text('INFINITE JUSTICE', 26.1, 0, 3.1, ink + '.72)');
  text('INFINITE JUSTICE', 26.1, Math.PI, 3.1, ink + '.72)');
  g.fillStyle = ink + '.6)';
  g.beginPath();
  g.moveTo(0, 21.4 * u);
  g.lineTo(-1.5 * u, 19.2 * u);
  g.lineTo(1.5 * u, 19.2 * u);
  g.fill();
  return c;
}

let last = 0, slow = 0, cnt = 0;

function tick(real) {
  if (ui.play) sim.step(Math.min(real, .05) * ui.speed);
  moveCamera(real);
  floorPaint(real);
  draw();
  tellTime();
}

function loop(now) {
  requestAnimationFrame(loop);
  const real = clamp((now - last) / 1000, 0, .1);
  last = now;
  tick(real);
  slow += real;
  if (++cnt === 90) {
    if (slow / 90 > .026 && ui.view > .55) ui.view *= .82;
    slow = cnt = 0;
  }
}

async function boot() {
  cv = $('#cv');
  try {
    H = await unpack();
    view = new View(cv, H);
    paint = new Paint(H);
    sim = new Sim(H);
    sim.done = finished;
    const se = H.names.indexOf('SE'), sm = H.forms.B.nodes.find(n => n[0] === se)[2];
    view.body(sim.rigs.A);
    view.body(sim.rigs.B, sm);
    view.setDecal(ground());
    list();
    basics();
    controls();
    mark();
    timeline();
    moveCamera(0, true);
    draw();
    document.body.classList.add('ready');
    requestAnimationFrame(t => {
      last = t;
      loop(t);
    });
  }
  catch (e) {
    console.error(e);
    $('#load').textContent = String(e.message) === 'webgl' ? '這個瀏覽器沒有開啟 WebGL2，無法顯示 3D 模型。請改用新版 Chrome 或 Edge。' : '模型載入失敗：' + e.message;
    $('#load').classList.add('bad');
  }
}

window.__demo = {
  get sim() {
    return sim;
  }, get cam() {
    return cam;
  }, ui, view: () => view, tick, draw, run: (id, v = 'stay') => {
    const f = id[0];
    if (MOVES[f]) {
      const m = MOVES[f].find(m => m.id === id);
      if (m) {
        if (ui.form !== f) {
          ui.form = f;
          sim.setForm(f);
          sim.start(IDLE, true);
          list();
        }
        run(defOf(f, m, v));
        return;
      }
    }
    run(defs.get(id));
  }, at(t) {
    seekTo(t);
    moveCamera(0, true);
    draw();
  }, look(yaw, pitch, dist) {
    takeOver();
    Object.assign(cam, { yaw, pitch, dist });
    moveCamera(0, true);
    draw();
  }, form(k) {
    ui.form = k;
    sim.setForm(k);
    sim.start(IDLE, true);
    ui.cur = null;
    list();
    mark();
    timeline();
  }
};

boot();
