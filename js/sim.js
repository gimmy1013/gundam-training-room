/* ---------- 招式內容 ----------
   招式：name 名稱、type 種類、hold 手上拿的武器（對照 HOLD）、cam 自動運鏡的方式、from 光束從哪個零件射出、
         w 光束粗細、hit [命中特效, 大小]、v 這個招式的各種動作
   動作：P('動作名稱', { ... })，可以寫的欄位有
         r 播放倍率、n 重複次數、to 播到第幾格就停、fade 和上一段銜接的秒數、
         v [橫向, 向前] 的移動速度、y [起點, 終點, 曲線] 的高度、trail: 1 留下刀光
   RUN 奔跑速度、BOOST 衝刺速度、FAR 射擊目標的距離、NEAR 近戰目標的距離、AIM 目標的高度 */
const RUN = 38, BOOST = 92, FAR = 60, NEAR = 13, AIM = 8;
const P = (c, o) => ({ c, ...o });
const HOLD = {
  saberA: ['BS+BS', 'SLD_SE'], rifle: ['03SR_BS', '03SL_BS', 'BR', 'SLD_SE'], saberB: ['BS_R', 'BS_L', 'SLD_SE'],
      boom: ['SE', '03SR_BS', '03SL_BS']
};

const PARTS = ['03SL_BS', '03SR_BS', 'BR', 'BS+BS', 'BS_L', 'BS_R', 'SE', 'SLD_SE'];
const shots = (id, r) => ({
  stay: ['站立', [P(id + '_stay', { r })]],
  run: [
    '奔跑',
    [
      P('run_forward', { r: 1.26, to: 16, v: [0, RUN] }), P(id + '_run_forward', { r, v: [0, RUN] }),
          P('run_forward', { r: 1.26, to: 14, v: [0, RUN * .5] })
    ]
  ],
  jump: [
    '跳躍',
    [
      P('jump_01', { r: 2.4, y: [0, 3, 'in'] }), P(id + '_jump', { r, y: [3, 15, 'out'] }),
          P('jump_02', { n: 2, r: 1.1, y: [15, 0, 'in'] }), P('jump_03', { r: 2 })
    ]
  ],
  dash: [
    '衝刺',
    [
      P('boost_forward_01', { r: 3.12, v: [0, BOOST] }), P(id + '_dash_forward', { r, v: [0, BOOST] }),
          P('boost_forward_02', { v: [0, BOOST] }), P('boost_forward_03', { r: 2, v: [0, 0] })
    ]
  ]
});

const combo = (a, r, n) => a.map((c, i) => P(c, { r, fade: i ? .06 : .1, trail: n }));
const MOVES = {
  A: [
    {
      id: 'A1', key: '1', name: '超級蜥蜴座光束軍刀', type: '格鬥', hold: 'saberA', kind: 'melee', cam: 'melee',
          hit: ['0081', .5], v: {
        stay: ['四連斬', combo(['atk01_stay01', 'atk01_stay02', 'atk01_stay03', 'atk01_stay04'], 1.4, 1)],
        dash: [
          '衝刺斬',
          [
            P('atk01_dash01', { r: 1.4, v: [0, BOOST], trail: 1 }),
                P('atk01_dash02', { r: 1.4, n: 3, v: [0, BOOST], trail: 1 }),
                P('atk01_dash03', { r: 1.4, v: [0, 22], trail: 1 })
          ]
        ]
      }
    },
    {
      id: 'A2', key: '2', name: '高能光束步槍', type: '射擊', hold: 'rifle', kind: 'gun', cam: 'gun', from: ['beamrifle'],
          w: 7.5, hit: ['0202', 1], v: shots('atk03', 1.7)
    },
    {
      id: 'A3', key: '3', name: '超級強力型光束砲', type: '射擊', hold: 'saberA', kind: 'gun', cam: 'gun',
          from: ['cannon01', 'cannon02'], w: 9.5, hit: ['0202', 2], v: shots('atk02', 2.8)
    },
    {
      id: 'A4', key: '4', name: '正義特殊', type: '必殺', hold: 'saberA', kind: 'ray', cam: 'ray', from: ['cannon'],
          hit: ['0334', 1], v: { stay: ['施放', [P('atk0_stay01', {}), P('atk0_stay02', { fade: .05 })]] }
    }
  ],
  B: [
    {
      id: 'B1', key: '1', name: '超級蜥蜴座光束軍刀（二刀流）', type: '格鬥', hold: 'saberB', kind: 'melee', cam: 'melee',
          hit: ['0081', .5], v: {
        stay: ['四連斬', combo(['atk01_stay01', 'atk01_stay02', 'atk01_stay03', 'atk01_stay04'], 1.4, 1)],
        dash: [
          '衝刺斬',
          [
            P('atk01_dash01', { r: 1.4, v: [0, BOOST], trail: 1 }),
                P('atk01_dash02', { r: 1.4, n: 3, v: [0, BOOST], trail: 1 }),
                P('atk01_dash03', { r: 1.4, v: [0, 22], trail: 1 })
          ]
        ]
      }
    },
    {
      id: 'B2', key: '2', name: '光束迴旋鏢［閃光刀鋒］', type: '射擊', hold: 'boom', kind: 'boom', cam: 'gun', from: ['SE'],
          hit: ['0045', 1], v: shots('atk02', 1.5)
    },
    {
      id: 'B3', key: '3', name: '獅鷲2型光束刃', type: '格鬥', hold: 'saberB', kind: 'melee', cam: 'melee', hit: ['0081', .5],
          v: { stay: ['三連踢', combo(['atk03_stay01', 'atk03_stay02', 'atk03_stay03'], 1.3, 0)] }
    },
    {
      id: 'B4', key: '4', name: '正義 特殊', type: '必殺', hold: 'saberB', kind: 'script', cam: 'super', v: { stay: [
          '施放',
          [
            P('atk0_dash01', { v: [0, BOOST], trail: 1 }), P('atk0_dash02', { n: 2, v: [0, BOOST], trail: 1 }),
                P('atk0_dash03', { v: [0, 10], trail: 1 }),
                ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => P('atk0_stay0' + i, { fade: i > 1 ? 0 : .08, trail: 1 }))
          ]
        ] }
    }
  ]
};

const glide = (d, x, z) => [
  'boost_' + d,
  [
    P('boost_' + d + '_01', { r: 3.12, v: [x * BOOST, z * BOOST] }),
        P('boost_' + d + '_02', { n: 4, v: [x * BOOST, z * BOOST] }), P('boost_' + d + '_03', { r: 2, v: [0, 0] })
  ]
];
const walk = (d, x, z) => ['run_' + d, [P('run_' + d, { r: 1.26, v: [x * RUN, z * RUN] }),
    P('run_' + d, { r: 1.26, to: 26, v: [x * RUN, z * RUN] })]];
const BASIC = [
  [
    '移動',
    [
      ['前進', walk('forward', 0, 1)], ['後退', walk('backward', 0, -1)], ['左移', walk('left', 1, 0)],
          ['右移', walk('right', -1, 0)]
    ]
  ],
  [
    '噴射',
    [
      ['向前', glide('forward', 0, 1)], ['向後', glide('backward', 0, -1)], ['向左', glide('left', 1, 0)],
          ['向右', glide('right', -1, 0)]
    ]
  ],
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
      ['防禦', ['guard', [P('guard_01', { r: 2 }), P('guard_02', { n: 4 }), P('guard_03', { r: 2 })]]],
          ['換武器', ['swap', [P('swap01', {})]]], ['投擲道具', ['item', [P('item_throw', {})]]]
    ]
  ],
  [
    '受擊',
    [
      ['中彈', ['hurt1', [P('hurt_melee', {})]]], ['重擊', ['hurt2', [P('hurt_special', {})]]],
          ['倒地', ['down', [P('knockdown', {})]]], ['擊飛', ['fly', [P('knockdown_splash', {})]]]
    ]
  ],
  [
    '表演',
    [
      ['登場', ['choice', [P('choice_01', {})]]], ['勝利', ['win', [P('win', { hold: 1.2 })]]],
          ['落敗', ['lose', [P('lose', { hold: 1.2 })]]]
    ]
  ]
];
const IDLE = { id: 'idle', seq: [P('wait_01', { fade: .18 })], loop: true };
const EASE = { in: t => t * t, out: t => 1 - (1 - t) * (1 - t) };

/* ---------- 把招式排成時間表：哪個動作、第幾格、機體在哪裡 ---------- */
class Plan {
  constructor(rig, def) {
    this.def = def;
    this.items = [];
    this.ev = [];
    let t = 0;
    for (const it of def.seq) {
      const A = rig.acts[it.c], C = rig.clip(it.c);
      let k = 1;
      const st = [];
      for (const e of A.e) {
        if (e[1] === 'r') k = e[2];
        if (e[1] === 'm') st[e[0]] = e[2];
      }
      const a = it.from || 0, b = it.to ?? C.n, rate = (it.r || 1) * k, dur = (b - a) / (30 * rate), N = it.n || 1;
      for (let n = 0; n < N; n++) {
        const I = { ...it, C, a, b, rate, t0: t, t1: t + dur + (n === N - 1 && it.hold || 0), st, i: n, N,
            first: A.e.filter(e => e[0] <= a && e[1] === 'f') };
        this.items.push(I);
        this.ev.push({ t, I, k: 'start' });
        for (const e of A.e) {
          if (e[0] >= a && e[0] <= b && e[1] !== 'm' && e[1] !== 'r' && !(e[0] <= a && e[1] === 'f')) {
            this.ev.push({ t: t + (e[0] - a) / (30 * rate), I, k: e[1], e });
          }
        }
        t = I.t1;
      }
    }
    this.dur = t;
    this.ev.map((e, i) => e.n = i);
    this.ev.sort((x, y) => x.t - y.t || x.n - y.n);
    const h = this.h = 1 / 120, N = Math.ceil(t / h) + 1, p = this.path = new Float32Array((N + 1) * 3);
    let x = 0, z = 0, vx = 0, vz = 0;
    for (let s = 0; s <= N; s++) {
      const u = Math.min(t, s * h), I = this.find(u), f = I.a + (u - I.t0) * 30 * I.rate, v = I.v || [0, 0];
      const q = I.y ? mix(I.y[0], I.y[1], EASE[I.y[2]](clamp((I.i + (u - I.t0) / (I.t1 - I.t0)) / I.N, 0, 1))) : 0;
      p[s * 3] = x;
      p[s * 3 + 1] = q;
      p[s * 3 + 2] = z;
      const g = 1 - Math.exp(-h * (def.loop ? 1e3 : 11));
      vx += (v[0] - vx) * g;
      vz += (v[1] - vz) * g;
      x += vx * h;
      z += vz * h + (f < I.b ? (I.st[Math.floor(f)] || 0) : 0) * I.rate * 30 * h / 6;
    }
    this.hits = this.ev.filter(e => e.k === 'h' && e.e[2] === 1).map(e => ({ t: e.t, p: this.at(e.t) }));
  }

  find(t) {
    const I = this.items;
    let i = I.length - 1;
    while (i && I[i].t0 > t + 1e-6) {
      i--;
    }
    return I[i];
  }

  at(t) {
    const s = clamp(t / this.h, 0, this.path.length / 3 - 1.001), i = Math.floor(s), w = s - i;
    const p = this.path;
    return [0, 1, 2].map(c => mix(p[i * 3 + c], p[i * 3 + 3 + c], w));
  }
}

/* ---------- 播放招式：姿勢、特效、射擊、刀光 ---------- */
const DIM = { '0915': .26, '0344': .5, '0334': .5, '0081': .45, '0270': .55, '0290': .55 };
const local = e => TRS([e[5], e[6], e[7]], eulerQ(e[11], e[12], e[13]), [e[8], e[9], e[10]]);

class Sim {
  constructor(H) {
    this.H = H;
    this.rigs = { A: new Rig(H, 'A'), B: new Rig(H, 'B') };
    this.fx = [];
    this.beams = [];
    this.root = new Float32Array(Fx.ID);
    this.base = [0, 0, 0];
    this.pos = [0, 0, 0];
    this.hold = { A: 'saberA', B: 'saberB' };
    this.plans = new Map();
    this.time = 0;
    this.eye = [0, 9, 60];
    this.flash = [];
    this.mark = { a: 0, p: [0, AIM, NEAR] };
    this.setForm('A');
    this.start(IDLE, true);
  }

  plan(def) {
    const k = this.form + def.id + (def.variant || '');
    let p = this.plans.get(k);
    if (!p) this.plans.set(k, p = new Plan(this.rig, def));
    return p;
  }

  setForm(k) {
    const old = this.rig;
    this.form = k;
    const r = this.rig = this.rigs[k];
    if (old && old !== r) {
      r.cur.set(r.bind);
      for (let i = 0; i < r.n; i++) {
        const j = old.ix.get(r.names[i].toLowerCase());
        if (j === undefined || PARTS.includes(r.names[i]) || PARTS.includes(r.names[r.par[i]])) continue;
        const k = r.bind[i * 10] / old.bind[j * 10];
        if (k > .99 && k < 1.01 || r.names[i].startsWith("RND") || r.names[i].startsWith("WING")) {
          for (let c = 0; c < 10; c++) {
            r.cur[i * 10 + c] = old.cur[j * 10 + c];
          }
        }
      }
    }
    this.fx = this.fx.filter(f => f.world);
    this.boom = null;
    for (const e of r.acts._global.e) {
      const n = r.byId.get(e[4]);
      if (n !== undefined) this.attach(e, n, true);
    }
    const T = k === 'A' ? [['beamsword03', 85 / 6], ['beamsword04', 85 / 6]] : [['beamsword01', 82 / 6],
        ['beamsword02', 82 / 6]];
    this.trails = T.map(([n, L]) => ({ n: r.ix.get(n), L, pts: [], life: .22, fade: k === 'A' ? .85 : .75,
        tx: k === 'A' ? '2956' : '3159' }));
  }

  attach(e, n, always) {
    const r = this.rig, at0 = { L: local(e) }, M = new Float32Array(16), shield = e[3] === '1126';
    const f = new Fx(this.H.fx[e[3]], () => mul(M, r.world, at0.L, n * 16),
        { show: () => r.vis[n] && (!shield || this.guard) });
    f.place = at0;
    f.no = e[3];
    f.node = n;
    f.dim = DIM[f.no] ?? 1;
    if (!always) f.slot = e[2];
    this.fx.push(f);
    return f;
  }

  worldFx(no, M, o) {
    const f = new Fx(this.H.fx[no], typeof M === 'function' ? M : () => M, o || {});
    f.world = true;
    f.no = no;
    f.dim = DIM[no] ?? 1;
    this.fx.push(f);
    return f;
  }

  hide(show) {
    const r = this.rig;
    r.hidden.clear();
    for (const p of PARTS) {
      if (!show.includes(p)) {
        const i = r.ix.get(p.toLowerCase());
        if (i !== undefined) r.hidden.add(i);
      }
    }
    if (this.form === 'B') {
      r.hidden.add(r.ix.get('rnd'));
      if (this.boom) r.hidden.add(r.ix.get('se'));
    }
  }

  start(def, snap) {
    this.fx = this.fx.filter(f => !f.ray);
    if (this.boom && !def.loop) this.catchIt();
    if (def.form && def.form !== this.form) this.setForm(def.form);
    seed = def.loop ? seed : 20451;
    this.def = def;
    this.p = this.plan(def);
    this.t = 0;
    this.ei = 0;
    if (def.hold) this.hold[this.form] = def.hold;
    this.base = [this.pos[0], 0, this.pos[2]];
    if (!def.loop) this.moveBase = [...this.base];
    this.item = null;
    this.guard = def.id === 'guard';
    if (!def.loop) {
      for (const T of this.trails) {
        T.pts.length = 0;
      }
    }
    if (snap) {
      this.w = 1;
      this.wd = 1e-3;
    }
    this.snap = snap;
    this.move(0);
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
    this.hide(HOLD[this.hold[this.form]]);
    if (I.show) {
      for (const s of I.show) {
        r.hidden.delete(r.ix.get(s));
      }
    }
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
      }
      keep.add(f);
    }
    for (const f of this.fx) {
      if (f.slot !== undefined && !keep.has(f)) f.stop();
    }
  }

  aimGun(t) {
    const d = this.def, r = this.rig, H = this.p.hits;
    if (d.kind !== 'gun' || d.from[0] !== 'beamrifle' || !H.length) return;
    const q = t - H[0].t, w = smooth((q + .2) / .15) * (1 - smooth((q - .12) / .28));
    if (w <= 0) return;
    const T = this.target(t), i = r.ix.get('bipr01'), g = r.ix.get('br') * 16;
    let Q = [0, 0, 0, 1];
    for (let n = 0; n < 3; n++) {
      const W = r.world, b = norm([-W[g + 4], -W[g + 5], -W[g + 6]]);
      const D = norm(sub3(T, this.node('beamrifle'))), c = cross(b, D);
      const s = 1 + b[0] * D[0] + b[1] * D[1] + b[2] * D[2], l = Math.hypot(...c, s) || 1;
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

  target(t) {
    const H = this.p.hits, k = this.def.kind;
    const d = k === 'gun' || k === 'ray' || k === 'boom' ? FAR : NEAR;
    if (!H.length) return null;
    let i = 0;
    while (i < H.length - 1 && H[i].t < t - 1e-4) {
      i++;
    }
    const q = H[i].p;
    return [this.base[0] + q[0], AIM, this.base[2] + q[2] + d];
  }

  fire(ev) {
    const r = this.rig, e = ev.e;
    if (ev.k === 'start') return this.begin(ev.I);
    if (ev.k === 'f') {
      const n = r.byId.get(e[4]);
      if (n === undefined) return;
      for (const f of this.fx) {
        if (f.slot === e[2] && f.on) f.stop();
      }
      const f = this.attach(e, n);
      if (r.names[n] === 'T_node_01') {
        const M = f.mat().slice();
        f.mat = () => M;
        f.o.show = null;
        f.world = true;
        delete f.slot;
        this.shine(M.slice(12, 15), [1, .7, .6], 1.5);
      }
    }
    else if (ev.k === 'x') {
      for (const f of this.fx) {
        if (f.slot === e[2]) f.stop();
      }
    }
    else if (ev.k === 'v') {
      const n = r.byId.get(e[2]);
      if (this.boom && r.names[n] === 'SE') return;
      if (e[3]) {
        r.hidden.delete(n);
      }
      else {
        r.hidden.add(n);
      }
    }
    else if (ev.k === 'h' && e[2] === 1) this.shot(ev.t);
  }

  node(name) {
    const i = this.rig.ix.get(name.toLowerCase());
    return at(this.rig.world, 0, 0, 0, i * 16);
  }

  shine(p, c, k) {
    this.flash.push({ p: [...p], c, k, t: this.time });
  }

  shot(t) {
    const d = this.def, T = this.target(t);
    if (!T) return;
    const [no, hs] = d.hit || [];
    if (d.kind === 'melee') {
      const k = hs * .034;
      this.worldFx(no, () => aim(T, sub3(T, this.eye), [k, k, k * .02]), { follow: 1 }).fast = 4;
      this.worldFx('0989', aim(T, [0, 0, 1], [.034, .034, .034])).dim = .9;
      this.shine(T, [1, .85, .6], 1.6);
    }
    else if (d.kind === 'gun') {
      let D;
      for (const n of d.from) {
        const a = this.node(n);
        D = norm(sub3(T, a));
        this.beams.push({ a, b: T, t: this.time, w: d.w, n });
        this.shine(a, [1, .55, .85], 1.6);
      }
      this.worldFx(no, aim(T, D, [hs / 6, hs / 6, hs / 6]));
      this.shine(T, [1, .55, .85], 1.8);
    }
    else if (d.kind === 'ray') {
      if (!this.fx.some(f => f.no === '0337' && f.on && !f.dead)) {
        const f = this.worldFx('0337', () => {
          const a = this.node('cannon'), D = sub3(T, a), L = Math.hypot(...D) + 6;
          return aim(a, D, [1 / 6, 1 / 6, L / 215]);
        }, { far: 1 });
        f.ray = true;
      }
      const j = [T[0] + (rnd() - .5) * 5, T[1] + (rnd() - .5) * 5, T[2]];
      this.worldFx(no, aim(j, [0, 0, 1], [hs / 6, hs / 6, hs / 6]));
      this.shine(T, [.85, 1, .6], 1.8);
    }
    else if (d.kind === 'boom') {
      const n = this.rig.ix.get('se');
      this.rig.hidden.add(n);
      this.boom = { t: this.time, d: .95, a: this.node('SE'), b: T, hit: false, no, hs, pts: [] };
    }
  }

  catchIt() {
    this.boom = null;
    this.blade?.stop();
    this.blade = null;
    if (this.hold.B === 'boom' && this.form === 'B') this.rig.hidden.delete(this.rig.ix.get('se'));
  }

  fly() {
    const B = this.boom, r = this.rig, o = r.n * 16;
    r.bones.fill(0, o, o + 16);
    if (!B) return;
    const u = (this.time - B.t) / B.d;
    if (u >= 1) return this.catchIt();
    const h = this.node('SE');
    const s = u < .42 ? 1 - Math.pow(1 - u / .42, 1.7) : 1 - Math.pow((u - .42) / .58, 1.5);
    const home = u < .42 ? B.a : h, side = Math.sin(u * Math.PI * 2) * -9;
    const p = [mix(home[0], B.b[0], s) + side, mix(home[1], B.b[1], s) + Math.sin(u * Math.PI) * 1.5,
        mix(home[2], B.b[2], s)];
    const q = qmul(axisQ(0, 1, 0, -(this.time - B.t) * TAU * 3.4), axisQ(0, 0, 1, Math.PI / 2));
    const M = mul(new Float32Array(16), TRS([1, 1, 1], q, p), TRS([1, 1, 1], [0, 0, 0, 1], [0, -3, -3]));
    this.boomM = M;
    r.bones.set(M, o);
    if (!this.blade) {
      const L = TRS([.1, .06, .1], [0, 0, 0, 1], [.04, -.16, 4.57]);
      this.blade = this.worldFx('0643', () => mul(new Float32Array(16), this.boomM, L));
      this.blade.boom = true;
    }
    B.pts.push({ a: p, b: at(M, 0, 9, 4.6), t: this.time, g: 1 });
    if (!B.hit && u >= .42) {
      B.hit = true;
      this.worldFx(B.no, aim(B.b, [0, 0, 1], [B.hs / 6, B.hs / 6, B.hs / 6]));
      this.shine(B.b, [1, .75, .45], 2);
    }
  }

  move(dt) {
    const p = this.p, r = this.rig;
    this.time += dt;
    let t = this.t + dt, over = false;
    if (t >= p.dur) {
      if (this.def.loop) {
        t %= p.dur;
      }
      else {
        t = p.dur;
        over = true;
      }
      if (this.def.loop) {
        this.t = 0;
        this.ei = 1;
      }
    }
    this.t = t;
    const due = [];
    while (this.ei < p.ev.length && p.ev[this.ei].t <= t + 1e-6) {
      due.push(p.ev[this.ei++]);
    }
    for (const e of due) {
      if (e.k === 'start') this.fire(e);
    }
    const I = this.item, o = p.at(t);
    this.pos = [this.base[0] + o[0], o[1], this.base[2] + o[2]];
    this.root[12] = this.pos[0];
    this.root[13] = this.pos[1];
    this.root[14] = this.pos[2];
    if (this.w < 1) this.w = Math.min(1, this.w + dt / this.wd);
    r.twist = null;
    r.pose(I.C, clamp(I.a + (t - I.t0) * 30 * I.rate, I.a, I.b), smooth(this.w));
    r.solve(this.root);
    this.aimGun(t);
    for (const e of due) {
      if (e.k !== 'start') this.fire(e);
    }
    if (due.some(e => e.k === 'v' || e.k === 'h')) r.solve(this.root);
    this.fly();
    for (const T of this.trails) {
      if (I.trail && r.vis[T.n]) {
        const a = at(r.world, 0, 0, 0, T.n * 16), b = at(r.world, 0, T.L, 0, T.n * 16), q = T.pts[0];
        const d = q ? Math.hypot(b[0] - q.b[0] - (a[0] - q.a[0]), b[1] - q.b[1] - (a[1] - q.a[1]),
            b[2] - q.b[2] - (a[2] - q.a[2])) / Math.max(dt, 1e-3) : 0;
        T.pts.unshift({ a, b, t: this.time, g: q ? mix(q.g, smooth(d / 160), .35) : 0, cut: T.off });
        T.off = false;
      }
      else {
        T.off = true;
      }
      while (T.pts.length && this.time - T.pts[T.pts.length - 1].t > T.life) {
        T.pts.pop();
      }
    }
    for (let i = this.fx.length; i--;) {
      const f = this.fx[i];
      f.step(dt * (f.fast || 1));
      if (f.dead && (f.world || f.slot !== undefined)) this.fx.splice(i, 1);
    }
    this.beams = this.beams.filter(b => this.time - b.t < .65);
    for (const b of this.beams) {
      if (this.time - b.t < .17 && !this.def.loop) b.a = this.node(b.n);
    }
    this.flash = this.flash.filter(b => this.time - b.t < .35);
    const T = this.def.loop ? null : this.target(t), H = p.hits;
    const on = T && H.length && t < H[H.length - 1].t + .35 ? 1 : 0;
    this.mark.a += ((on ? 1 : 0) - this.mark.a) * (1 - Math.exp(-dt * 9));
    if (on) {
      const g = this.mark.a < .05 ? 1 : 1 - Math.exp(-dt * 22);
      for (let c = 0; c < 3; c++) {
        this.mark.p[c] += (T[c] - this.mark.p[c]) * g;
      }
    }
    if (over) this.done?.(this.def);
  }

  step(dt) {
    const fine = this.item?.trail || this.boom, h = fine ? 1 / 240 : 1 / 60;
    const n = Math.max(1, Math.ceil(dt / h - 1e-6));
    for (let i = 0; i < n; i++) {
      this.move(dt / n);
    }
  }

  seek(def, t) {
    const b = this.moveBase || [0, 0, 0];
    this.fx = this.fx.filter(f => !f.world && f.slot === undefined);
    this.beams = [];
    this.flash = [];
    this.boom = null;
    this.blade = null;
    this.pos = [...b];
    const cb = this.done;
    this.done = null;
    this.start(def, true);
    const T = clamp(t, 0, this.p.dur - 1e-4);
    while (this.t < T - 1e-5) {
      this.step(Math.min(1 / 60, T - this.t));
    }
    this.done = cb;
  }

  paint(P) {
    const now = this.time;
    for (const f of this.fx) {
      P.fx(f);
    }
    for (const T of this.trails) {
      P.trail(T, T.tx, now, .36);
    }
    if (this.boom) {
      P.trail({ pts: [...this.boom.pts].reverse().slice(0, 40), life: .16, fade: .8 }, '3159', now, .55);
    }
    for (const b of this.beams) {
      const a = now - b.t, q = Math.min(7, Math.floor(a / .65 * 8));
      const k = a < .3 ? 1 : Math.max(0, 1 - (a - .3) / .35), g = Math.min(1, a / .045 + .25);
      const e = [0, 1, 2].map(c => mix(b.a[c], b.b[c], g));
      const s = [0, 1, 2].map(c => mix(b.a[c], e[c], .022));
      for (const [w, c] of [[b.w, [1 * k, .5 * k, .85 * k]], [b.w * .45, [.8 * k, .7 * k, .8 * k]]]) {
        P.ribbon('1467', 3, b.a, s, w, q / 8, (q + 1) / 8, c, .978, 1, c.map(v => v * .3));
        P.ribbon('1467', 3, s, e, w, q / 8, (q + 1) / 8, c, 0, .978);
      }
    }
    if (this.mark.a > .01) {
      const m = this.mark, s = 2.6 + .25 * Math.sin(now * 5);
      P.glow(m.p, s * (1 + (1 - m.a) * 1.6), [.42 * m.a, .16 * m.a, .28 * m.a], '1466');
      P.glow(m.p, s * .5, [.35 * m.a, .13 * m.a, .22 * m.a], '1466');
    }
  }

  lights(pl, pc) {
    const L = [], r = this.rig, now = this.time;
    for (const f of this.fx) {
      if (!f.on) continue;
      if ((f.no === '0127' || f.no === '0020') && f.slot === undefined && r.vis[f.node]) {
        L.push([at(r.world, 0, 7, 0, f.node * 16), [.95, .22, .7], .8, 5]);
      }
      if (f.ray && f.age < 7) {
        const a = this.node('cannon');
        L.push([[a[0], a[1], a[2] + 3], [.75, 1, .42], 2.4, 9]);
      }
      if (f.no === '0915' && f.node === r.ix.get('bipcore')) {
        L.push([at(r.world, 0, 2, 5, f.node * 16), [.5, 1, .35], .5, 9]);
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
