'use strict';

/* ---------- 數學工具（4x4 矩陣以直行排列） ---------- */
const TAU = Math.PI * 2, DEG = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t, smooth = t => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};

const mul = (o, a, b, ao = 0, bo = 0, oo = 0) => {
  const t = mul.t;
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      t[c * 4 + r] = a[ao + r] * b[bo + c * 4] + a[ao + 4 + r] * b[bo + c * 4 + 1] + a[ao + 8 + r] * b[bo + c * 4 + 2] + a[ao + 12 + r] * b[bo + c * 4 + 3];
    }
  }
  for (let i = 0; i < 16; i++) {
    o[oo + i] = t[i];
  }
  return o;
};

mul.t = new Float32Array(16);
const trs = (o, oo, s, r, p, i) => {
  const x = r[i], y = r[i + 1], z = r[i + 2], w = r[i + 3], a = s[i - 3], b = s[i - 2], c = s[i - 1];
  o[oo] = (1 - 2 * (y * y + z * z)) * a;
  o[oo + 1] = 2 * (x * y + w * z) * a;
  o[oo + 2] = 2 * (x * z - w * y) * a;
  o[oo + 3] = 0;
  o[oo + 4] = 2 * (x * y - w * z) * b;
  o[oo + 5] = (1 - 2 * (x * x + z * z)) * b;
  o[oo + 6] = 2 * (y * z + w * x) * b;
  o[oo + 7] = 0;
  o[oo + 8] = 2 * (x * z + w * y) * c;
  o[oo + 9] = 2 * (y * z - w * x) * c;
  o[oo + 10] = (1 - 2 * (x * x + y * y)) * c;
  o[oo + 11] = 0;
  o[oo + 12] = p[i + 4];
  o[oo + 13] = p[i + 5];
  o[oo + 14] = p[i + 6];
  o[oo + 15] = 1;
  return o;
};

const TRS = (s, q, p) => {
  const v = [...s, ...q, ...p];
  return trs(new Float32Array(16), 0, v, v, v, 3);
};

const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
const axisQ = (x, y, z, a) => {
  const s = Math.sin(a / 2);
  return [x * s, y * s, z * s, Math.cos(a / 2)];
};

const eulerQ = (x, y, z) => qmul(qmul(axisQ(0, 1, 0, y * DEG), axisQ(1, 0, 0, x * DEG)),
    axisQ(0, 0, 1, z * DEG)); // 依序是翻滾、俯仰、左右轉
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 0];
};

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const at = (m, x, y, z, o = 0) => [
  m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12], m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13],
      m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]
];
const aim = (p, d, s) => {
  const z = norm([-d[0], -d[1], -d[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([
    x[0] * s[0], x[1] * s[0], x[2] * s[0], 0, y[0] * s[1], y[1] * s[1], y[2] * s[1], 0, z[0] * s[2], z[1] * s[2],
        z[2] * s[2], 0, p[0], p[1], p[2], 1
  ]);
}; // 特效的前方在這裡是 -z（和遊戲左右相反）

const look = (e, c) => {
  const z = norm(sub3(e, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]),
        -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1
  ]);
};

let seed = 1;
const rnd = () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const rr = a => a[0] + (a[1] - a[0]) * rnd();

/* ---------- 載入資料 ----------
   每台機體是一個資料夾：units/編號/unit.js（招式設定）和 units/編號/data.js（模型、貼圖、動作、特效）。
   一律用 <script> 載入，所以不架伺服器、直接點開 index.html 也能用。 */
const FILES = { roster: [], unit: {}, pack: {} };
const ROSTER = list => FILES.roster.push(...list);
const UNIT = (id, def) => FILES.unit[id] = def;
const PACK = (id, text) => FILES.pack[id] = text;

const script = src => new Promise((ok, bad) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = () => {
    s.remove();
    ok();
  };
  s.onerror = () => {
    s.remove();
    bad(new Error('讀不到檔案 ' + src));
  };
  document.head.append(s);
});

async function gunzip(text) {
  const s = atob(text), z = new Uint8Array(s.length);
  for (let i = 0; i < z.length; i++) {
    z[i] = s.charCodeAt(i);
  }
  return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// 檔案開頭是目錄（JSON），後面接著所有的數字
function readPack(buf) {
  const hl = new DataView(buf).getUint32(0, true);
  const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  H.buf = buf;
  H.at = 8 + hl + (4 - hl % 4) % 4;
  return H;
}

const loaded = new Map();

function loadUnit(id) {
  if (!loaded.has(id)) {
    const job = (async () => {
      await Promise.all([script('units/' + id + '/unit.js'), script('units/' + id + '/data.js')]);
      const H = readPack(await gunzip(FILES.pack[id]));
      delete FILES.pack[id];
      return { id, H, U: FILES.unit[id] };
    })();
    job.catch(() => loaded.delete(id));
    loaded.set(id, job);
  }
  return loaded.get(id);
}

/* ---------- 一種形態的機體：骨架、動作、零件顯示 ---------- */
class Rig {
  constructor(H, k) {
    this.H = H;
    const own = H.forms[k] || H.props[k], N = own.nodes; // 機體的形態，或會自己飛的小模型
    this.k = k;
    this.n = N.length;
    this.names = N.map(n => H.names[n[0]]);
    this.ix = new Map(this.names.map((s, i) => [s.toLowerCase(), i]));
    this.byId = new Map(N.map((n, i) => [n[0], i]));
    this.par = N.map(n => n[1]);
    this.mesh = N.map(n => n[2]);
    this.bind = new Float32Array(this.n * 10);
    N.forEach((n, i) => this.bind.set([...n[3], ...n[4], ...n[5]], i * 10));
    this.cur = this.bind.slice();
    this.from = this.bind.slice();
    this.world = new Float32Array((this.n + 1) * 16);
    this.bones = new Float32Array((this.n + 1) * 16);
    this.hidden = new Set();
    this.vis = new Uint8Array(this.n).fill(1);
    this.acts = own.acts;
    this.cache = {};
  }

  clip(name) {
    const id = this.acts[name].a;
    let c = this.cache[id];
    if (c) return c;
    const { H } = this, h = H.clips[id], K = new Uint8Array(H.buf, H.at + h.k);
    const R = new Int16Array(H.buf, H.at + h.r), P = new Float32Array(H.buf, H.at + h.p);
    const S = new Float32Array(H.buf, H.at + h.s);
    let k = 0, r = 0, p = 0, s = 0;
    const T = [];
    for (let i = 0; i < h.t.length; i += 4) {
      const [id2, nr, np, ns] = h.t.slice(i, i + 4);
      const t = {
        i: this.byId.get(id2), nr, np, ns, kr: K.subarray(k, k + nr * 2),
            kp: K.subarray(k + nr * 2, k + (nr + np) * 2), ks: K.subarray(k + (nr + np) * 2, k + (nr + np + ns) * 2),
            r: R.subarray(r, r + nr * 4), p: P.subarray(p, p + np * 3), s: S.subarray(s, s + ns * 3)
      };
      k += (nr + np + ns) * 2;
      r += nr * 4;
      p += np * 3;
      s += ns * 3;
      if (t.i !== undefined) T.push(t);
    }
    return this.cache[id] = { n: h.n, T };
  }

  static key(n, k, f) {
    let a = 0, b = n - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (k[m * 2] <= f) {
        a = m;
      }
      else {
        b = m - 1;
      }
    }
    return a;
  }

  sample(c, f, o) {
    o.set(this.bind);
    for (const t of c.T) {
      const q = t.i * 10;
      let a = Rig.key(t.ns, t.ks, f);
      let w = a < t.ns - 1 && f > t.ks[a * 2 + 1] ? (f - t.ks[a * 2 + 1]) / (t.ks[a * 2 + 2] - t.ks[a * 2 + 1]) : 0;
      for (let c = 0; c < 3; c++) {
        o[q + c] = w ? mix(t.s[a * 3 + c], t.s[a * 3 + 3 + c], w) : t.s[a * 3 + c];
      }
      a = Rig.key(t.nr, t.kr, f);
      w = a < t.nr - 1 && f > t.kr[a * 2 + 1] ? (f - t.kr[a * 2 + 1]) / (t.kr[a * 2 + 2] - t.kr[a * 2 + 1]) : 0;
      Rig.nlerp(o, q + 3, t.r, a * 4, t.r, w ? a * 4 + 4 : a * 4, w, 1 / 32767);
      a = Rig.key(t.np, t.kp, f);
      w = a < t.np - 1 && f > t.kp[a * 2 + 1] ? (f - t.kp[a * 2 + 1]) / (t.kp[a * 2 + 2] - t.kp[a * 2 + 1]) : 0;
      for (let c = 0; c < 3; c++) {
        o[q + 7 + c] = w ? mix(t.p[a * 3 + c], t.p[a * 3 + 3 + c], w) : t.p[a * 3 + c];
      }
    }
  }

  static nlerp(o, q, A, a, B, b, w, k) {
    let d = A[a] * B[b] + A[a + 1] * B[b + 1] + A[a + 2] * B[b + 2] + A[a + 3] * B[b + 3];
    const s = d < 0 ? -w : w, u = 1 - w;
    let x = A[a] * u + B[b] * s, y = A[a + 1] * u + B[b + 1] * s, z = A[a + 2] * u + B[b + 2] * s;
    let v = A[a + 3] * u + B[b + 3] * s;
    const l = 1 / Math.hypot(x, y, z, v);
    o[q] = x * l;
    o[q + 1] = y * l;
    o[q + 2] = z * l;
    o[q + 3] = v * l;
  }

  // 擺出某個動作的第一格，看外形離中心最遠有多遠，手上拿的不算。鏡頭用來決定要退多遠
  reach(name, held) {
    const { H, world: W } = this;
    let far = 0;
    this.hidden = new Set([...held].map(p => this.ix.get(p)));
    this.sample(this.clip(name), 0, this.cur);
    this.solve(Fx.ID);
    this.mesh.forEach((k, i) => {
      const M = H.meshes[k], o = i * 16;
      if (!M || !this.vis[i]) return;
      const P = new Float32Array(H.buf, H.at + M.p, M.nv * 3);
      for (let j = 0; j < P.length; j += 3) {
        far = Math.max(far, Math.hypot(W[o] * P[j] + W[o + 4] * P[j + 1] + W[o + 8] * P[j + 2] + W[o + 12],
            W[o + 2] * P[j] + W[o + 6] * P[j + 1] + W[o + 10] * P[j + 2] + W[o + 14]));
      }
    });
    this.hidden.clear();
    this.cur.set(this.bind);
    return far;
  }

  pose(c, f, w) {
    this.sample(c, f, this.cur);
    if (w < 1) {
      const a = this.from, b = this.cur;
      for (let i = 0; i < this.n; i++) {
        const q = i * 10;
        for (const c of [0, 1, 2, 7, 8, 9]) {
          b[q + c] = mix(a[q + c], b[q + c], w);
        }
        Rig.nlerp(b, q + 3, a, q + 3, b, q + 3, w);
      }
    }
  }

  solve(root) {
    const W = this.world, c = this.cur, L = Rig.L;
    for (let i = 0; i < this.n; i++) {
      trs(L, 0, c, c, c, i * 10 + 3);
      const p = this.par[i];
      mul(W, p < 0 ? root : W, L, p < 0 ? 0 : p * 16, 0, i * 16);
      if (this.twist && this.twist.i === i) {
        const o = i * 16, x = W[o + 12], y = W[o + 13], z = W[o + 14];
        W[o + 12] = W[o + 13] = W[o + 14] = 0;
        mul(W, this.twist.m, W, 0, o, o);
        W[o + 12] = x;
        W[o + 13] = y;
        W[o + 14] = z;
      }
      this.vis[i] = (p < 0 || this.vis[p]) && !this.hidden.has(i) ? 1 : 0;
    }
    this.bones.set(W);
    for (let i = 0; i < this.n; i++) {
      if (!this.vis[i]) this.bones.fill(0, i * 16, i * 16 + 16);
    }
  }
}

Rig.L = new Float32Array(16);

/* ---------- 粒子特效，數值來自遊戲的特效檔 ---------- */
class Fx {
  constructor(H, no, mat, o = {}) {
    const def = H.fx[no];
    this.H = H;
    this.no = no;
    this.def = def;
    this.mat = mat;
    this.o = o;
    this.on = true;
    this.age = 0;
    this.dim = 1;
    this.mode = def.g;
    if (def.g === 1 && !o.follow) {
      const m = mat().slice();
      this.mat = () => m;
    }
    this.em = def.e.map(e => {
      const life = (e.life[0] + e.life[1]) / 2 || .1;
      return { e, ps: [], acc: 1, made: 0, wait: rr(e.delay), rate: e.rate > 0 ? e.rate : e.mx / life };
    });
  }

  stop() {
    this.on = false;
  }

  get dead() {
    return this.em.every(m => !m.ps.length && (!this.on || (!m.e.loop && m.made >= m.e.mx)));
  }

  step(dt) {
    this.age += dt;
    const seen = !this.o.show || this.o.show();
    for (const m of this.em) {
      const e = m.e, a = e.ac;
      for (let i = m.ps.length; i--;) {
        const p = m.ps[i];
        p.age += dt;
        if (p.age >= p.life) {
          m.ps[i] = m.ps[m.ps.length - 1];
          m.ps.pop();
          continue;
        }
        if (p.ac) {
          p.v[0] += p.ac[0] * dt;
          p.v[1] += p.ac[1] * dt;
          p.v[2] += p.ac[2] * dt;
        }
        p.x[0] += p.v[0] * dt;
        p.x[1] += p.v[1] * dt;
        p.x[2] += p.v[2] * dt;
      }
      if (!this.on || this.age < m.wait || !seen) continue;
      m.acc = Math.min(m.acc + m.rate * dt, e.mx);
      while (m.acc >= 1 && m.ps.length < e.mx && (e.loop || m.made < e.mx)) {
        m.acc--;
        m.made++;
        m.ps.push(this.emit(e));
      }
    }
  }

  emit(e) {
    const x = [0, 0, 0], v = [0, 0, 0];
    if (e.sh) {
      const r = rr(e.ra), a = rnd() * TAU;
      if (e.sh === 3) {
        x[0] = Math.cos(a) * r;
        x[2] = Math.sin(a) * r;
      }
      else if (e.sh === 4) {
        x[0] = e.lo ? rr(e.lo[0]) : 0;
        x[1] = Math.cos(a) * r;
        x[2] = Math.sin(a) * r;
      }
      else if (e.sh === 5) {
        x[0] = Math.cos(a) * r;
        x[1] = Math.sin(a) * r;
      }
      else {
        const z = rnd() * 2 - 1, q = Math.sqrt(1 - z * z);
        x[0] = q * Math.cos(a) * r;
        x[1] = z * r;
        x[2] = q * Math.sin(a) * r;
      }
    }
    else if (e.lo) {
      for (let c = 0; c < 3; c++) {
        x[c] = rr(e.lo[c]);
      }
    }
    if (e.of) {
      for (let c = 0; c < 3; c++) {
        x[c] += e.of[c];
      }
    }
    if (e.ve) {
      for (let c = 0; c < 3; c++) {
        v[c] = rr(e.ve[c]);
      }
    }
    if (e.rv) {
      const d = norm(x), s = -rr(e.rv);
      for (let c = 0; c < 3; c++) {
        v[c] += d[c] * s;
      }
    }
    const p = {
      x, v, ac: e.ac, age: 0, life: Math.max(.01, rr(e.life)), s: [rr(e.sz[0]), rr(e.sz[1]), rr(e.sz[2])],
          c: [rr(e.c[0]), rr(e.c[1]), rr(e.c[2])]
    };
    if (e.ss) {
      p.r = e.ss.map(rr);
      p.w = e.sp.map(a => rr(a) * (rnd() < .5 ? -1 : 1));
    }
    if (this.mode === 2) {
      const M = this.mat();
      const k = (Math.hypot(M[0], M[1], M[2]) + Math.hypot(M[4], M[5], M[6]) + Math.hypot(M[8], M[9], M[10])) / 3;
      const D = u => [M[0] * u[0] + M[4] * u[1] + M[8] * u[2], M[1] * u[0] + M[5] * u[1] + M[9] * u[2],
          M[2] * u[0] + M[6] * u[1] + M[10] * u[2]];
      p.x = at(M, ...x);
      p.v = D(v);
      if (p.ac) p.ac = D(p.ac);
      p.s = p.s.map(z => z * k);
    }
    return p;
  }
}

Fx.ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/* ---------- 特效的三角形，依圖片和疊色方式分批 ---------- */
class Batch {
  constructor() {
    this.v = new Float32Array(8 * 2048);
    this.i = new Uint32Array(6 * 1024);
    this.nv = 0;
    this.ni = 0;
  }

  room(v, i) {
    if ((this.nv + v) * 8 > this.v.length) {
      const a = new Float32Array(Math.max(this.v.length * 2, (this.nv + v) * 8));
      a.set(this.v);
      this.v = a;
    }
    if (this.ni + i > this.i.length) {
      const a = new Uint32Array(Math.max(this.i.length * 2, this.ni + i));
      a.set(this.i);
      this.i = a;
    }
  }

  vert(p, u, v, r, g, b) {
    const o = this.nv++ * 8, a = this.v;
    a[o] = p[0];
    a[o + 1] = p[1];
    a[o + 2] = p[2];
    a[o + 3] = u;
    a[o + 4] = v;
    a[o + 5] = r;
    a[o + 6] = g;
    a[o + 7] = b;
  }

  quad(a, b, c, d, u0, v0, u1, v1, r, g, l) {
    this.room(4, 6);
    const n = this.nv, i = this.i;
    this.vert(a, u0, v1, r, g, l);
    this.vert(b, u1, v1, r, g, l);
    this.vert(c, u1, v0, r, g, l);
    this.vert(d, u0, v0, r, g, l);
    i[this.ni++] = n;
    i[this.ni++] = n + 1;
    i[this.ni++] = n + 2;
    i[this.ni++] = n;
    i[this.ni++] = n + 2;
    i[this.ni++] = n + 3;
  }
}

// 面向鏡頭的圖片碰到地板會切出一條硬邊，所以讓它在靠近地板時淡出。淡出的高度藏在貼圖座標裡
// （每單位高度加 64，著色器會再扣掉）。
const floorFade = r => 64 * clamp(Math.round(r * .3), 1, 8);

class Paint {
  constructor() {
    this.b = new Map();
  }

  begin(eye, right, up, back, span) {
    this.span = span;
    for (const b of this.b.values()) {
      b.nv = b.ni = 0;
    }
    Object.assign(this, { eye, right, up, back });
  }

  get(tx, ds) {
    const k = tx + '|' + ds;
    let b = this.b.get(k);
    if (!b) {
      b = new Batch();
      b.tx = tx;
      b.ds = ds;
      this.b.set(k, b);
    }
    return b;
  }

  shape(H, id) {
    const all = H.shapes ||= {};
    if (all[id]) return all[id];
    const m = H.meshes[H.fxm[id].m];
    return all[id] = {
      nv: m.nv, ni: m.nf * 3, p: new Float32Array(H.buf, H.at + m.p, m.nv * 3),
          n: new Int8Array(H.buf, H.at + m.n, m.nv * 4), u: new Int16Array(H.buf, H.at + m.u, m.nv * 2),
          i: new Uint16Array(H.buf, H.at + m.i, m.nf * 3)
    };
  }

  near(p) {
    return smooth((Math.hypot(p[0] - this.eye[0], p[1] - this.eye[1], p[2] - this.eye[2]) / this.span - .1) / .28);
  }

  fx(f) {
    if (f.o.show && !f.o.show() && f.mode !== 2) return;
    const M = f.mode === 2 ? Fx.ID : f.mat();
    const a = M[0], b = M[4], c = M[8], d = M[1], e = M[5], g = M[9], h = M[2], i = M[6], j = M[10];
    const D = a * (e * j - g * i) - b * (d * j - g * h) + c * (d * i - e * h);
    const big = Math.hypot(a, d, h) * Math.hypot(b, e, i) * Math.hypot(c, g, j);
    let I;
    if (Math.abs(D) > 1e-6 * big) {
      I = [
        (e * j - g * i) / D, (c * i - b * j) / D, (b * g - c * e) / D, (g * h - d * j) / D, (a * j - c * h) / D,
            (c * d - a * g) / D, (d * i - e * h) / D, (b * h - a * i) / D, (a * e - b * d) / D
      ];
    }
    else {
      I = [a, d, h, b, e, i, c, g, j];
    }
    const L = v => norm([I[0] * v[0] + I[1] * v[1] + I[2] * v[2], I[3] * v[0] + I[4] * v[1] + I[5] * v[2],
        I[6] * v[0] + I[7] * v[1] + I[8] * v[2]]);
    const R = L(this.right), U = L(this.up);
    const ew = [this.eye[0] - M[12], this.eye[1] - M[13], this.eye[2] - M[14]];
    const eL = [
      I[0] * ew[0] + I[1] * ew[1] + I[2] * ew[2], I[3] * ew[0] + I[4] * ew[1] + I[5] * ew[2],
          I[6] * ew[0] + I[7] * ew[1] + I[8] * ew[2]
    ];
    for (const m of f.em) {
      const E = m.e;
      if (!m.ps.length) continue;
      const S = E.m && this.shape(f.H, E.m), tx = E.tx || (E.m && f.H.fxm[E.m].tx);
      if (!tx) continue;
      const B = this.get(tx, E.ds);
      for (const p of m.ps) {
        const t = p.age, l = t / p.life;
        let w = f.dim;
        if (E.fi > 0 && t < E.fi) w *= t / E.fi;
        if (E.fo !== undefined && t > E.fo && p.life > E.fo) w *= Math.max(0, 1 - (t - E.fo) / (p.life - E.fo));
        if (w <= .004) continue;
        let kx = 1, ky = 1, kz = 1;
        if (E.k) {
          let q = 0;
          while (q < E.k.length && E.k[q][3] <= l) {
            q++;
          }
          const hi = E.k[Math.min(q, E.k.length - 1)], lo = q ? E.k[q - 1] : [1, 1, 1, 0];
          const z = q < E.k.length && hi[3] > lo[3] ? (l - lo[3]) / (hi[3] - lo[3]) : 1;
          kx = mix(lo[0], hi[0], z);
          ky = mix(lo[1], hi[1], z);
          kz = mix(lo[2], hi[2], z);
        }
        const sx = p.s[0] * kx, sy = p.s[1] * ky, sz = p.s[2] * kz, W = at(M, ...p.x);
        w *= f.o.far ? 1 : this.near(W);
        const cr = p.c[0] * w, cg = p.c[1] * w, cb = p.c[2] * w;
        if (S) {
          let q = [0, 0, 0, 1];
          if (p.r) {
            q = qmul(qmul(axisQ(0, 1, 0, (p.r[0] + p.w[0] * t) * TAU), axisQ(1, 0, 0, (p.r[1] + p.w[1] * t) * TAU)),
                axisQ(0, 0, 1, (p.r[2] + p.w[2] * t) * TAU));
          }
          const N = mul(new Float32Array(16), M, TRS([sx, sy, sz], q, p.x));
          B.room(S.nv, S.ni);
          const n = B.nv;
          for (let k = 0; k < S.nv; k++) {
            const P = at(N, S.p[k * 3], S.p[k * 3 + 1], S.p[k * 3 + 2]);
            B.vert(P, S.u[k * 2] / 8192, S.u[k * 2 + 1] / 8192, cr, cg, cb);
          }
          for (let k = 0; k < S.ni; k++) {
            B.i[B.ni++] = n + S.i[k];
          }
          continue;
        }
        let u0 = 0, v0 = 0, u1 = 1, v1 = 1;
        if (E.sub) {
          const [su, sv] = E.sub, k = Math.min(su * sv - 1, Math.floor(l * su * sv));
          const col = Math.floor(k / sv), row = k % sv;
          u0 = col / su;
          u1 = (col + 1) / su;
          v0 = row / sv;
          v1 = (row + 1) / sv;
        }
        let X, Y;
        if (E.da === 0) {
          X = R;
          Y = U;
          const s = sx;
          X = [X[0] * s, X[1] * s, X[2] * s];
          Y = [Y[0] * s, Y[1] * s, Y[2] * s];
          if (p.r) {
            const g = (p.r[0] + p.w[0] * t) * TAU, co = Math.cos(g), si = Math.sin(g), x = X, y = Y;
            X = [x[0] * co + y[0] * si, x[1] * co + y[1] * si, x[2] * co + y[2] * si];
            Y = [y[0] * co - x[0] * si, y[1] * co - x[1] * si, y[2] * co - x[2] * si];
          }
        }
        else if (E.da === 3 || E.da === 4) {
          let n = E.da === 4 ? E.pn || [0, 0, 1] : Math.hypot(...p.v) > 1e-6 ? norm(p.v) : E.ac ? norm(E.ac) : [0, 0,
              1];
          n = norm(n);
          const h = Math.abs(n[1]) > .99 ? [0, 0, 1] : [0, 1, 0];
          let x = norm(cross(h, n)), y = cross(n, x);
          if (p.r) {
            const g = (p.r[0] + p.w[0] * t) * TAU, co = Math.cos(g), si = Math.sin(g), a = x, b = y;
            x = [a[0] * co + b[0] * si, a[1] * co + b[1] * si, a[2] * co + b[2] * si];
            y = [b[0] * co - a[0] * si, b[1] * co - a[1] * si, b[2] * co - a[2] * si];
          }
          X = x.map(v => v * sx);
          Y = y.map(v => v * sy);
        }
        else {
          const d2 = norm(p.v);
          if (!d2[0] && !d2[1] && !d2[2]) continue;
          const n = norm(cross(d2, norm(sub3(f.mode === 2 ? this.eye : eL, p.x))));
          if (E.da === 2 || E.da === 6) {
            X = d2.map(v => v * sx);
            Y = n.map(v => v * sy);
          }
          else {
            X = n.map(v => v * sx);
            Y = d2.map(v => v * sy);
          }
        }
        const x = p.x, corner = (a, b) => at(M, x[0] + X[0] * a + Y[0] * b, x[1] + X[1] * a + Y[1] * b,
            x[2] + X[2] * a + Y[2] * b);
        const c0 = corner(-1, -1), c1 = corner(1, -1), c2 = corner(1, 1), c3 = corner(-1, 1);
        if (E.da === 0) {
          const k = floorFade(Math.hypot(c2[0] - c0[0], c2[1] - c0[1], c2[2] - c0[2]) / 2.83);
          u0 += k;
          u1 += k;
        }
        B.quad(c0, c1, c2, c3, u0, v0, u1, v1, cr, cg, cb);
      }
    }
  }

  ribbon(tx, ds, a, b, w, u0, u1, c, v0 = 0, v1 = 1, ca = c) {
    const n = norm(cross(sub3(b, a), sub3(this.eye, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2])));
    const k = w / 2, B = this.get(tx, ds);
    B.quad([a[0] - n[0] * k, a[1] - n[1] * k, a[2] - n[2] * k], [a[0] + n[0] * k, a[1] + n[1] * k, a[2] + n[2] * k],
        [b[0] + n[0] * k, b[1] + n[1] * k, b[2] + n[2] * k], [b[0] - n[0] * k, b[1] - n[1] * k, b[2] - n[2] * k], u0,
        v0, u1, v1, ...c);
    const V = B.v, o = (B.nv - 4) * 8;
    for (const k of [0, 8]) {
      for (let i = 0; i < 3; i++) {
        V[o + k + 5 + i] = ca[i];
      }
    }
  }

  // 拖尾：一條面向鏡頭的帶子，圖片的左邊是頭、右邊是尾
  tail(pts, tx, w, life, now) {
    const n = pts.length, B = this.get(tx, 3), o = B.nv;
    if (n < 2) return;
    B.room(n * 2, n * 6 - 6);
    pts.forEach((q, i) => {
      const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(n - 1, i + 1)].p, u = clamp((now - q.t) / life, 0, 1);
      const s = norm(cross(sub3(b, a), sub3(this.eye, q.p))).map(v => v * w / 2), c = 1 - u * u;
      B.vert(q.p.map((v, j) => v - s[j]), u, 0, c, c, c);
      B.vert(q.p.map((v, j) => v + s[j]), u, 1, c, c, c);
      if (i) {
        for (const j of [-2, -1, 0, -1, 1, 0]) {
          B.i[B.ni++] = o + i * 2 + j;
        }
      }
    });
  }

  glow(p, s, c, tx = '0022') {
    const R = this.right, U = this.up, B = this.get(tx, 3);
    const q = (x, y) => [p[0] + (R[0] * x + U[0] * y) * s, p[1] + (R[1] * x + U[1] * y) * s,
        p[2] + (R[2] * x + U[2] * y) * s];
    const k = floorFade(s);
    B.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), k, 0, k + 1, 1, ...c);
  }

  // 動作每秒只有 30 個姿勢，揮得快時刀光會有稜角。先用最小平方法把點撫平（弧線不會往內縮），
  // 刀尖移動較遠的地方再沿曲線補點。
  soften(list) {
    const L = list.map((p, i, L) => {
      let m = 0;
      while (m < 6 && i - m > 0 && i + m + 1 < L.length && !L[i - m].cut && !L[i + m + 1].cut) {
        m++;
      }
      if (m < 2) return p;
      const a = [0, 0, 0], b = [0, 0, 0], d = (2 * m + 1) * (4 * m * m + 4 * m - 3);
      for (let j = -m; j <= m; j++) {
        const w = 3 * (3 * m * m + 3 * m - 1 - 5 * j * j) / d, q = L[i + j];
        for (let k = 0; k < 3; k++) {
          a[k] += q.a[k] * w;
          b[k] += q.b[k] * w;
        }
      }
      return { ...p, a, b };
    });
    const out = [];
    L.forEach((p, i) => {
      const q = L[i - 1];
      if (q && !p.cut) {
        const n = Math.min(5, Math.ceil(Math.hypot(p.b[0] - q.b[0], p.b[1] - q.b[1], p.b[2] - q.b[2]) / 1.2));
        const before = i > 1 && !q.cut ? L[i - 2] : q, after = L[i + 1] && !L[i + 1].cut ? L[i + 1] : p;
        for (let k = 1; k < n; k++) {
          const u = k / n, curve = s => p[s].map((v, c) => {
            const v0 = before[s][c], v1 = q[s][c], v3 = after[s][c];
            return v1 + .5 * u * (v - v0 + u * (2 * v0 - 5 * v1 + 4 * v - v3 + u * (3 * (v1 - v) + v3 - v0)));
          });
          out.push({ a: curve('a'), b: curve('b'), t: mix(q.t, p.t, u), g: mix(q.g, p.g, u) });
        }
      }
      out.push(p);
    });
    return out;
  }

  trail(T, tx, now, gain) {
    if (T.pts.length < 2) return;
    const L = this.soften(T.pts);
    const B = this.get(tx, 3), span = T.life;
    B.room(L.length * 2, L.length * 6);
    const n = B.nv;
    L.forEach((p, i) => {
      const u = clamp((now - p.t) / span, 0, 1), w = Math.pow(T.fade, (now - p.t) * 30) * gain * p.g;
      B.vert(p.a, u, 1, w, w, w);
      B.vert(p.b, u, 0, w, w, w);
      if (i && !p.cut) {
        const k = n + i * 2;
        for (const q of [k - 2, k - 1, k, k - 1, k + 1, k]) {
          B.i[B.ni++] = q;
        }
      }
    });
  }
}
