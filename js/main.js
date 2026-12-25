/* ---------- 頁面：換頁、鏡頭、每一格的更新 ---------- */
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h !== undefined) e.textContent = h;
  return e;
};
const num = v => Math.round(v).toLocaleString('en-US');

// view：pick 選擇機體、room 訓練機房。mode：free 自由操作、show 招式分解。
const app = {
  view: 'pick', mode: 'free', id: null, unit: null, room: null, foe: null, busy: false, play: true, speed: 1, slow: 1,
      fx: true, auto: true, loop: false, cur: null, res: 1, pushed: false
};
const ear = new Ear();
let cv, gfx, paint;

/* ---------- 鏡頭 ---------- */
const cam = {
  c: [0, 9.4, 0], now: { yaw: -.52, pitch: .09, dist: 64, fov: 30 }, own: { yaw: -.52, pitch: .09, dist: 74 },
      v: { yaw: -.52, pitch: .09, dist: 58, fov: 30 }, w: 0, on: 0, free: false, last: null, rest: 0
};
// 自由操作的鏡頭跟在機體後面：yaw 方向、off 使用者另外轉的角度
const FOL = { yaw: Math.PI, off: 0, pitch: .3, dist: 82, up: 17, side: 9, swing: 0, calm: 0 };
const fol = { ...FOL };
const drag = new Map();
let pinch = 0;

const aspect = () => (cv.clientWidth || 1) / (cv.clientHeight || 1);
const fit = a => Math.max(1, 1.16 / a);
const eyeLevel = b => 9.4 + b.pos[1] * .92 + (b.core[1] - b.pos[1] - 9) * .55;

// 必殺動作自己指定的鏡頭：站在哪裡、看哪裡（往右、往上、往前，遊戲單位）、繞著機體轉到幾度，
// 後面跟著每 1/60 秒靠近多少；最後面加 1 的，看的地方也一起反方向轉。換下一段時從當時的位置接著走。
function staged(p, t) {
  const rate = k => k < 1 ? -60 * Math.log(1 - k) : 1e3;
  let v, g, r, t0;
  const now = u => v.map((x, i) => g[i] + (x - g[i]) * Math.exp(-r[i] * u));
  for (const I of p.items) {
    if (!I.cam || I.i || I.t0 > t) continue;
    const [eye, k, see, turn, q, all = 0] = I.cam;
    if (v) v = now(I.t0 - t0);
    g = [...eye, ...see, turn, all];
    v ||= [...eye, ...see, 0, all];
    r = g.map((_, i) => rate(i < 6 ? k : i < 7 ? q : 1));
    t0 = I.t0;
  }
  return v && now(t - t0);
}

// 出招時自動換的角度，都是以機體面對的方向為準
function autoView(D, t, R) {
  const { kind } = D.W, b = R.me, p = b.pos, sn = Math.sin(b.yaw), cs = Math.cos(b.yaw), y = eyeLevel(b);
  if (b.def === D) R.org = { p: [...p], sn, cs }; // 打完機體會換位置，鏡頭還是以原本站的地方為準
  const v = staged(b.plan(D), t);
  if (v) {
    const O = R.org, all = v[7] > .5, a = v[6] * (all ? -DEG : DEG);
    const rot = (x, z) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
    const [x, z] = rot(v[0], v[2]), [sx, sz] = all ? rot(v[3], v[5]) : [v[3], v[5]];
    const at = (r, u, f) => [O.p[0] + (O.sn * f - O.cs * r) / GU, O.p[1] + u / GU, O.p[2] + (O.cs * f + O.sn * r) / GU];
    const c = at(sx, v[4], sz), d = sub3(at(x, v[1], z), c), L = Math.hypot(...d);
    const need = .5 / aspect(), T = clamp(need, Math.tan(22.5 * DEG), .77); // 直的畫面把視角放寬，不夠再往後退
    return { yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1] / L), dist: L * Math.max(1, need / T) / fit(aspect()),
        c, fov: 2 * Math.atan(T) / DEG };
  }
  const c = d => [p[0] + sn * d, y, p[2] + cs * d], a = aspect(), q = clamp((a - .7) / .6, 0, 1);
  const back = k => Math.max(1, k / a) / fit(a); // 畫面越窄退得越遠
  // 從側面看射擊：算出剛好放得下機體和標靶的距離 D，還有鏡頭要看兩台之間的哪一點 s
  const side = (near, far, turn) => {
    const yaw = mix(-2.6 + turn, -1.98 + turn * .6, q), A = Math.abs(Math.sin(yaw)), B = -Math.cos(yaw);
    const slip = kind === 'ray' ? Math.max(0, (p[0] - b.core[0]) * sn + (p[2] - b.core[2]) * cs) : 0; // 後座力把機體往後推
    const L = clamp(R.gap, 30, far) + slip, me = b.rig.wide * .78, foe = R.foe.b.rig.wide; // 出招時翅膀會往後收
    let K = Math.tan(15 * DEG) * a * .93, s = 0, D = 0;
    for (let i = 0; i < 4 && D < near; i++) {
      if (i) K = (s * A + me) / (near - s * B);
      s = (L * (A - K * B) + foe - me) / (2 * A);
      D = (s * (A + K * B) + me) / K;
    }
    return { yaw: b.yaw + yaw, pitch: mix(.21, .13, q), dist: Math.max(near, D) / fit(a), c: c(s - slip) };
  };
  if (kind === 'melee') return { yaw: b.yaw - 1.05, pitch: .12, dist: 68 * back(1.3), c: c(6) };
  if (['beam', 'gun', 'boom', 'toss', 'shell', 'bits', 'volley', 'ram'].includes(kind)) return side(82, 76, 0);
  if (kind === 'ray') {
    return t < .52 ? { yaw: b.yaw - .3, pitch: .03, dist: 50, c: [p[0], p[1] + 11, p[2]] } : side(100, 100, .1);
  }
  if (kind === 'rush') {
    const k = b.core, T = R.foe.core, L = Math.hypot(k[0] - T[0], k[1] - T[1], k[2] - T[2]);
    const m = k.map((v, i) => (v + T[i]) / 2);
    return { yaw: b.yaw + 1.16, pitch: .1, dist: 62 + Math.min(L, 60) * 1.12, c: [m[0], Math.max(9, m[1]), m[2]] };
  }
  return null;
}

// 把自動角度 want 和原本的角度 base 混在一起，want 沒了就慢慢放掉
function blend(want, base, T, kind, real, snap) {
  cam.kind = want?.fov ? kind : ''; // 正在用必殺自己指定的鏡頭
  const k = r => snap ? 1 : 1 - Math.exp(-real * r), v = cam.v, n = cam.now;
  if (want) {
    let g = cam.w < .02 ? 1 : k(kind === 'rush' ? 6 : 5);
    if (want.fov) { // 指定好的鏡頭：很快接過去，接上以後完全照著走
      cam.on = g === 1 ? 1 : Math.min(1, cam.on + real / .4);
      g = cam.on ** 2;
    }
    else {
      cam.on = 0;
    }
    v.yaw += wrap(want.yaw - v.yaw) * g;
    v.pitch += (want.pitch - v.pitch) * g;
    v.dist += (want.dist - v.dist) * g;
    v.fov += ((want.fov || 30) - v.fov) * g;
  }
  cam.w += ((want ? 1 : 0) - cam.w) * k(want ? want.fov ? 9 : 4.5 : 2.8);
  const w = smooth(cam.w), C = want ? want.c : T, g = k(want && kind === 'rush' ? 7 : 9);
  n.yaw = base.yaw + wrap(v.yaw - base.yaw) * w;
  n.pitch = mix(base.pitch, v.pitch, w);
  n.dist = mix(base.dist, v.dist, w);
  n.fov = mix(base.fov || 30, v.fov, w);
  n.fit = mix(base.fit || fit(aspect()), fit(aspect()), w);
  for (let i = 0; i < 3; i++) {
    cam.c[i] += (C[i] - cam.c[i]) * g;
  }
}

// 必殺的鏡頭有時候會站到標靶身體裡，或是被標靶擋住機體，這時候先不畫標靶
function blocked(eye) {
  const { me, foe } = app.room;
  if (!cam.kind || foe.off) return false;
  const v = sub3(foe.core, eye), to = sub3(me.core, eye), far = Math.hypot(...to), near = Math.hypot(...v);
  const L = v.reduce((s, x, i) => s + x * to[i], 0) / far, side = Math.sqrt(Math.max(0, near * near - L * L));
  return near < 13 || cam.kind !== 'rush' && L > 0 && L < Math.min(far, 45) && side < 6.5;
}

function viewPick(real, snap) {
  cam.rest -= real;
  if (cam.rest <= 0 && !drag.size && !still) cam.own.yaw += real * .3;
  const b = app.unit.body;
  blend(null, cam.own, [b.pos[0], eyeLevel(b), b.pos[2]], '', real, snap);
}

function viewShow(real, snap) {
  const R = app.room, b = R.me, d = R.def;
  if (!d.loop) {
    cam.last = { d, t: 1.3 };
  }
  else if (cam.last && app.play) cam.last.t -= real * Math.max(.5, app.speed);
  const stay = d.loop && app.cur && cam.last?.d === app.cur && cam.last.t > 0, D = stay ? cam.last.d : d;
  const want = app.auto && !cam.free && !D.loop && D.W ? autoView(D, stay ? 1e3 : b.t, R) : null;
  blend(want, cam.own, [b.pos[0], eyeLevel(b), b.pos[2]], D.W?.kind, real, snap);
}

function viewFree(real, snap) {
  const R = app.room, b = R.me, p = b.pos, foe = R.foe, k = r => snap ? 1 : 1 - Math.exp(-real * r);
  const lock = R.lock && !foe.off;
  if (lock) fol.yaw += wrap(R.bearing + Math.PI - fol.yaw) * k(6);
  // 近身時鏡頭繞到旁邊一點，才看得到刀怎麼揮
  fol.calm = lock && app.auto && R.weapon.kind === 'melee' && ['atk', 'chase'].includes(R.state) && R.gap < 45 ? .7 :
      Math.max(0, fol.calm - real);
  fol.swing += ((fol.calm > 0 ? .62 : 0) - fol.swing) * k(fol.calm > 0 ? 4 : 2);
  const yaw = fol.yaw + fol.off + fol.swing, sn = -Math.sin(yaw), cs = -Math.cos(yaw), rise = foe.b.pos[1] - p[1];
  R.view = wrap(yaw - fol.swing - Math.PI);
  R.tilt = clamp(FOL.pitch - fol.pitch, -.5, .9);
  const lead = lock ? clamp(R.gap * .2, 3, 16) * Math.cos(fol.off) : 5, wide = clamp((aspect() - .5) / .7, 0, 1);
  const side = mix(2, FOL.side, wide), up = mix(7, FOL.up, wide); // 站偏一點，機體才不會擋住標靶
  const T = [p[0] + sn * lead - cs * side, p[1] + up + (lock ? clamp(rise * .3, -16, 16) : 0),
      p[2] + cs * lead + sn * side];
  const pitch = clamp(fol.pitch + (lock ? Math.atan2(-rise, R.gap + 50) * .6 : 0), -.1, 1.45);
  const act = R.state === 'act' || R.state === 'chase' && b.def.special;
  if (!act) cam.free = false;
  const want = act && app.auto && !cam.free ? autoView(b.def, b.t, R) : null;
  const base = { yaw, pitch, dist: fol.dist, fov: 40, fit: Math.max(1, .95 / aspect()) ** .75 };
  blend(want, base, T, R.W?.kind, real, snap);
}

function look3(snap) {
  if (app.view === 'pick') {
    viewPick(0, snap);
  }
  else if (app.mode === 'free') {
    viewFree(0, snap);
  }
  else {
    viewShow(0, snap);
  }
}

// 使用者開始拖曳：從現在看到的角度接手
function takeOver() {
  if (app.view === 'room' && app.mode === 'free') {
    if (cam.w > .001) cam.free = true;
    return;
  }
  cam.rest = 4;
  if (cam.w > .001 || !cam.free) {
    Object.assign(cam.own, { yaw: wrap(cam.now.yaw), pitch: cam.now.pitch, dist: cam.now.dist });
    cam.w = 0;
    cam.free = true;
  }
}

function turn(dx, dy) {
  takeOver();
  if (app.view === 'room' && app.mode === 'free') {
    if (app.room.lock) {
      fol.off = wrap(fol.off - dx * .0075);
    }
    else {
      fol.yaw = wrap(fol.yaw - dx * .0065);
    }
    fol.pitch = clamp(fol.pitch + dy * .005, -.1, 1.45);
    return;
  }
  cam.own.yaw -= dx * .0085;
  cam.own.pitch = clamp(cam.own.pitch + dy * .006, -.12, 1.45);
}

function zoom(k) {
  takeOver();
  if (app.view === 'room' && app.mode === 'free') {
    fol.dist = clamp(fol.dist * k, 30, 190);
  }
  else {
    cam.own.dist = clamp(cam.own.dist * k, 16, 240);
  }
}

function resetView() {
  if (app.view === 'room' && app.mode === 'free') {
    Object.assign(fol, { off: 0, pitch: FOL.pitch, dist: FOL.dist });
    return;
  }
  cam.free = false;
  Object.assign(cam.own, { yaw: cam.now.yaw, pitch: cam.now.pitch, dist: cam.now.dist });
  cam.w = 0;
  const a = { ...cam.own }, t0 = performance.now();
  const go = () => {
    const u = smooth((performance.now() - t0) / 450);
    if (drag.size) return;
    cam.own.yaw = a.yaw + wrap(-.52 - a.yaw) * u;
    cam.own.pitch = mix(a.pitch, .09, u);
    cam.own.dist = mix(a.dist, 64, u);
    if (u < 1) requestAnimationFrame(go);
  };
  go();
}

/* ---------- 一格畫面 ---------- */
const SC = {
  VP: new Float32Array(16), SM: new Float32Array(32), R: new Float32Array(9), K: [1, 1], O: [0, 0], eye: [0, 0, 0],
      root: new Float32Array(8), L: norm([-.55, .95, .68]), pl: new Float32Array(16), pc: new Float32Array(12),
      dc: [0, 0, 1, 64], t: 0, rigs: [], small: [], hall: false, decal: null
};

function draw() {
  const w = cv.clientWidth, h = cv.clientHeight, room = app.view === 'room';
  if (!w || !h || !app.unit) return;
  const S = app.unit.stage;
  const q = Math.min(devicePixelRatio || 1, 2) * app.res;
  gfx.resize(Math.max(2, Math.round(w * q)), Math.max(2, Math.round(h * q)));
  const asp = w / h, n = cam.now, f = 1 / Math.tan(n.fov / 2 * DEG), D = n.dist * n.fit, cp = Math.cos(n.pitch);
  const { c } = cam, d = [Math.sin(n.yaw) * cp * D, Math.sin(n.pitch) * D, Math.cos(n.yaw) * cp * D];
  let k = 1;
  if (room) { // 鏡頭不穿牆
    for (const i of [0, 2]) {
      const to = d[i] > 0 ? HALL - 4 : 4 - HALL;
      if (d[i]) k = Math.min(k, Math.max(.05, (to - c[i]) / d[i]));
    }
  }
  const eye = [c[0] + d[0] * k, clamp(c[1] + d[1] * k, .8, room ? WALL - 4 : 1e4), c[2] + d[2] * k];
  if (room) app.room.hide = blocked(eye);
  const bodies = room ? app.room.bodies : [app.unit.body];
  const V = look(eye, c), N = 1, F = 1400;
  mul(SC.VP, new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F),
      0]), V);
  const r = [V[0], V[4], V[8]], u = [V[1], V[5], V[9]], b = [V[2], V[6], V[10]];
  SC.R.set([...r, ...u, ...b]);
  SC.K = [asp / f, 1 / f];
  SC.eye = eye;
  SC.t = S.time;
  SC.hall = room;
  SC.rigs = bodies.map(b => b.rig);
  SC.small = S.small.map(({ rig, p }) => {
    if (!rig.gpu) gfx.small(rig);
    const L = bodies.map(b => Math.hypot(...sub3(b.core, p)));
    return { rig, k: L.indexOf(Math.min(...L)) }; // 影子用離它最近的那台機體的
  });
  SC.root.fill(0);
  bodies.forEach((x, i) => {
    const k = x.core, m = [k[0], Math.max(8, k[1]), k[2]], R = 27, A = 5, B = 230;
    const Q = look([m[0] + SC.L[0] * 85, m[1] + SC.L[1] * 85, m[2] + SC.L[2] * 85], m);
    mul(SC.SM, new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / (B - A), 0, 0, 0, -(B + A) / (B - A), 1]),
        Q, 0, 0, i * 16);
    SC.root.set([k[0], Math.max(0, k[1] - 10.5), k[2], 1], i * 4);
  });
  SC.decal = room ? app.floor : app.unit.floor;
  SC.dc = room ? [0, 0, .9, 240] : [0, 0, 1, 64];
  S.eye = eye;
  ear.at = eye;
  ear.right = r;
  paint.begin(eye, r, u, b, D * k);
  if (app.fx || app.mode === 'free') {
    if (room) {
      app.room.paint(paint);
    }
    else {
      app.unit.body.paint(paint);
      S.paint(paint);
    }
    S.lights(bodies, SC.pl, SC.pc);
  }
  else {
    SC.pc.fill(0);
  }
  gfx.draw(paint, SC);
}

// 3D 的點落在畫面上的哪裡（CSS 像素），在鏡頭後面就沒有
function project(p) {
  const M = SC.VP, w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
  if (w < 1) return null;
  const x = (M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w;
  const y = (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w;
  return [(x * .5 + .5) * cv.clientWidth, (.5 - y * .5) * cv.clientHeight, w];
}

function tick(real) {
  if (!app.unit) return;
  const dt = Math.min(real, .05);
  if (app.view === 'pick') {
    picker.step(dt);
    viewPick(real);
  }
  else if (app.mode === 'free') {
    input.poll(app.room.cmd, real);
    app.room.step(dt * app.slow);
    viewFree(real);
  }
  else {
    if (app.play) app.room.step(dt * app.speed);
    viewShow(real);
  }
  draw();
  if (app.view === 'room') {
    if (app.mode === 'free') {
      hud.update(real);
    }
    else {
      show.time();
    }
  }
}

let last = 0, slow = 0, cnt = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const real = clamp((now - last) / 1000, 0, .1);
  last = now;
  tick(real);
  slow += real;
  if (++cnt === 90) { // 跑不動就降低解析度
    if (slow / 90 > .026 && app.res > .55) app.res *= .82;
    slow = cnt = 0;
  }
}

/* ---------- 地板圖案 ---------- */
function floorArt(size, span, paintIt) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), u = size / span;
  g.translate(size / 2, size / 2);
  const ink = 'rgba(214,224,226,';
  const ring = (r, w, a, A = 0, B = TAU, col) => {
    g.beginPath();
    g.arc(0, 0, r * u, A, B);
    g.lineWidth = w * u;
    g.strokeStyle = col || ink + a + ')';
    g.stroke();
  };
  const ticks = (r, n, big, len, w) => {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate(i * TAU / n);
      g.fillStyle = ink + (i % big ? .32 : .62) + ')';
      g.fillRect(-w / 2 * u, r * u, w * u, (i % big ? len * .47 : len) * u);
      g.restore();
    }
  };
  const text = (s, r, mid, size, a) => {
    g.font = '600 ' + size * u + 'px Bahnschrift,"DIN Alternate","Arial Narrow",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = ink + a + ')';
    const W = [...s].map(x => g.measureText(x).width + size * u * .16), T = W.reduce((a, b) => a + b, 0);
    let x = -T / 2;
    [...s].forEach((ch, i) => {
      g.save();
      g.rotate(mid - (x + W[i] / 2) / (r * u));
      g.translate(0, r * u);
      g.fillText(ch, 0, 0);
      g.restore();
      x += W[i];
    });
  };
  paintIt({ g, u, ink, ring, ticks, text });
  return gfx.decal(c);
}

const unitFloor = en => floorArt(1024, 64, ({ g, u, ink, ring, ticks, text }) => {
  const s = en.replace(/ Gundam$/i, '').toUpperCase(), size = Math.min(3.1, 46 / s.length);
  ring(29, .35, .5);
  ring(23.2, .18, .42);
  ticks(29.4, 72, 6, 1.5, .18);
  for (const a of [0, Math.PI]) {
    for (let i = 0; i < 9; i++) {
      ring(26.1, 3.2, 1, a - .27 + i * .06, a - .238 + i * .06, 'rgba(222,96,140,.62)');
    }
  }
  text(s, 26.1, 0, size, .72);
  text(s, 26.1, Math.PI, size, .72);
  g.fillStyle = ink + '.6)';
  g.beginPath();
  g.moveTo(0, 21.4 * u);
  g.lineTo(-1.5 * u, 19.2 * u);
  g.lineTo(1.5 * u, 19.2 * u);
  g.fill();
});

// 機房中央：以標靶為中心的距離圈，數字和資料表的射程用同一個單位
const roomFloor = () => floorArt(2048, 240, ({ g, u, ink, ring, ticks, text }) => {
  for (const d of [200, 400, 600]) {
    const r = d / GU;
    ring(r, .5, .5);
    ticks(r + .6, d / 5, 5, 1.8, .22);
    for (let i = 0; i < 4; i++) {
      text(String(d), r + 5, i * Math.PI / 2, 4.6, .62);
    }
  }
  ring(14, .3, .45);
  for (let i = 0; i < 4; i++) {
    ring(17, 2.4, 1, i * Math.PI / 2 + .5, i * Math.PI / 2 + 1.07, 'rgba(222,96,140,.6)');
  }
  g.fillStyle = ink + '.4)';
  for (const [x, y, w, h] of [[-.2, -11, .4, 22], [-11, -.2, 22, .4]]) {
    g.fillRect(x * u, y * u, w * u, h * u);
  }
});

/* ---------- 換頁 ---------- */
// 載入一台機體並放進顯示卡，載過的直接用
async function unitOf(id) {
  const u = await loadUnit(id);
  if (!u.body) {
    gfx.add(u.H);
    u.stage = new Stage();
    u.stage.ear = ear;
    u.body = new Body(u.H, u.U, u.stage);
    for (const k in u.body.rigs) {
      const rig = u.body.rigs[k], W = u.body.arms[k].find(w => w.boom); // 會飛出去的武器另外多畫一份
      gfx.body(rig, W ? rig.mesh[rig.ix.get(W.boom.part.toLowerCase())] : undefined);
    }
    u.body.tick(0, () => {});
  }
  return u;
}

async function target() {
  const t = await loadUnit('target');
  if (!app.foe) {
    gfx.add(t.H);
    app.foe = new Body(t.H, t.U, new Stage());
    gfx.body(app.foe.rig);
  }
  return app.foe;
}

function fail(e) {
  console.error(e);
  const L = $('#load');
  L.textContent = e.message === 'webgl' ? '這個瀏覽器沒有開啟 WebGL2，無法顯示 3D 模型。請改用新版 Chrome 或 Edge。' : '載入失敗：' + e.message;
  L.classList.add('bad');
  document.body.classList.remove('ready');
}

function setView(view, mode = app.mode) {
  app.view = view;
  app.mode = mode;
  const A = $('#app');
  A.dataset.view = view;
  A.dataset.mode = mode;
  for (const b of $$('#mode button')) {
    b.setAttribute('aria-pressed', b.dataset.m === mode);
  }
  const s = $('.stage');
  s.classList.remove('cut');
  void s.offsetWidth;
  s.classList.add('cut'); // 換頁時淡入
  hud.open(false);
  ear.hush();
  ear.hold(false);
  cam.w = 0;
  cam.free = false;
  cam.last = null;
  input.clear();
}

async function enter(id) {
  if (app.busy) return;
  app.busy = true;
  picker.wait(true);
  try {
    const [u, foe] = await Promise.all([unitOf(id), target()]);
    await picker.choose(id); // 從網址直接進來，或是載入時又點了別台
    foe.S = u.stage;
    if (!u.room) u.room = new Room(u.stage, u.body, foe);
    app.room = u.room;
    if (u.body.form !== picker.form && u.U.forms[picker.form]) u.body.setForm(picker.form);
    hud.join(u);
    show.join(u);
    ear.need([...new Set([...u.H.sounds, ...foe.H.sounds])]);
    startFree();
    if (location.hash !== '#' + id) {
      app.pushed = true;
      location.hash = id;
    }
    document.title = picker.item(id).name + '｜鋼彈訓練機房'; // 先換網址再換標題，按上一頁時標題才會對
  }
  catch (e) {
    fail(e);
  }
  app.busy = false;
  picker.wait(false);
}

function startFree() {
  const R = app.room;
  setView('room', 'free');
  R.mode = 'free';
  app.unit.stage.mute = false;
  R.place();
  Object.assign(fol, FOL);
  viewFree(0, true);
  hud.fresh();
}

function startShow() {
  setView('room', 'show');
  app.room.mode = 'show';
  Object.assign(cam.own, { yaw: -.52, pitch: .09, dist: 64 });
  show.idle();
  viewShow(0, true);
}

function leave() {
  setView('pick');
  if (document.pointerLockElement) document.exitPointerLock();
  document.title = '選擇機體｜鋼彈訓練機房';
  if (location.hash) { // 網址也退回選擇頁
    try {
      app.pushed ? history.back() : history.replaceState(null, '', location.pathname + location.search);
    }
    catch {
      location.hash = '';
    }
  }
  app.pushed = false;
  picker.back();
  viewPick(0, true);
}

function route() {
  const id = location.hash.slice(1), x = picker.item(id);
  if (x?.ready) {
    if (app.view !== 'room' || app.id !== id) enter(id);
  }
  else if (app.view === 'room') {
    leave();
  }
}

/* ---------- 滑鼠和手指 ---------- */
function pointers() {
  const freeRoom = () => app.view === 'room' && app.mode === 'free';
  cv.addEventListener('pointerdown', e => {
    ear.open();
    if (e.button === 2 && freeRoom()) return hud.lock();
    if (e.button > 0) return;
    drag.set(e.pointerId, { x: e.clientX, y: e.clientY, go: 0, t: performance.now(), mouse: e.pointerType === 'mouse' });
    pinch = 0;
    if (document.pointerLockElement === cv) {
      input.fire = true;
      input.tap();
      return;
    }
    cv.setPointerCapture(e.pointerId);
    cv.classList.add('grab');
  });
  cv.addEventListener('pointermove', e => {
    if (document.pointerLockElement === cv) return turn(e.movementX * .42, e.movementY * .42);
    const a = drag.get(e.pointerId);
    if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!dx && !dy) return;
    a.x = e.clientX;
    a.y = e.clientY;
    a.go += Math.abs(dx) + Math.abs(dy);
    if (a.go < 5) return;
    if (drag.size === 1) return turn(dx, dy);
    const [p, q] = [...drag.values()], l = Math.hypot(p.x - q.x, p.y - q.y);
    if (pinch) zoom(pinch / l);
    pinch = l;
  });
  const up = e => {
    const a = drag.get(e.pointerId);
    drag.delete(e.pointerId);
    pinch = 0;
    if (!drag.size) cv.classList.remove('grab');
    if (a?.mouse && a.go < 5 && performance.now() - a.t < 300 && e.type === 'pointerup' && freeRoom()) {
      input.tap(); // 點一下是攻擊，拖曳是轉視角
    }
    input.fire = false;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => freeRoom() && e.preventDefault());
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(Math.exp((e.deltaMode ? e.deltaY * 24 : e.deltaY) * .0011));
  }, { passive: false });
  cv.addEventListener('dblclick', () => freeRoom() || resetView());
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => location.reload());
}

const press = (b, on) => b.setAttribute('aria-pressed', !!on);

function controls() {
  pointers();
  $('#back').addEventListener('click', leave);
  $('#home').addEventListener('click', resetView);
  $('#sound').addEventListener('click', () => press($('#sound'), ear.toggle()));
  press($('#sound'), ear.on);
  for (const b of $$('#mode button')) {
    b.addEventListener('click', () => {
      if (b.dataset.m === app.mode) return;
      b.dataset.m === 'free' ? startFree() : startShow();
    });
  }
  addEventListener('pointerdown', () => ear.open(), true);
  addEventListener('keydown', () => ear.open(), true);
  addEventListener('click', e => { // 用滑鼠按完按鈕就把焦點還給畫面，空白鍵才不會又按到它
    const b = e.detail > 0 && e.target.closest('button');
    if (b) b.blur();
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || app.view !== 'room') return;
    if (app.mode === 'free') {
      input.key(e, true);
    }
    else {
      show.key(e);
    }
  });
  addEventListener('keyup', e => input.key(e, false));
  addEventListener('blur', () => input.clear());
  addEventListener('hashchange', route);
}

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function boot() {
  cv = $('#cv');
  try {
    gfx = new View(cv);
    paint = new Paint();
    app.floor = roomFloor();
    if (still) app.auto = false;
    picker.start();
    hud.start();
    show.start();
    controls();
    const id = location.hash.slice(1), first = picker.item(id)?.ready ? id : FILES.roster.find(x => x.ready).id;
    await picker.choose(first);
    viewPick(0, true);
    draw();
    document.body.classList.add('ready');
    requestAnimationFrame(t => {
      last = t;
      loop(t);
    });
    if (first === id) await enter(id);
    target().catch(() => {}); // 先把標靶載好，按下去就能進
  }
  catch (e) {
    fail(e);
  }
}

boot();
