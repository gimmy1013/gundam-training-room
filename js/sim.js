/* ---------- 動作引擎 ----------
   這個檔案不認得任何一台機體。模型、動作和武器數值在 units/編號/data.js，招式的做法在 units/編號/unit.js。
   招式的一段動作寫成 P('動作名稱', { ... })，可以用的欄位：
     r 播放倍率、n 重複次數、to 播到第幾格就停、hold 播完多停幾秒、fade 和上一段銜接的秒數、
     v [橫向, 向前] 的移動速度、y [起點, 終點, 曲線] 的高度、trail: 1 留下刀光、
     show 額外顯示的零件（前面加 - 是收起來）
   必殺另外用到：
     from 從第幾格開始、grip 拿第幾組武器、launch: 1 這一下是放出小模型，打中才接後面的動作
     fire 這一段的槍口和光束、shot 動作裡沒標、腳本在第幾格多開的一砲、
     hit 換掉打中的特效（'' 是不要）、back 背景特效、cam 鏡頭、
     swarm 這一段收起來的浮游砲飛去圍攻標靶（只有畫面，傷害算在 fire 裡）、
     dim 這一段的特效調暗多少（鏡頭就在砲口前面時用） */
const GU = 6; // 畫面上的 1 單位 = 遊戲裡的 6 單位
const RUN = 38 / 14, BOOST = 92 / 86; // 資料表的移動、噴射等級換成每秒前進多少（估計值）
const NEAR = 13, FAR = 60; // 招式分解時標靶站多遠：格鬥、射擊
const P = (c, o) => ({ c, ...o });
const EASE = { in: t => t * t, out: t => 1 - (1 - t) * (1 - t) };
const DIR = { forward: [0, 1], backward: [0, -1], left: [1, 0], right: [-1, 0] };
const IDLE = { id: 'idle', variant: '', seq: [P('wait_01', { fade: .18 })], loop: true };

// 射擊武器在四種狀態下的動作。有些武器只有站著的動作，沒有的就不列
const shots = (m, acts, run, fast) => {
  const id = m.act, r = m.rate, n = m.kind === 'gun' ? 3 : 1; // 機關槍連打三輪
  const own = { stay: '_stay', run: '_run_forward', jump: '_jump', dash: '_dash_forward' };
  const all = {
    stay: ['站立', [P(id + '_stay', { r, n })]],
    run: [
      '奔跑',
      [
        P('run_forward', { r: 1.26, to: 16, v: [0, run] }), P(id + '_run_forward', { r, n, v: [0, run] }),
            P('run_forward', { r: 1.26, to: 14, v: [0, run * .5] })
      ]
    ],
    jump: [
      '跳躍',
      [
        P('jump_01', { r: 2.4, y: [0, 3, 'in'] }), P(id + '_jump', { r, n, y: [3, 15, 'out'] }),
            P('jump_02', { n: 2, r: 1.1, y: [15, 0, 'in'] }), P('jump_03', { r: 2 })
      ]
    ],
    dash: [
      '衝刺',
      [
        P('boost_forward_01', { r: 3.12, v: [0, fast] }), P(id + '_dash_forward', { r, n, v: [0, fast] }),
            P('boost_forward_02', { v: [0, fast] }), P('boost_forward_03', { r: 2, v: [0, 0] })
      ]
    ]
  };
  for (const k in own) {
    if (!acts[id + own[k]]) delete all[k];
  }
  return all;
};

// 格鬥武器：站著連續攻擊，有衝刺動作的再加一招衝刺斬
const blades = (m, acts, fast) => {
  const id = m.act, cut = id + m.step, r = m.rate, trail = m.trail || 0, seq = [];
  for (let i = 1; acts[cut + i]; i++) {
    seq.push(P(cut + i, { r, fade: i > 1 ? .06 : .1, trail }));
  }
  if (!seq.length) seq.push(P(id + '_stay', { r, trail })); // 只有一下，不能連段
  const v = { stay: [m.combo, seq] };
  if (acts[id + '_dash01']) {
    v.dash = [
      '衝刺斬',
      [
        P(id + '_dash01', { r, v: [0, fast], trail }), P(id + '_dash02', { r, n: 3, v: [0, fast], trail }),
            P(id + '_dash03', { r, v: [0, 22], trail })
      ]
    ];
  }
  return v;
};

// 一個形態的武裝：資料表的數值加上 unit.js 的設定。最多四組，有些形態第三組是空的（unit.js 寫 null）
function arsenal(H, U, k) {
  const I = H.info[k], acts = H.forms[k].acts, run = I.move * RUN, fast = I.dash * BOOST;
  return U.forms[k].weapons.map((w, i) => {
    if (!w) return null;
    const m = { ...I.weapons[i], hold: I.hold[i], from: I.from[i], ...w, slot: i, form: k, gid: k + (i + 1) };
    if (m.bits) m.bits = { ...I.weapons[i].bits, ...m.bits };
    if (['shell', 'volley'].includes(w.kind)) m.shell ??= '2096'; // 資料表沒寫是哪一種砲彈的，用遊戲裡共用的那一種
    m.step ??= '_stay0'; // 連段每一刀的動作名稱，後面接第幾刀
    m.v = w.v || { ...(w.kind === 'melee' ? blades(m, acts, fast) : shots(m, acts, run, fast)), ...w.more };
    return m;
  }).filter(Boolean);
}

// 每台機體都有的基本動作，缺的就不列
function basicMoves(I, acts) {
  const run = I.move * RUN, fast = I.dash * BOOST;
  const walk = d => {
    const v = DIR[d].map(x => x * run);
    return ['run_' + d, [P('run_' + d, { r: 1.26, v }), P('run_' + d, { r: 1.26, to: 26, v })]];
  };
  const glide = d => {
    const v = DIR[d].map(x => x * fast), id = 'boost_' + d;
    return [id, [P(id + '_01', { r: 3.12, v }), P(id + '_02', { n: 4, v }), P(id + '_03', { r: 2, v: [0, 0] })]];
  };
  const one = (id, c = id, o = {}) => [id, [P(c, o)]];
  const all = [
    ['移動', [['前進', walk('forward')], ['後退', walk('backward')], ['左移', walk('left')], ['右移', walk('right')]]],
    ['噴射', [['向前', glide('forward')], ['向後', glide('backward')], ['向左', glide('left')], ['向右', glide('right')]]],
    [
      '動作',
      [
        [
          '跳躍',
          [
            'jump',
            [
              P('jump_01', { r: 2.4, y: [0, 3, 'in'] }), P('jump_02', { n: 2, y: [3, 17, 'out'] }),
                  P('jump_02', { n: 2, y: [17, 0, 'in'] }), P('jump_03', { r: 2 })
            ]
          ]
        ],
        ['防禦', ['guard', [P('guard_01', {}), P('guard_02', { n: 4 }), P('guard_03', { r: 2 })]]],
            ['換武器', one('swap', 'swap01')], ['投擲道具', one('item', 'item_throw')]
      ]
    ],
    [
      '受擊',
      [
        ['中彈', one('hurt1', 'hurt_special')], ['被砍', one('hurt2', 'hurt_melee')], ['倒地', one('down', 'knockdown')],
            ['擊飛', one('fly', 'knockdown_splash')]
      ]
    ],
    [
      '表演',
      [
        ['登場', one('choice', 'choice_01')], ['勝利', one('win', 'win', { hold: 1.2 })],
            ['落敗', one('lose', 'lose', { hold: 1.2 })]
      ]
    ]
  ];
  return all.map(([g, list]) => [g, list.filter(x => x[1][1].every(it => acts[it.c]))]).filter(x => x[1].length);
}

/* ---------- 把招式排成時間表：哪個動作、第幾格、機體在哪裡 ---------- */
class Plan {
  constructor(rig, def) {
    this.def = def;
    this.items = [];
    this.ev = [];
    let t = 0;
    for (const it of def.seq) {
      const A = rig.acts[it.c], C = rig.clip(it.c), a = it.from || 0, N = it.n || 1;
      const b = Math.min(it.to ?? C.n, C.n); // 有的機體跑一圈的格數比較少
      // T 播到每一格要幾秒、K 每一格的倍率、st 每一格往前踏多少（遊戲單位）
      const T = new Float32Array(C.n + 2), K = new Float32Array(C.n + 1), st = [];
      let k = 1, flat = true;
      for (let f = 0; f <= C.n; f++) {
        for (const e of A.e) {
          if (e[0] !== f) continue;
          if (e[1] === 'r') {
            k = e[2];
            if (f) flat = false;
          }
          if (e[1] === 'm') st[f] = e[2];
        }
        K[f] = k * (it.r || 1);
        T[f + 1] = T[f] + 1 / (30 * K[f]);
      }
      const dur = T[b] - T[a];
      for (let n = 0; n < N; n++) {
        const I = { ...it, C, a, b, T, K, flat, st, i: n, N, t0: t, t1: t + dur + (n === N - 1 && it.hold || 0),
            first: A.e.filter(e => e[0] <= a && e[1] === 'f') };
        this.items.push(I);
        this.ev.push({ t, I, k: 'start' });
        if (it.shot !== undefined) this.ev.push({ t: t + T[it.shot] - T[a], I, k: 'h', e: [it.shot, 'h', 1] });
        for (const e of A.e) {
          if (e[0] >= a && e[0] <= b && e[1] !== 'm' && e[1] !== 'r' && !(e[0] <= a && e[1] === 'f')) {
            this.ev.push({ t: t + T[e[0]] - T[a], I, k: e[1], e });
          }
        }
        t = I.t1;
      }
    }
    this.dur = t;
    this.ev.map((e, i) => e.n = i);
    this.ev.sort((x, y) => x.t - y.t || x.n - y.n);
    const cuts = this.cuts = this.ev.filter(e => e.k === 'h' && e.e[2] === 1);
    this.shots = cuts.map(e => e.t); // 打出去的時間
    this.end = cuts[cuts.length - 1];
    this.marks = cuts.length ? this.shots : this.ev.filter(e => e.k === 'h' && e.e[2] === 6).map(e => e.t); // 畫在時間軸上
  }

  // 一段動作開始 u 秒後播到第幾格
  static frame(I, u) {
    if (I.flat) return clamp(I.a + u * 30 * I.K[0], I.a, I.b);
    const x = u + I.T[I.a];
    let f = I.a;
    while (f < I.b && I.T[f + 1] <= x) {
      f++;
    }
    return f >= I.b ? I.b : f + clamp((x - I.T[f]) * 30 * I.K[f], 0, 1);
  }

  // 這一格往前踏的速度（每秒）
  static push(I, f) {
    return f < I.b ? (I.st[Math.floor(f)] || 0) * I.K[Math.floor(f)] * 30 / GU : 0;
  }

  find(t) {
    const I = this.items;
    let i = I.length - 1;
    while (i && I[i].t0 > t + 1e-6) {
      i--;
    }
    return I[i];
  }

  // 招式分解時走的路線
  get path() {
    if (this.road) return this.road;
    const t = this.dur, h = this.h = 1 / 120, N = Math.ceil(t / h) + 1, p = this.road = new Float32Array((N + 1) * 3);
    let x = 0, z = 0, vx = 0, vz = 0;
    for (let s = 0; s <= N; s++) {
      const u = Math.min(t, s * h), I = this.find(u), v = I.v || [0, 0];
      p[s * 3] = x;
      p[s * 3 + 1] = I.y ? mix(I.y[0], I.y[1], EASE[I.y[2]](clamp((I.i + (u - I.t0) / (I.t1 - I.t0)) / I.N, 0, 1))) : 0;
      p[s * 3 + 2] = z;
      const g = 1 - Math.exp(-h * (this.def.loop ? 1e3 : 11));
      vx += (v[0] - vx) * g;
      vz += (v[1] - vz) * g;
      x += vx * h;
      z += (vz + Plan.push(I, Plan.frame(I, u - I.t0))) * h;
    }
    return p;
  }

  at(t) {
    const p = this.path, s = clamp(t / this.h, 0, p.length / 3 - 1.001), i = Math.floor(s), w = s - i;
    return [0, 1, 2].map(c => mix(p[i * 3 + c], p[i * 3 + 3 + c], w));
  }
}

/* ---------- 場地：不屬於任何一台機體的特效、光束、閃光、聲音 ---------- */
const DIM = { '0915': .26, '0344': .5, '0334': .5, '0081': .45, '0270': .55, '0290': .55, '0202': .5, '0152': .6,
    '0450': .6, '0424': .45, '0163': .3, '0132': .5, '0446': .06, '0433': .4, '1328': .7 }; // 太亮的特效調暗
const dimOf = (H, no) => H.dim?.[no] ?? DIM[no] ?? 1; // 機體的 unit.js 也可以自己寫 dim
const local = e => TRS([e[5], e[6], e[7]], eulerQ(e[11], e[12], e[13]), [e[8], e[9], e[10]]);
// 特效用的模型往前伸多長
const depth = (H, id) => {
  const x = H.fxm[id], M = H.meshes[x.m];
  return x.far ||= new Float32Array(H.buf, H.at + M.p, M.nv * 3).reduce((s, v, i) => i % 3 === 2 ? Math.max(s, -v) : s, 0);
};

const SHOT = 900; // 子彈每秒飛多遠

class Stage {
  constructor() {
    this.fx = [];
    this.beams = [];
    this.flash = [];
    this.shots = []; // 機關槍的子彈，只畫一小段亮線
    this.small = []; // 自己會飛的小模型：龍騎兵、實彈（fly.js）
    this.time = 0;
    this.eye = [0, 20, 90];
    this.ear = null;
    this.mute = false;
  }

  clear() {
    this.fx = [];
    this.beams = [];
    this.flash = [];
    this.shots = [];
    for (const x of this.small) {
      x.free();
    }
    this.small = [];
  }

  add(H, no, M, o) {
    if (!H.fx[no]) return null;
    const f = new Fx(H, no, typeof M === 'function' ? M : () => M, o || {});
    f.dim = dimOf(H, no);
    this.fx.push(f);
    return f;
  }

  shine(p, c, k) {
    this.flash.push({ p: [...p], c, k, t: this.time });
  }

  bullet(a, b, c) {
    this.shots.push({ a, b, c, t: this.time, L: Math.hypot(...sub3(b, a)) });
  }

  play(no, p, gain = 1) {
    if (!this.mute && no) this.ear?.play(no, p, gain);
  }

  // 光束：武器表指定的特效裡有圖片、顏色、粗細和時間，這裡把它從槍口拉長到打中的地方
  beam(H, no, a, b, wide, from, dim = 1) {
    const all = H.fx[no]?.e || [], tubes = all.filter(e => e.m), e = all.find(e => e.tx);
    if (tubes.length) return this.tube(H, no, a, b, wide, tubes, dim);
    if (!e) return [1, 1, 1];
    const c = e.c.map(v => (v[0] + v[1]) / 2 * Math.min(e.mx, 2)), k = e.k || [[1, 1, 1, 0]];
    const life = (e.life[0] + e.life[1]) / 2;
    this.beams.push({ a, b, t: this.time, from, tx: e.tx, w: (e.sz[0][0] + e.sz[0][1]) / 2 / GU * wide, k, life,
        c: c.map(v => v * dim), n: e.sub?.[0] || 1, fo: e.fo ?? life / 2 });
    const top = Math.max(...c);
    return c.map(v => v / top); // 照亮周圍用的顏色
  }

  // 有些光束是一根圓柱模型，整組特效照原樣放，只把長度拉到打中的地方
  tube(H, no, a, b, wide, tubes, dim) {
    const d = sub3(b, a), s = wide / GU, top = a => Math.max(...a);
    const far = top(tubes.map(e => e.sz[2][1] * top(e.k.map(k => k[2])) * depth(H, e.m)));
    this.add(H, no, aim(a, d, [s, s, Math.hypot(...d) / far]), { far: 1 }).dim *= dim;
    const c = [0, 1, 2].map(i => tubes.reduce((s, e) => s + e.c[i][1], 0));
    return c.map(v => v / top(c));
  }

  step(dt) {
    this.time += dt;
    for (const x of this.small) {
      if (!x.dead) x.step(dt);
      if (x.dead) x.free();
    }
    this.small = this.small.filter(x => !x.dead);
    for (let i = this.fx.length; i--;) {
      const f = this.fx[i];
      f.step(dt * (f.fast || 1));
      if (f.end && f.age > f.end) f.stop();
      if (f.dead) this.fx.splice(i, 1);
    }
    this.beams = this.beams.filter(b => this.time - b.t < b.life);
    for (const b of this.beams) {
      if (this.time - b.t < .17 && b.from) b.a = b.from();
    }
    this.flash = this.flash.filter(b => this.time - b.t < .35);
    this.shots = this.shots.filter(b => (this.time - b.t) * SHOT - 14 < b.L);
  }

  paint(P) {
    const now = this.time;
    for (const f of this.fx) {
      P.fx(f);
    }
    for (const x of this.small) {
      x.paint(P);
    }
    for (const b of this.shots) {
      const d = (now - b.t) * SHOT, on = u => b.a.map((v, i) => mix(v, b.b[i], clamp(u / b.L, 0, 1)));
      P.ribbon('0022', 3, on(d - 14), on(d), .55, 0, 1, b.c, .5, .5, b.c.map(v => v * .1)); // 尾巴暗、頭亮
    }
    for (const b of this.beams) {
      const a = now - b.t, u = a / b.life, q = Math.min(b.n - 1, Math.floor(u * b.n)), { n, k } = b;
      const fade = a < b.fo ? 1 : (b.life - a) / (b.life - b.fo), g = Math.min(1, a / .045 + .25); // 一瞬間伸到底
      const i = Math.max(0, k.findIndex((x, i) => !k[i + 1] || k[i + 1][3] > u)), x = k[i], y = k[i + 1] || x;
      const W = b.w * mix(x[0], y[0], y === x ? 0 : clamp((u - x[3]) / (y[3] - x[3]), 0, 1)); // 越來越細
      const c = b.c.map(v => v * fade);
      const e = b.a.map((v, j) => mix(v, b.b[j], g)), L = Math.hypot(...sub3(e, b.a)) || 1;
      const s = b.a.map((v, j) => mix(v, e[j], Math.min(.5, W * .75 / L))); // 圖片最下面一小段是槍口的圓頭
      for (const [w, d] of [[W, c], [W * .45, c.map(v => (v + fade * .55) * .6)]]) {
        P.ribbon(b.tx, 3, b.a, s, w, q / n, (q + 1) / n, d, .978, 1, d.map(v => v * .3));
        P.ribbon(b.tx, 3, s, e, w, q / n, (q + 1) / n, d, 0, .978);
      }
    }
  }

  // 最亮的四盞燈交給畫面
  lights(bodies, pl, pc) {
    const L = [], now = this.time;
    for (const b of bodies) {
      b.lamps(L);
    }
    for (const f of this.fx) {
      if (f.ray && f.on && f.age < 7) {
        const a = f.ray();
        L.push([a, f.light, 2.4, 9]);
      }
    }
    for (const f of this.flash) {
      L.push([f.p, f.c, f.k * 2 * (1 - (now - f.t) / .35), 9]);
    }
    L.sort((a, b) => b[2] - a[2]);
    pl.fill(0);
    pc.fill(0);
    for (let i = 0; i < 4; i++) {
      pl[i * 4 + 3] = 1;
      const l = L[i];
      if (!l) continue;
      pl.set(l[0], i * 4);
      pl[i * 4 + 3] = l[3];
      for (let c = 0; c < 3; c++) {
        pc[i * 3 + c] = l[1][c] * l[2];
      }
    }
  }
}

/* ---------- 一台機體：骨架、動作、身上的特效、刀光 ---------- */
class Body {
  constructor(H, U, stage) {
    this.H = H;
    this.U = U;
    H.dim = U.dim;
    this.S = stage;
    this.rigs = {};
    this.arms = {};
    this.held = {}; // 每個形態換武器時會出現或收起來的零件
    this.away = new Map(); // 放出去的龍騎兵：第幾具、還在飛的話是哪一個小模型
    this.backs = [];
    for (const k in H.forms) {
      this.rigs[k] = new Rig(H, k);
      this.arms[k] = U.forms[k].weapons ? arsenal(H, U, k) : [];
      for (const W of this.arms[k]) { // 必殺的威力是整套的，平均分給每一下
        if (W.type === '必殺') W.cuts = new Plan(this.rigs[k], { seq: W.v.stay[1] }).cuts.filter(e => !e.I.launch).length;
      }
      this.held[k] = new Set(H.info[k].hold.flat().map(p => p.toLowerCase()));
      this.rigs[k].wide = this.rigs[k].reach(IDLE.seq[0].c, this.held[k]);
    }
    this.fx = [];
    this.trails = [];
    this.plans = new Map();
    this.root = new Float32Array(Fx.ID);
    this.pos = [0, 0, 0];
    this.yaw = 0;
    this.t = 0;
    this.w = 1;
    this.wd = 1e-3;
    this.boom = null; // 飛在外面的武器
    this.out = new Map(); // 丟出去還沒飛回來的零件：哪一個節點、哪一支迴旋鏢
    this.gate = 0; // 時間先停在這裡，等放出去的東西打中
    this.guard = false;
    this.onHit = null; // 動作播到「打出去」那一格時呼叫
    this.onLeave = null; // 必殺途中龍騎兵離開機體時呼叫
    this.sight = null; // 瞄準哪一點
    this.setForm(Object.keys(H.forms)[0]);
    this.start(IDLE, true);
  }

  get info() {
    return this.H.info[this.form];
  }

  get set() {
    return this.U.forms[this.form];
  }

  plan(def) {
    const k = this.form + def.id + (def.variant || '');
    let p = this.plans.get(k);
    if (!p) this.plans.set(k, p = new Plan(this.rig, def));
    return p;
  }

  setForm(k) {
    const old = this.rig, r = this.rigs[k], held = new Set([...this.held[this.form] || [], ...this.held[k]]);
    this.form = k;
    this.rig = r;
    // 龍騎兵收在身上是哪幾個零件。twin 是收起來那一份的名稱開頭，有 # 的話換成第幾具
    const B = this.arms[k].find(w => w.bits)?.bits;
    this.away.clear();
    this.seats = B ? B.seat.map(x => [x[1], B.twin + x[1], x[1].replace('FUNNEL', B.twin), B.twin.replace('#', x[1].slice(6))]
        .map(p => r.ix.get(p.toLowerCase())).filter(n => n !== undefined)) : [];
    if (old && old !== r) {
      // 兩種形態的骨架不同，把共有的關節姿勢帶過去，銜接才不會跳
      r.cur.set(r.bind);
      for (let i = 0; i < r.n; i++) {
        const name = r.names[i], j = old.ix.get(name.toLowerCase());
        if (j === undefined || held.has(name.toLowerCase()) || held.has((r.names[r.par[i]] || '').toLowerCase())) {
          continue;
        }
        const s = r.bind[i * 10] / old.bind[j * 10];
        if (s > .99 && s < 1.01 || name.startsWith('RND') || name.startsWith('WING')) {
          for (let c = 0; c < 10; c++) {
            r.cur[i * 10 + c] = old.cur[j * 10 + c];
          }
        }
      }
    }
    this.fx = [];
    for (const e of r.acts._global?.e || []) {
      const n = r.byId.get(e[4]);
      if (e[1] === 'f' && n !== undefined) this.attach(e, n, true);
    }
    this.grip = this.info.hold[0];
    const l = this.info.light;
    this.trails = l ? this.info.from[0].map(n => ({ n: r.ix.get(n.toLowerCase()), L: l.len / GU, pts: [], life: .22,
        fade: l.keep, tx: l.tx })) : [];
  }

  attach(e, n, always) {
    const r = this.rig, place = { L: local(e) }, M = new Float32Array(16), shield = e[3] === this.set.shield;
    const f = new Fx(this.H, e[3], () => mul(M, r.world, place.L, n * 16),
        { show: () => r.vis[n] && (!shield || this.guard) });
    f.place = place;
    f.node = n;
    f.dim = dimOf(this.H, f.no);
    if (!always) f.slot = e[2];
    this.fx.push(f);
    return f;
  }

  hide(grip = this.grip) {
    const r = this.rig;
    r.hidden.clear();
    const show = grip.map(p => p.toLowerCase());
    for (const p of this.held[this.form]) {
      if (!show.includes(p) && r.ix.has(p)) r.hidden.add(r.ix.get(p));
    }
    for (const p of this.set.never || []) {
      r.hidden.add(r.ix.get(p));
    }
    if (this.boom) r.hidden.add(this.boom.node);
    for (const n of this.out.keys()) {
      r.hidden.add(n);
    }
    for (const i of this.away.keys()) {
      this.seats[i].forEach(n => r.hidden.add(n));
    }
  }

  // 下一具還在身上的龍騎兵，沒有就是 -1
  get seat() {
    return this.seats.findIndex((_, i) => !this.away.has(i));
  }

  // 龍騎兵離開、回到身上
  leave(i, bit) {
    this.away.set(i, bit);
    this.seats[i].forEach(n => this.rig.hidden.add(n));
  }

  home(i) {
    const r = this.rig;
    this.away.delete(i);
    for (const p of this.grip) {
      const n = r.ix.get(p.toLowerCase());
      if (this.seats[i].includes(n)) r.hidden.delete(n);
    }
  }

  // 飛在外面的都不算了
  tidy() {
    this.boom = null;
    this.out.clear();
    this.away.clear();
  }

  // 變形前把飛在外面的都收掉
  recall() {
    if (this.boom) this.catchIt();
    for (const x of this.away.values()) {
      x?.quit();
    }
    for (const [n, x] of this.out) {
      x.dead = true;
      this.regain(n);
    }
  }

  // 必殺的背景特效：留在機體旁邊，這套動作結束就收掉。位置是往右、往上、往前多遠，flat 是像看板一樣正對機體前方
  back([no, size, [r, u, f] = [0, 0, 0], flat]) {
    const y = this.yaw, s = size / GU, X = [-Math.sin(y), 0, -Math.cos(y)], Z = [Math.cos(y), 0, -Math.sin(y)];
    const p = this.pos.map((v, i) => v + (-Z[i] * r - X[i] * f + (i === 1 ? u : 0)) / GU);
    const [A, B] = flat ? [Z, X.map(v => -v)] : [X, Z];
    const x = this.S.add(this.H, no, new Float32Array([...A.map(v => v * s), 0, 0, s, 0, 0, ...B.map(v => v * s), 0,
        ...p, 1]));
    if (x) this.backs.push(x);
  }

  // 動作把機體帶離原地時，把站的位置搬到機體現在的地方，接下來才不會滑回去。air：高度也一起
  settle(air) {
    const r = this.rig, q = r.ix.get('bipcore') * 10, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const [x, y, z] = r.cur.slice(q + 7, q + 10), up = air ? Math.max(0, y - r.bind[q + 8]) : 0;
    this.pos = [this.pos[0] + c * x + s * z, this.pos[1] + up, this.pos[2] - s * x + c * z];
    for (let i = 0; i < r.n; i++) {
      if (r.par[i] >= 0) continue;
      r.cur[i * 10 + 7] -= x;
      r.cur[i * 10 + 8] -= up;
      r.cur[i * 10 + 9] -= z;
    }
  }

  // snap：不和上一個動作銜接，直接換過去
  start(def, snap) {
    for (const f of this.backs) {
      f.stop();
    }
    this.backs = [];
    this.gate = 0;
    this.def = def;
    this.p = this.plan(def);
    this.t = 0;
    this.ei = 0;
    this.item = null;
    this.over = false;
    if (def.hold) this.grip = def.hold;
    this.guard = def.id.startsWith('guard');
    this.snap = snap;
    if (snap) {
      for (const T of this.trails) {
        T.pts.length = 0;
      }
    }
    this.begin(this.p.items[0]);
    this.ei = 1;
  }

  begin(I) {
    const r = this.rig, b = this.snap ? 0 : I.i ? 0 : I.fade ?? .1;
    this.snap = false;
    if (b > 0) {
      r.from.set(r.cur);
      this.w = 0;
      this.wd = b;
    }
    else {
      this.w = 1;
    }
    this.item = I;
    this.hide(I.grip === undefined ? undefined : this.info.hold[I.grip]);
    for (const s of I.show || []) {
      if (s[0] === '-') {
        r.hidden.add(r.ix.get(s.slice(1)));
      }
      else {
        r.hidden.delete(r.ix.get(s));
      }
    }
    if (I.back && !I.i) I.back.forEach(x => this.back(x));
    const keep = new Set();
    for (const e of I.first) {
      const n = r.byId.get(e[4]);
      if (n === undefined) continue;
      let f = this.fx.find(f => f.slot !== undefined && f.on && f.no === e[3] && f.node === n && !keep.has(f) &&
          f.def.e.some(m => m.loop));
      if (f) {
        f.place.L = local(e);
        f.slot = e[2];
      }
      else {
        f = this.attach(e, n);
        f.dim *= I.dim ?? 1;
      }
      keep.add(f);
    }
    for (const f of this.fx) {
      if (f.slot !== undefined && !keep.has(f)) f.stop();
    }
  }

  node(name) {
    const i = this.rig.ix.get(name.toLowerCase());
    return at(this.rig.world, 0, 0, 0, i * 16);
  }

  // 槍口：每次呼叫都算出現在的位置。寫成 ['零件', x, y, z] 是從那個零件再偏移這麼多
  tip(from) {
    const { rig } = this, [name, x = 0, y = 0, z = 0] = [from].flat(), i = rig.ix.get(name.toLowerCase()) * 16;
    return () => at(rig.world, x, y, z, i);
  }

  get core() {
    return this.node('Bipcore');
  }

  // 站到 pos、面向 yaw（0 是 +z）
  stand() {
    const M = this.root, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    M[0] = c;
    M[2] = -s;
    M[8] = s;
    M[10] = c;
    M.set(this.pos, 12);
  }

  event(ev) {
    const r = this.rig, e = ev.e;
    if (ev.k === 'f') {
      const n = r.byId.get(e[4]);
      if (n === undefined) return;
      for (const f of this.fx) {
        if (f.slot === e[2] && f.on) f.stop();
      }
      const f = this.attach(e, n);
      f.dim *= ev.I.dim ?? 1;
      if (r.names[n] === 'T_node_01') { // 這個節點上的特效放出去就留在原地
        const M = f.mat().slice();
        f.mat = () => M;
        f.o.show = null;
        delete f.slot;
        this.fx.pop();
        this.S.fx.push(f);
        this.S.shine(M.slice(12, 15), [1, .7, .6], 1.5);
      }
    }
    else if (ev.k === 'x') {
      for (const f of this.fx) {
        if (f.slot === e[2]) f.stop();
      }
    }
    else if (ev.k === 'v') {
      const n = r.byId.get(e[2]);
      if (this.boom && this.boom.node === n || this.out.has(n)) return;
      if (e[3] && [...this.away.keys()].some(i => this.seats[i].includes(n))) return;
      if (e[3]) {
        r.hidden.delete(n);
      }
      else {
        r.hidden.add(n);
        const i = ev.I.swarm ? this.seats.findIndex((s, i) => s.includes(n) && !this.away.has(i)) : -1;
        if (i >= 0) this.onLeave?.(i, ev.I.swarm);
      }
    }
    else if (ev.k === 's') {
      this.S.play(e[2], this.pos);
    }
    else if (ev.k === 'h') {
      this.onHit?.(e[2], ev);
    }
  }

  // 拿步槍的手轉向目標，只在開槍前後這麼做
  aimGun() {
    const W = this.def.W, T = W?.arm && this.sight && this.p.shots.length ? this.sight() : null;
    if (!T) return;
    const r = this.rig, q = this.t - this.p.shots[0];
    const w = smooth((q + .2) / .15) * (1 - smooth((q - .12) / .28));
    if (w <= 0) return;
    const i = r.ix.get(W.arm[0]), g = r.ix.get(W.arm[1]) * 16;
    let Q = [0, 0, 0, 1];
    for (let n = 0; n < 3; n++) {
      const M = r.world, b = norm([-M[g + 4], -M[g + 5], -M[g + 6]]), D = norm(sub3(T, this.node(W.from[0])));
      const c = cross(b, D), s = 1 + b[0] * D[0] + b[1] * D[1] + b[2] * D[2], l = Math.hypot(...c, s) || 1;
      Q = qmul([c[0] / l, c[1] / l, c[2] / l, s / l], Q);
      r.twist = { i, m: TRS([1, 1, 1], Q, [0, 0, 0]) };
      r.solve(this.root);
    }
    if (w < 1) {
      const a = 2 * Math.acos(clamp(Q[3], -1, 1)), x = norm(Q);
      r.twist.m = TRS([1, 1, 1], axisQ(...x, a * w), [0, 0, 0]);
      r.solve(this.root);
    }
  }

  // 往前走一小步。place 決定機體這一刻的位置，參數是動作本身往前踏的速度。
  tick(dt, place) {
    const p = this.p, r = this.rig;
    let t = this.t + dt;
    if (this.gate && t > this.gate) t = Math.max(this.t, this.gate);
    this.over = false;
    if (t >= p.dur) {
      if (this.def.loop) {
        t %= p.dur;
        this.ei = 1;
      }
      else {
        t = p.dur;
        this.over = true;
      }
    }
    this.t = t;
    const due = [];
    while (this.ei < p.ev.length && p.ev[this.ei].t <= t + 1e-6) {
      due.push(p.ev[this.ei++]);
    }
    for (const e of due) {
      if (e.k === 'start') this.begin(e.I);
    }
    const I = this.item, f = this.f = Plan.frame(I, t - I.t0);
    place(Plan.push(I, f));
    this.stand();
    if (this.w < 1) this.w = Math.min(1, this.w + dt / this.wd);
    r.twist = null;
    r.pose(I.C, f, smooth(this.w));
    r.solve(this.root);
    this.aimGun();
    for (const e of due) {
      if (e.k !== 'start') this.event(e);
    }
    if (due.some(e => e.k === 'v' || e.k === 'h')) r.solve(this.root);
    this.fly();
    const now = this.S.time;
    for (const T of this.trails) {
      if (I.trail && r.vis[T.n]) {
        const a = at(r.world, 0, 0, 0, T.n * 16), b = at(r.world, 0, T.L, 0, T.n * 16), q = T.pts[0];
        const d = q ? Math.hypot(b[0] - q.b[0] - (a[0] - q.a[0]), b[1] - q.b[1] - (a[1] - q.a[1]),
            b[2] - q.b[2] - (a[2] - q.a[2])) / Math.max(dt, 1e-3) : 0;
        T.pts.unshift({ a, b, t: now, g: q ? mix(q.g, smooth(d / 160), .35) : 0, cut: T.off });
        T.off = false;
      }
      else {
        T.off = true;
      }
      while (T.pts.length && now - T.pts[T.pts.length - 1].t > T.life) {
        T.pts.pop();
      }
    }
    for (let i = this.fx.length; i--;) {
      const f = this.fx[i];
      f.step(dt);
      if (f.dead && f.slot !== undefined) this.fx.splice(i, 1);
    }
  }

  // 丟出去會自己飛回來的武器。goal 回傳目標的位置，hit 在飛到時呼叫。
  throwIt(W, goal, hit) {
    const B = W.boom, a = this.node(B.part), g = goal(), L = Math.hypot(g[0] - a[0], g[2] - a[2]);
    const out = Math.max(.4, L * GU / (W.speed * 60)); // 資料表的速度：每 1/60 秒飛多少
    const node = this.rig.ix.get(B.part.toLowerCase());
    this.boom = { B, node, t: this.S.time, a, goal, hit, out, d: out * 2.38, done: false, pts: [],
        side: 9 * clamp(L / 60, .4, 2.4), dir: norm([g[0] - a[0], 0, g[2] - a[2]]) };
    this.rig.hidden.add(node);
  }

  catchIt() {
    if (!this.boom) return;
    const n = this.boom.node;
    this.boom.fx?.stop();
    this.boom = null;
    this.regain(n);
  }

  // 飛回來的零件重新出現，手上已經換成別的武器就不顯示
  regain(n) {
    const r = this.rig, name = r.names[n]?.toLowerCase();
    this.out.delete(n);
    if (this.grip.some(p => p.toLowerCase() === name)) r.hidden.delete(n);
  }

  fly() {
    const K = this.boom, r = this.rig, o = r.n * 16;
    r.bones.fill(0, o, o + 16);
    if (!K) return;
    const { B } = K, e = this.S.time - K.t, u = e / K.d, k = K.out / K.d;
    if (u >= 1) return this.catchIt();
    if (!K.done) K.b = K.goal();
    const s = u < k ? 1 - Math.pow(1 - u / k, 1.7) : 1 - Math.pow((u - k) / (1 - k), 1.5);
    const home = u < k ? K.a : this.node(B.part), w = Math.sin(u * TAU) * -K.side;
    const p = [mix(home[0], K.b[0], s) + K.dir[2] * w, mix(home[1], K.b[1], s) + Math.sin(u * Math.PI) * 1.5,
        mix(home[2], K.b[2], s) - K.dir[0] * w];
    const q = qmul(axisQ(0, 1, 0, -e * TAU * 3.4), axisQ(0, 0, 1, Math.PI / 2));
    const M = K.M = mul(new Float32Array(16), TRS([1, 1, 1], q, p), TRS([1, 1, 1], [0, 0, 0, 1], B.pivot));
    r.bones.set(M, o);
    if (!K.fx) {
      const L = TRS(B.size, [0, 0, 0, 1], B.at);
      K.fx = this.S.add(this.H, B.fx, () => mul(new Float32Array(16), K.M, L));
    }
    K.pts.push({ a: p, b: at(M, ...B.tip), t: this.S.time, g: 1 });
    if (!K.done && u >= k) {
      K.done = true;
      K.hit(K.b);
    }
  }

  // 有刀光或丟出去的武器時，要用更細的時間步，弧線才會圓
  get fine() {
    return !!(this.item?.trail || this.boom || this.out.size);
  }

  paint(P) {
    const now = this.S.time;
    for (const f of this.fx) {
      P.fx(f);
    }
    for (const T of this.trails) {
      P.trail(T, T.tx, now, .36);
    }
    if (this.boom) {
      P.trail({ pts: [...this.boom.pts].reverse().slice(0, 40), life: .16, fade: .8 }, this.boom.B.trail, now, .55);
    }
  }

  lamps(L) {
    const r = this.rig, G = this.U.glow || {};
    for (const f of this.fx) {
      const g = G[f.no];
      if (!f.on || !g || !r.vis[f.node] || g.node && r.ix.get(g.node) !== f.node) continue;
      L.push([at(r.world, ...g.at, f.node * 16), g.c, g.k, g.r]);
    }
  }
}
