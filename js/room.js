/* ---------- 訓練機房 ----------
   只管「發生什麼事」，不碰網頁。自由操作和招式分解用同一套規則，差別在機體由玩家控制，還是照時間表走。 */
const GRAVITY = 120, CEIL = 96, EDGE = HALL - 14, TOUCH = 12;
const LOOP = c => ({ id: c, variant: '', seq: [P(c, { fade: .12 })], loop: true });
const ONCE = (c, o = {}) => ({ id: c, variant: o.r ? 'r' + o.r : '', seq: [P(c, o)] });
const easeTo = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const turnTo = (a, to, rate, dt) => a + wrap(to - a) * (1 - Math.exp(-rate * dt));
const wrap = a => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};

/* ---------- 標靶：站著挨打，會後仰、倒地、爬起來 ---------- */
class Dummy {
  constructor(b, room) {
    this.b = b;
    this.room = room;
    this.max = b.info.hp;
    this.act = 'stand';
    this.off = false;
    b.grip = b.info.hold[1];
    this.reset([0, 0, FAR]);
  }

  reset(p) {
    const b = this.b;
    b.pos = [...p];
    b.yaw = Math.PI;
    this.hp = this.max;
    this.pts = 0; // 累積的倒地值
    this.calm = 0;
    this.vel = [0, 0];
    this.vy = 0;
    this.side = 1;
    this.wait = 1.5;
    this.to('idle', IDLE, true);
  }

  to(state, def, snap) {
    this.state = state;
    this.b.start(def, snap);
  }

  // 倒地到站起來之前打不到
  get safe() {
    return this.state === 'down' || this.state === 'lose';
  }

  get core() {
    return this.b.core;
  }

  hurt(h) {
    const { b, room } = this;
    if (!room.opt.hp) this.hp = Math.max(0, this.hp - h.power);
    this.pts += h.down;
    this.calm = 0;
    const d = norm([b.pos[0] - h.from[0], 0, b.pos[2] - h.from[2]]);
    if (this.hp <= 0) {
      this.vel = [d[0] * 20, d[2] * 20];
      this.to('lose', ONCE('lose', { hold: .7 }));
    }
    else if (h.fly || this.pts >= 1000) {
      const far = h.fly ? 58 : 34;
      this.pts = 0;
      this.vel = [d[0] * far, d[2] * far];
      this.vy = h.fly ? 34 : 14;
      b.yaw = Math.atan2(-d[0], -d[2]);
      this.to('down', ONCE(h.fly ? 'knockdown_splash' : 'knockdown_back', { fade: .05 }));
    }
    else if (h.light && this.state === 'hurt' && b.t < .25) {} // 機關槍打得很密，後仰的動作不用每一發都重來
    else if (b.pos[1] < .1 || h.stagger) {
      const v = h.hold ? 1.5 : h.stagger ? 9 : 4; // 持續照射時留在光束裡
      this.vel = [d[0] * v, d[2] * v];
      this.to('hurt', ONCE(h.stagger ? 'hurt_melee' : 'hurt_special', { fade: .04 }));
    }
  }

  step(dt) {
    const { b, room } = this, I = b.info;
    this.calm += dt;
    if (this.calm > 3) this.pts = 0; // 3 秒沒中彈，倒地值歸零
    const me = room.me.pos, dx = me[0] - b.pos[0], dz = me[2] - b.pos[2];
    let want = [0, 0], grip = 5;
    if (b.over) {
      if (this.state === 'lose') {
        this.hp = this.max;
        room.tell('revive');
      }
      if (this.state !== 'air' && this.state !== 'rise') this.to('idle', IDLE);
    }
    if (this.state === 'idle' || this.state === 'walk') {
      const go = room.mode === 'free' && this.act === 'move' && !room.pin;
      this.wait -= dt;
      if (go) {
        if (this.wait <= 0 || Math.abs(this.b.pos[0]) > EDGE - 30 && Math.sign(this.b.pos[0]) === Math.sign(this.drift)) {
          this.side = -this.side;
          this.wait = 1.4 + rnd() * 1.6;
        }
        const c = this.side > 0 ? 'run_left' : 'run_right';
        if (b.def.id !== c) this.to('walk', LOOP(c));
        const v = I.move * RUN;
        want = [Math.cos(b.yaw) * v * this.side, -Math.sin(b.yaw) * v * this.side];
        this.drift = want[0];
        grip = 9;
      }
      else if (b.def.id !== 'idle') {
        this.to('idle', IDLE);
      }
      if (room.mode === 'free' && this.act === 'jump' && this.wait <= 0 && !room.pin) {
        this.wait = 1.8;
        this.to('rise', ONCE('jump_01', { r: 2 }));
      }
      if (dx || dz) b.yaw = turnTo(b.yaw, Math.atan2(dx, dz), 5, dt);
    }
    if (this.state === 'rise' && b.over) {
      this.vy = 66;
      this.to('air', LOOP('jump_02'));
    }
    const flying = b.pos[1] > 0 || this.vy > 0;
    if (this.state === 'down' && !flying) grip = 7;
    this.vel[0] = easeTo(this.vel[0], want[0], flying && this.state === 'down' ? .8 : grip, dt);
    this.vel[1] = easeTo(this.vel[1], want[1], flying && this.state === 'down' ? .8 : grip, dt);
    b.tick(dt, push => {
      const p = b.pos;
      p[0] = clamp(p[0] + this.vel[0] * dt, -EDGE, EDGE);
      p[2] = clamp(p[2] + this.vel[1] * dt, -EDGE, EDGE);
      if (flying) {
        this.vy -= GRAVITY * dt;
        p[1] += this.vy * dt;
        if (p[1] <= 0) {
          p[1] = 0;
          this.vy = 0;
          if (this.state === 'air') this.to('land', ONCE('jump_03', { r: 2 }));
        }
      }
    });
  }
}

/* ---------- 整個訓練場 ---------- */
class Room {
  constructor(stage, body, foe) {
    this.S = stage;
    this.me = body;
    this.foe = new Dummy(foe, this);
    this.mode = 'free';
    this.opt = { ammo: true, gas: false, hp: false }; // 彈藥無限、噴射無限、標靶不扣血
    this.cmd = { x: 0, z: 0, jump: false, guard: false, boost: false, fire: false, tap: 0, quick: 0, pick: -1,
        special: 0, change: 0 };
    this.view = 0; // 鏡頭看的方向，沒有鎖定時機體朝這邊
    this.tilt = 0;
    this.lock = true;
    this.slot = {};
    for (const k in body.arms) {
      this.slot[k] = 0;
    }
    this.mags = new Map();
    this.score = { n: 0, sum: 0, last: 9, W: null, best: 0 };
    this.on = {}; // 通知畫面：hit、empty、form、slot、far、revive、done
    body.onHit = (k, ev) => {
      if (k === 1) this.strike(ev);
      if (k === 6 && this.W?.kind === 'bits') this.launch(this.W);
      if (k === 2 || k === 3) this.open = true;
    };
    body.onLeave = (i, o) => {
      const W = this.arms.find(w => w.bits);
      this.launch({ ...W, bits: { ...W.bits, ...o }, show: 1 }, i);
    };
    body.sight = () => this.aim(this.W)?.p;
    this.place();
  }

  tell(k, x) {
    if (!this.quiet) this.on[k]?.(x);
  }

  // 兩邊回到起點
  place() {
    const b = this.me;
    this.S.clear();
    b.tidy();
    b.pos = [0, 0, -FAR];
    b.yaw = 0;
    this.vel = [0, 0];
    this.vy = 0;
    this.gas = 100;
    this.dry = false;
    this.lean = 0;
    this.combo = null;
    this.chase = null;
    this.caught = this.pin = false; // caught 正在被連斬、pin 必殺途中不能動
    this.burst = -9; // 上一個大特效是什麼時候放的
    this.slip = null;
    this.W = null;
    this.def = IDLE;
    this.state = 'free';
    this.open = true;
    this.quickT = 0;
    this.mags.clear();
    this.foe.off = false;
    this.foe.reset([0, 0, 0]);
    this.score = { n: 0, sum: 0, last: 9, W: null, best: this.score.best };
    b.grip = b.info.hold[this.slot[b.form]];
    b.start(IDLE, true);
    this.settle();
  }

  // 先算一次姿勢，這樣一開始就有正確的位置可用
  settle() {
    this.me.tick(0, () => {});
    this.foe.b.tick(0, () => {});
  }

  get arms() {
    return this.me.arms[this.me.form];
  }

  get weapon() {
    return this.arms.find(w => w.slot === this.slot[this.me.form]);
  }

  mag(W) {
    let m = this.mags.get(W.gid);
    if (!m) this.mags.set(W.gid, m = { n: W.ammo, t: 0, cool: 0 });
    return m;
  }

  // 兩台機體的水平距離
  get gap() {
    const a = this.me.pos, b = this.foe.b.pos;
    return Math.hypot(a[0] - b[0], a[2] - b[2]);
  }

  // 面對標靶的方向；標靶不在場就沿用目前的方向
  get bearing() {
    const a = this.me.pos, b = this.foe.b.pos;
    return this.foe.off || !this.lock && this.mode === 'free' ? this.view : Math.atan2(b[0] - a[0], b[2] - a[2]);
  }

  // 這把武器現在瞄準哪裡：鎖定時瞄標靶，否則瞄正前方；ok 是打不打得到
  aim(W) {
    if (!W) return null;
    const far = W.range / GU, foe = this.foe, free = this.mode === 'free', a = this.me.core;
    if (!foe.off && (this.lock || !free)) {
      const p = foe.core, ok = (!free || this.gap <= far) && !foe.safe;
      if (ok || this.gap <= far) return { p, ok };
      const d = norm(sub3(p, a));
      return { p: a.map((v, i) => v + d[i] * far), ok: false };
    }
    const y = this.me.yaw, c = Math.cos(this.tilt), d = [Math.sin(y) * c, Math.sin(this.tilt), Math.cos(y) * c];
    if (!foe.off && !foe.safe) {
      const q = sub3(foe.core, a), s = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
      if (s > 0 && s < far && Math.hypot(...sub3(q, d.map(v => v * s))) < 7) return { p: foe.core, ok: true };
    }
    return { p: this.wall(a, d, far), ok: false };
  }

  // 從 a 往 d 的方向，碰到牆、地板或射程盡頭的位置
  wall(a, d, far) {
    let L = far;
    for (const i of [0, 2]) {
      if (d[i]) L = Math.min(L, ((d[i] > 0 ? HALL : -HALL) - a[i]) / d[i]);
    }
    if (d[1] < 0) L = Math.min(L, -a[1] / d[1]);
    return a.map((v, i) => v + d[i] * L);
  }

  /* ---------- 打出去、打到 ---------- */
  strike(ev) {
    const W = this.W, me = this.me, S = this.S, foe = this.foe;
    if (!W) return;
    const H = me.H, last = ev === me.p.end;
    if (W.kind === 'melee' || W.kind === 'rush') {
      if (!this.reach(W)) return;
      const T = foe.core, k = W.size * .034, no = ev.I.hit ?? W.hit;
      if (Array.isArray(no)) { // 必殺腳本指定的大特效：[編號, 大小, 打得很密時隔幾秒才放一次]
        const s = no[1] / GU;
        if (!no[2] || S.time - this.burst > no[2]) {
          this.burst = S.time;
          S.add(H, no[0], aim(T, sub3(T, me.core), [s, s, s]));
        }
      }
      else if (no) {
        S.add(H, no, () => aim(T, sub3(T, S.eye), [k, k, k * .02]), { follow: 1 }).fast = 4;
      }
      const spark = S.add(H, '0989', aim(T, [0, 0, 1], [.034, .034, .034]));
      if (spark) spark.dim = .9;
      S.shine(T, [1, .85, .6], 1.6);
      const rush = W.kind === 'rush', going = this.caught;
      const end = rush || this.mode === 'show' ? last && this.def.variant !== 'dash' : this.combo?.end;
      this.caught = rush && !end;
      if (W.grab && !going) { // 抓到了，後面的動作接下去
        const [at] = this.spot(W);
        me.gate = 0;
        this.pin = true;
        this.hug = { t: 0, d: foe.b.pos.map((v, i) => v - at[i]) };
        this.roam(W.roam);
      }
      this.land(W, rush ? W.power / W.cuts : W.power, end ? W.last || 1000 : W.down, end, going);
      return;
    }
    const A = this.aim(W), T = A.p;
    if (W.kind === 'beam') {
      this.spend(W);
      this.beams(W, ev, A, { ...W, beam: W.muzzle }, () => this.land(W, W.power, W.down));
    }
    else if (W.kind === 'gun') {
      if (W.ammo && !this.mag(W).n && !this.opt.ammo && this.mode === 'free') return; // 打到一半沒子彈了
      this.spend(W);
      this.spray(W, ev, A, W);
      if (A.ok) this.land(W, W.power, W.down);
    }
    else if (W.kind === 'volley') {
      if (ev.I.launch) return this.lob(W, A);
      const hit = () => A.ok && this.land(W, W.power / W.cuts, 0, last, true), s = W.size / GU;
      let fly = false;
      for (const g of ev.I.fire) {
        if (g.gun) {
          this.spray(W, ev, A, g);
          continue;
        }
        if (!g.shell) {
          this.beams(W, ev, A, { open: .1, ...g });
          continue;
        }
        fly = true; // 實彈飛到了才算打中
        S.small.push(new Shell(S, H, g.shell, me.tip(this.barrels(g, ev)[0])(), () => A.ok ? foe.core : T, W.speed * 60 / GU, (p, d) => {
          S.add(H, W.hit, aim(p, d, [s, s, s]));
          S.shine(p, [1, .75, .45], 2);
          hit();
        }));
      }
      if (!fly) hit();
    }
    else if (W.kind === 'shell') {
      this.spend(W);
      const s = W.size / GU, all = this.barrels(W, ev).map(n => me.tip(n)());
      const mid = [0, 1, 2].map(i => all.reduce((s, a) => s + a[i], 0) / all.length);
      for (const a of all) {
        const off = a.map((v, i) => (v - mid[i]) * .5), go = norm(sub3(T.map((v, i) => v + off[i]), a));
        const end = A.ok ? null : this.wall(a, go, W.range / GU);
        const goal = () => end || foe.core.map((v, i) => v + off[i]);
        S.small.push(new Shell(S, H, W.shell, a, goal, W.speed * 60 / GU, (p, d) => {
          const f = S.add(H, W.hit, aim(p, d, [s, s, s]));
          if (f) f.dim /= all.length;
          S.shine(p, [1, .75, .45], 2 / all.length);
          if (!end && !foe.safe) this.land(W, W.power, W.down);
        }));
      }
    }
    else if (W.kind === 'ray') {
      if (!S.fx.some(f => f.ray && f.on && !f.dead)) {
        const tip = me.tip(W.from[0]);
        const f = S.add(H, W.muzzle, () => {
          const a = tip(), p = this.aim(W).p, D = norm(sub3(p, a)); // 有貫通屬性就一直照到牆邊
          const L = Math.hypot(...sub3(W.pierce ? this.wall(a, D, W.range / GU) : p, a));
          return aim(a, D, [1 / GU, 1 / GU, L / 215]);
        }, { far: 1 });
        f.end = Math.max(...f.def.e.map(e => e.m ? e.life[1] : 0)); // 光柱沒了，旁邊的電光也一起停
        f.light = W.light || [.75, 1, .42]; // 光柱照在地上的顏色
        f.ray = () => {
          const a = tip();
          return [a[0] + Math.sin(me.yaw) * 3, a[1], a[2] + Math.cos(me.yaw) * 3];
        };
      }
      if (!A.ok) return;
      const s = W.size / GU, j = T.map((v, i) => v + (rnd() - .5) * [5, 5, 5][i]);
      S.add(H, W.hit, aim(j, sub3(T, me.core), [s, s, s]));
      S.shine(T, W.light || [.85, 1, .6], 1.8);
      this.land(W, W.power / W.cuts, last ? 1000 : 0, last);
    }
    else if (W.kind === 'ram') { // 整台往前衝撞，前方有一圈衝擊波
      const tip = me.tip(W.from[0]), s = W.size / GU, j = T.map(v => v + (rnd() - .5) * 5), k = 1 / GU;
      S.add(H, W.muzzle, () => aim(tip(), [Math.sin(me.yaw), 0, Math.cos(me.yaw)], [k, k, k]), { far: 1 });
      S.shine(tip(), W.light, 2.2);
      if (!A.ok || this.gap > W.near / GU) return;
      S.add(H, W.hit, aim(j, sub3(T, me.core), [s, s, s]));
      S.shine(T, W.light, 1.8);
      this.land(W, W.power / W.cuts, last ? 1000 : 0, last);
    }
    else if (W.kind === 'toss') {
      const i = W.from.indexOf(this.barrels(W, ev)[0]), ok = A.ok, spot = [...T], s = W.size / GU;
      this.spend(W);
      S.small.push(new Toss(me, W, i, () => ok && !foe.safe ? foe.core : spot, p => {
        if (!ok || foe.safe) return;
        S.add(H, W.hit, aim(p, sub3(p, me.core), [s, s, s]));
        S.shine(p, [1, .75, .45], 2);
        this.land(W, W.power, W.down);
      }));
    }
    else if (W.kind === 'boom') {
      this.spend(W);
      const ok = A.ok, spot = [...T];
      me.throwIt(W, () => ok && !foe.safe ? foe.core : spot, p => {
        if (!ok || foe.safe) return;
        const s = W.size / GU;
        S.add(H, W.hit, aim(p, sub3(p, me.core), [s, s, s]));
        S.shine(p, [1, .75, .45], 2);
        this.land(W, W.power, W.down);
      });
    }
  }

  // 這一下從哪幾個砲口打出去。turn 是輪流打
  barrels(g, ev) {
    if (!g.turn) return g.from;
    return [g.from[this.me.p.cuts.filter(e => e.I === ev.I).indexOf(ev) % g.from.length]];
  }

  // 機關槍的一發，每發都稍微打散
  spray(W, ev, A, g) {
    const { S, me } = this, c = g.light || [1, .8, .45], s = (g.size ?? W.size) / GU, p = A.p.map(v => v + (rnd() - .5) * 6);
    for (const n of this.barrels(g, ev)) {
      const a = me.tip(n)();
      S.bullet(a, p, c);
      S.shine(a, c, .5);
    }
    if (!A.ok) return;
    S.add(me.H, g.hit || W.hit, aim(p, sub3(p, me.core), [s, s, s]));
    S.shine(p, c, .7);
  }

  // g 裡的每個砲口各打一道光束，still 是後座力大，光束不跟著槍口動。打中時每一道呼叫一次 each
  beams(W, ev, A, g, each) {
    const { S, me } = this, { H } = me, T = A.p, tips = this.barrels(g, ev).map(n => me.tip(n));
    const mid = [0, 1, 2].map(i => tips.reduce((s, t) => s + t()[i], 0) / tips.length);
    for (const tip of tips) {
      const a = tip(), Q = T.map((v, i) => v + (a[i] - mid[i]) * (g.open ?? .5)), D = norm(sub3(Q, a)); // 兩管砲各打一邊
      // 有貫通屬性或沒打中的光束會一直飛到牆邊
      const end = A.ok && !W.pierce && !g.pierce ? Q : this.wall(a, D, W.range / GU);
      const c = S.beam(H, g.beam, a, end, g.wide || 1, g.still ? null : tip, ev.I.dim);
      S.shine(a, c, 1.6);
      if (A.ok) {
        const s = (g.size ?? W.size) / GU;
        const f = S.add(H, g.hit || W.hit, aim(Q, D, [s, s, s]));
        if (f) f.dim /= tips.length * Math.max(1, W.size * .7); // 兩道光疊在一起會蓋住標靶
        S.shine(Q, c, 1.8 / tips.length);
        each?.();
      }
    }
  }

  // 放出下一具龍騎兵，停在標靶旁邊自己開火。show：必殺途中放的，威力已經算在必殺裡
  launch(W, i = this.me.seat) {
    const { S, me, foe } = this;
    if (i < 0) return;
    if (!W.show) this.spend(W);
    const A = this.aim(W), see = !foe.off && (A.ok || this.lock), s = W.size / GU;
    const T = A.p.map((v, i) => i === 1 ? Math.max(9, v) : clamp(v, -EDGE, EDGE)), goal = () => see ? foe.core : T;
    const bit = new Bit(me, W, i, goal, () => {
      const tip = () => bit.spot('funnel_01'), a = tip(), g = goal(), D = norm(sub3(g, a)), ok = see && !foe.safe;
      const c = S.beam(me.H, W.muzzle, a, ok && !W.pierce ? g : this.wall(a, D, W.range / GU), W.wide || 1, tip);
      S.shine(a, c, .6);
      if (!ok) return;
      const f = S.add(me.H, W.hit, aim(g, D, [s, s, s]));
      if (f) f.dim *= .45; // 好幾具會同時打中
      S.shine(g, c, 1);
      if (!W.show) this.land(W, W.power, W.down);
    });
    S.small.push(bit);
    me.leave(i, bit);
  }

  // 必殺的第一下：放出一具小模型，打中了後面的動作才接下去
  lob(W, A) {
    const { S, me, foe } = this, end = A.ok ? null : A.p, s = W.size / GU;
    S.small.push(new Shell(S, me.H, W.shell, me.tip(W.from[0])(), () => end || foe.core, W.speed * 60 / GU, (p, d) => {
      S.add(me.H, W.hit, aim(p, d, [s, s, s]));
      S.shine(p, [1, .75, .45], 2);
      if (end || foe.safe) {
        if (this.state === 'act') this.finish();
        return;
      }
      me.gate = 0;
      this.pin = true;
      this.roam(W.roam);
      foe.hurt({ power: 0, down: 0, stagger: 1, from: me.pos });
    }));
  }

  // 必殺動作會離開原地很遠：front 往前、right 往右最少最多到哪裡，up 最高多高。
  // 靠牆時先把兩台一起往場內挪，整段才不會穿牆
  roam([front, right, up]) {
    const { pos: p, yaw } = this.me, sn = Math.sin(yaw), cs = Math.cos(yaw);
    const [x, z] = [[sn, -cs], [cs, sn]].map(([a, b], i) => {
      const all = front.flatMap(f => right.map(r => p[i * 2] + f * a + r * b));
      const lo = Math.min(...all), hi = Math.max(...all);
      return lo < -EDGE ? -EDGE - lo : hi > EDGE ? EDGE - hi : 0;
    });
    this.slip = { t: 0, v: [x, Math.min(0, CEIL + 9 - p[1] - up), z] };
  }

  // 抓到的標靶站在哪裡、面向哪裡：動作裡通常有一個節點專門放標靶，沒有的話就是正前方固定的距離
  spot({ grab }) {
    const { rig, pos: p, yaw } = this.me, M = rig.world, o = rig.ix.get(grab) * 16;
    if (+grab) return [[p[0] + Math.sin(yaw) * grab, p[1], p[2] + Math.cos(yaw) * grab], yaw + Math.PI];
    return [[M[o + 12], M[o + 13], M[o + 14]], Math.atan2(-M[o + 8], -M[o + 10])];
  }

  // 格鬥範圍（資料表：往前、高度、半徑）碰不碰得到標靶
  reach(W) {
    const foe = this.foe;
    if (foe.off || foe.safe) return false;
    if (W.kind === 'rush' && this.caught) return true;
    if (this.mode === 'show') return this.gap < 24;
    const z = W.kind === 'rush' ? [50, 50, 80] : W.zone[2] ? W.zone : [50, 50, 60], me = this.me, p = foe.b.pos;
    const dx = p[0] - me.pos[0] - Math.sin(me.yaw) * z[0] / GU, dz = p[2] - me.pos[2] - Math.cos(me.yaw) * z[0] / GU;
    return Math.hypot(dx, dz) < z[2] / GU + 3 && Math.abs(foe.core[1] - me.core[1]) < z[1] / GU + 9;
  }

  // going：還在同一套必殺裡，連擊數不中斷
  land(W, power, down, fly, going) {
    const s = this.score, foe = this.foe;
    this.S.play(W.sound, foe.b.pos);
    if (s.last > 2.5 && !going) {
      s.n = 0;
      s.sum = 0;
    }
    s.n++;
    s.sum += power;
    s.last = 0;
    s.W = W;
    s.best = Math.max(s.best, s.sum);
    foe.hurt({ power, down, fly, from: this.me.pos, stagger: W.stagger, hold: ['ray', 'ram'].includes(W.kind),
      light: W.kind === 'gun' });
    this.tell('hit', { W, power, p: foe.core });
  }

  // 用掉一發
  spend(W) {
    const m = this.mag(W);
    if (W.ammo && !(this.opt.ammo || this.mode === 'show')) m.n = Math.max(0, m.n - 1);
    m.cool = W.kind === 'gun' ? 0 : W.cool / 60; // 機關槍每一發的間隔已經算在動作裡
  }

  /* ---------- 自由操作 ---------- */
  free(dt) {
    const c = this.cmd, b = this.me;
    for (const k of ['tap', 'change', 'special']) {
      c[k] = Math.max(0, c[k] - dt); // 按鍵先記著一小段時間，動作一收就接上
    }
    for (const W of this.arms) {
      const m = this.mag(W);
      m.cool = Math.max(0, m.cool - dt);
      if (W.ammo && m.n < W.ammo && W.type !== '必殺') {
        m.t += dt * 60;
        if (this.opt.ammo || m.t >= W.reload) {
          m.n = this.opt.ammo ? W.ammo : m.n + 1;
          m.t = 0;
        }
      }
      if (W.bits && b.away.size > W.ammo - m.n && !b.item?.swarm) { // 裝填好一具，翅膀上就回來一具，還在飛的不算
        const all = [...b.away.keys()], i = W.bits.chain ? Math.max(...all) : all.find(i => !b.away.get(i));
        if (i !== undefined && !b.away.get(i)) b.home(i);
      }
    }
    if (b.over || b.gate && b.t >= b.gate && this.W.grab) this.finish(); // 第一下沒抓到，後面就不接了
    if (this.combo && !['atk', 'chase'].includes(this.state)) {
      this.combo.left -= dt;
      if (this.combo.left <= 0) this.combo = null;
    }
    if (this.can) {
      if (c.pick >= 0) {
        this.pick(c.pick);
        c.pick = -1;
      }
      if (c.change) {
        c.change = 0;
        this.change();
      }
      else if (c.special) {
        c.special = 0;
        this.special();
      }
      else if (this.can && (c.tap > 0 || c.fire)) {
        this.attack();
      }
    }
    this.locomotion(dt);
  }

  // 現在可不可以做別的事
  get can() {
    return ['free', 'boost', 'air', 'land', 'guard'].includes(this.state) || this.state === 'atk' && this.open;
  }

  finish() {
    const s = this.state;
    if (s === 'atk' && this.combo) this.combo.left = 20 / 60; // 連段接續時間 20/60 秒
    if (s === 'change') {
      const to = this.me.U.change[this.from].to;
      this.me.setForm(to);
      this.me.grip = this.me.info.hold[this.slot[to]];
      this.tell('form', to);
    }
    if (s === 'act') {
      if (this.W.roam) { // 停在動作最後的位置，在空中就掉下來
        this.me.settle(true);
        this.vy = 0;
      }
      this.W = null;
    }
    if (s === 'rise') {
      this.state = 'air';
      this.vy = 50;
      this.me.start(LOOP('jump_02'));
      return;
    }
    if (s === 'chase' || s === 'boost' || s === 'guard') return;
    this.rest();
  }

  // 回到能自由行動的狀態
  rest() {
    this.open = true;
    this.state = this.me.pos[1] > 0 ? 'air' : 'free';
    if (this.state === 'air') {
      this.me.start(LOOP('jump_02'));
    }
    else {
      this.me.start(IDLE);
    }
  }

  // 按著的方向換成動作名稱
  way(x, z) {
    return Math.abs(z) >= Math.abs(x) * .99 ? z >= 0 ? 'forward' : 'backward' : x > 0 ? 'left' : 'right';
  }

  locomotion(dt) {
    const c = this.cmd, b = this.me, I = b.info, y = b.pos[1], air = y > 0 || this.vy > 0;
    let x = c.x, z = c.z;
    const l = Math.hypot(x, z);
    if (l > 1) {
      x /= l;
      z /= l;
    }
    const face = this.bearing, sn = Math.sin(face), cs = Math.cos(face), run = I.move * RUN, fast = I.dash * BOOST;
    const world = (x, z, v) => [(cs * x + sn * z) * v, (-sn * x + cs * z) * v];
    let want = [0, 0], grip = 11, spend = 0, lean = 0, turn = 12;
    if (this.quickT > 0) this.quickT -= dt;
    if (c.quick) {
      this.quickT = .3;
      this.quickX = c.quick;
      c.quick = 0;
    }
    const can = this.can, quick = this.quickT > 0, dash = quick || c.boost && l > .2;
    if (can && this.state !== 'boost' && dash && !this.dry && this.gas > 4) {
      this.state = 'boost';
      this.combo = null;
      this.open = true;
      b.start(ONCE('boost_' + this.way(quick ? this.quickX : x, quick ? 0 : z) + '_01', { r: 3.12 }));
    }
    else if (can && !air && c.jump && !this.jumped && this.state !== 'boost') {
      this.state = 'rise';
      this.combo = null;
      b.start(ONCE('jump_01', { r: 2.4 }));
    }
    else if (can && !air && c.guard && this.state !== 'guard') {
      this.state = 'guard';
      this.combo = null;
      b.start(ONCE('guard_01'));
    }
    this.jumped = c.jump;
    switch (this.state) {
      case 'free':
      case 'land':
        if (this.state === 'land' && l <= .2 && !b.over) break;
        if (air) {
          this.state = 'air';
          b.start(LOOP('jump_02'));
          break;
        }
        this.state = 'free';
        if (l > .2) {
          const w = this.way(x, z);
          if (b.def.id !== 'run_' + w) {
            b.start({ id: 'run_' + w, variant: 'loop', seq: [P('run_' + w, { r: 1.26, fade: .14 })], loop: true });
          }
          want = world(x, z, run * Math.min(1, l));
          if (w === 'forward') lean = Math.atan2(x, z);
          if (w === 'backward') lean = Math.atan2(-x, -z);
        }
        else if (b.def.id !== 'idle') {
          b.start(IDLE);
        }
        break;
      case 'boost': {
        if (!dash || this.dry || this.gas <= 0) {
          this.state = air ? 'air' : 'land';
          if (this.gas <= 0) this.dry = true;
          b.start(air ? LOOP('jump_02') : ONCE('boost_' + (this.wayB || 'forward') + '_03', { r: 2 }));
          break;
        }
        const [p, q] = quick ? [this.quickX, 0] : [x / (l || 1), z / (l || 1)], w = this.way(p, q);
        if (this.wayB !== w && b.def.loop || b.over) b.start(LOOP('boost_' + w + '_02'));
        this.wayB = w;
        want = world(p, q, fast);
        if (w === 'forward') lean = Math.atan2(p, q);
        if (w === 'backward') lean = Math.atan2(-p, -q);
        spend = I.down;
        grip = 16;
        if (c.jump) this.vy = easeTo(this.vy, 30, 8, dt);
        break;
      }
      case 'guard':
        if (!c.guard && b.def.id !== 'guard_03') {
          b.start(ONCE('guard_03', { r: 2.5 }));
        }
        else if (b.over) {
          if (b.def.id === 'guard_03') {
            this.rest();
          }
          else {
            b.start(LOOP('guard_02'));
          }
        }
        break;
      case 'air':
        want = world(x, z, run * 1.1);
        grip = 3.5;
        break;
      case 'atk':
        if (this.hop) { // 邊跑邊打、邊噴射邊打
          want = world(...this.hop, this.hopFast ? fast : run);
          if (this.hopFast) spend = I.down;
          if (this.open && l <= .2 || this.hopFast && (this.dry || this.gas <= 0)) this.hop = null;
        }
        else if (air) {
          want = world(x, z, run * .7);
          grip = 3.5;
        }
        turn = 26;
        if (this.open && (l > .2 || c.guard) && !this.combo) this.rest();
        break;
      case 'chase':
        want = this.hunt(dt, fast);
        grip = 20;
        turn = 26;
        break;
    }
    // 噴射量
    if (this.state === 'air' && c.jump && !this.dry && this.gas > 0) spend = I.down;
    if (this.opt.gas) {
      this.gas = 100;
      this.dry = false;
    }
    else if (spend) {
      this.gas = Math.max(0, this.gas - spend * dt);
      if (!this.gas) this.dry = true;
    }
    else {
      this.gas = Math.min(100, this.gas + I.up * dt);
      if (this.gas > 25) this.dry = false;
    }
    // 上下
    if (air && this.state !== 'chase') {
      const hover = this.state === 'boost' || this.state === 'act' || this.state === 'change';
      if (this.state === 'air' && c.jump && spend) {
        this.vy = easeTo(this.vy, 34, 7, dt);
      }
      else if (hover && !(c.jump && this.state === 'boost')) {
        this.vy = easeTo(this.vy, 0, 9, dt);
      }
      else if (this.state === 'atk') {
        this.vy = easeTo(this.vy, -5, 9, dt);
      }
      else if (!hover) {
        this.vy = Math.max(-90, this.vy - GRAVITY * dt);
      }
    }
    this.vel[0] = easeTo(this.vel[0], want[0], grip, dt);
    this.vel[1] = easeTo(this.vel[1], want[1], grip, dt);
    this.lean = turnTo(this.lean, lean, 10, dt);
    const steady = this.state === 'free' && l <= .2 && !this.lock;
    if (!steady && !this.pin) b.yaw = turnTo(b.yaw, face + this.lean, turn, dt);
    const S = this.slip, slip = S ? smooth((S.t + dt) / .4) - smooth(S.t / .4) : 0;
    if (S) {
      const q = this.foe.b.pos;
      if (!this.W?.grab) {
        q[0] = clamp(q[0] + S.v[0] * slip, -EDGE, EDGE);
        q[2] = clamp(q[2] + S.v[2] * slip, -EDGE, EDGE);
      }
      b.pos[1] += S.v[1] * slip;
      if ((S.t += dt) > .4) this.slip = null;
    }
    b.tick(dt, push => {
      const p = b.pos;
      if (this.W?.kind === 'ram') push *= this.pace;
      p[0] = clamp(p[0] + (this.vel[0] + Math.sin(b.yaw) * push) * dt + (S ? S.v[0] * slip : 0), -EDGE, EDGE);
      p[2] = clamp(p[2] + (this.vel[1] + Math.cos(b.yaw) * push) * dt + (S ? S.v[2] * slip : 0), -EDGE, EDGE);
      if (p[1] > 0 || this.vy > 0) {
        p[1] = Math.min(CEIL, p[1] + this.vy * dt);
        if (p[1] <= 0) {
          p[1] = 0;
          this.vy = 0;
          if (this.state === 'air') {
            this.state = 'land';
            b.start(ONCE('jump_03', { r: 2 }));
          }
        }
      }
    });
    if (this.state === 'act' && this.W?.kind === 'ray') { // 持續照射的後座力很大，背後就是牆的話不能再退
      const k = b.core, far = EDGE + 9;
      for (const i of [0, 2]) {
        b.pos[i] += clamp(k[i], -far, far) - k[i];
      }
    }
  }

  // i 是第幾格，不是陣列的位置：有些形態中間空一格
  pick(i) {
    const W = this.arms.find(w => w.slot === i);
    if (!W) return;
    if (W.type === '必殺') {
      this.cmd.special = .4;
      return;
    }
    const b = this.me, old = this.weapon;
    if (this.slot[b.form] === i) return;
    this.slot[b.form] = i;
    this.combo = null;
    this.tell('slot', i);
    if (old.hold.join() === W.hold.join()) return;
    if (this.state === 'free' && b.def.id === 'idle' && b.rig.acts.swap01) {
      this.state = 'swap';
      this.open = false;
      b.start({ id: 'swap', variant: W.gid, seq: [P('swap01', { r: 3, fade: .04 })], hold: W.hold });
    }
    else {
      b.grip = W.hold;
      b.hide();
    }
  }

  attack() {
    const W = this.weapon, m = this.mag(W), b = this.me, c = this.cmd;
    if (W.ammo && m.n <= 0 && !(W.kind === 'melee' && this.combo?.W === W && !this.combo.end)) {
      if (c.tap > 0) this.tell('empty', W);
      c.tap = 0;
      return;
    }
    // 還在冷卻，按著的話冷卻完就會打；丟出去的武器要等它回來
    if (m.cool > 0 || b.boom && W.kind === 'boom' || W.toss && b.out.size || W.bits && b.seat < 0) return;
    c.tap = 0;
    this.W = W;
    if (W.kind === 'melee') return this.slash(W);
    const air = b.pos[1] > 0, l = Math.hypot(c.x, c.z), fast = this.state === 'boost', x = l > 1 ? c.x / l : c.x;
    const z = l > 1 ? c.z / l : c.z, w = this.way(x, z), acts = b.rig.acts;
    let clip = W.act + '_stay';
    this.hop = null;
    if (fast) {
      clip = W.act + '_dash_' + (this.wayB || 'forward');
      const [p, q] = l > .2 ? [x / Math.max(l, 1), z / Math.max(l, 1)] : DIR[this.wayB || 'forward'];
      this.hop = [p, q];
    }
    else if (air) {
      clip = W.act + '_jump';
    }
    else if (l > .2) {
      clip = W.act + '_run_' + w;
      this.hop = [x, z];
    }
    this.hopFast = fast;
    if (!acts[clip]) { // 只有站著的動作，就停下來打
      clip = W.act + '_stay';
      this.hop = null;
    }
    this.state = 'atk';
    this.open = false;
    this.combo = null;
    this.lean = 0;
    this.toFar(W);
    b.start({ id: clip, variant: 'g', seq: [P(clip, { r: W.rate, fade: .08 })], W, hold: W.hold });
  }

  toFar(W) {
    if (this.lock && !this.foe.off && this.gap > W.range / GU) this.tell('far', W);
  }

  slash(W) {
    const b = this.me, acts = b.rig.acts, one = !acts[W.act + '_stay01'], d = this.gap; // one：只有一下，不能連段
    const name = n => W.act + (one ? '_stay' : '_stay0' + n), last = n => one || !acts[name(n + 1)];
    const see = this.lock && !this.foe.off && !this.foe.safe;
    this.hop = null;
    let n = 1;
    if (this.combo?.W === W && !this.combo.end) n = this.combo.n + 1;
    if (n === 1) {
      this.spendCombo(W);
      const high = Math.abs(this.foe.b.pos[1] - b.pos[1]) > 12;
      if (see && d <= W.range / GU && (d > 19 || high || this.state === 'boost')) {
        const own = acts[W.act + '_dash01'], pre = own ? W.act + '_dash0' : 'boost_forward_0';
        this.state = 'chase';
        this.open = false;
        this.combo = null;
        this.chase = { W, t: 0, r: own ? W.rate : 1, loop: pre + '2', then: hit => own && hit ? this.cut(W, W.act + '_dash03', 0, false) :
            this.cut(W, name(1), 1, last(1)) };
        b.start({ id: pre + '1', variant: 'c', seq: [P(pre + '1', { r: own ? W.rate : 3.12, trail: W.trail })],
            hold: W.hold });
        return;
      }
      if (see && d > W.range / GU) this.toFar(W);
    }
    this.cut(W, name(n), n, last(n));
  }

  // 有次數限制的格鬥武器，一套連段算一次
  spendCombo(W) {
    if (W.ammo && !this.opt.ammo) this.mag(W).n--;
  }

  cut(W, clip, n, end) {
    const b = this.me;
    this.state = 'atk';
    this.open = false;
    this.W = W;
    this.combo = { W, n, end, left: 9 };
    this.lean = 0;
    b.start({ id: clip, variant: 'm', seq: [P(clip, { r: W.rate, fade: .06, trail: W.trail })], W, hold: W.hold });
  }

  // 衝向標靶，碰得到或追太久就出刀
  hunt(dt, fast) {
    const k = this.chase, b = this.me, foe = this.foe;
    k.t += dt;
    if (b.over) b.start({ id: k.loop, variant: 'c', seq: [P(k.loop, { r: k.r, trail: k.trail ?? k.W.trail, fade: .05 })],
        loop: true });
    const a = b.pos, p = foe.b.pos, dx = p[0] - a[0], dz = p[2] - a[2], d = Math.hypot(dx, dz);
    const near = d < NEAR + 4 && Math.abs(p[1] - a[1]) < 6;
    if (near || foe.safe || k.t > k.W.range / GU / fast + .35) {
      this.chase = null;
      this.vy = 0;
      if (near) k.then(true);
      else k.miss ? k.miss() : k.then(false);
      return near ? [dx / d * 22, dz / d * 22] : [0, 0];
    }
    this.vy = clamp((p[1] - a[1]) / Math.max(.05, (d - NEAR) / fast), -fast, fast);
    if (a[1] <= 0 && this.vy < 0) this.vy = 0;
    const v = Math.min(fast, Math.max(24, (d - NEAR) * 14));
    return [dx / d * v, dz / d * v];
  }

  special() {
    const b = this.me, W = this.arms.find(w => w.type === '必殺');
    if (!W) return;
    const seq = W.v.stay[1], play = list => {
      this.state = 'act';
      this.open = false;
      this.W = W;
      b.start({ id: W.gid, variant: 'x' + list.length, seq: list, W, hold: W.hold, special: true });
      if (W.roam) b.gate = b.p.items[0].t1; // 停在第一段，打中了才往下接
      if (W.kind === 'ram') { // 會衝很遠，前方不夠長就衝慢一點，剛好停在牆邊
        const D = [Math.sin(this.bearing), 0, Math.cos(this.bearing)], a = [...b.pos];
        const room = Math.hypot(...sub3(this.wall(a, D, 1e4), a)) - (HALL - EDGE) - NEAR;
        this.pace = clamp(room / b.p.at(b.p.dur)[2], .15, 1);
      }
    };
    this.combo = null;
    this.hop = null;
    this.lean = 0;
    this.toFar(W);
    if (W.kind !== 'rush') return play(seq);
    // 先衝到標靶面前，碰到了才接後面的連斬
    const go = seq.filter(it => /_dash0[12]$/.test(it.c)), rest = seq.filter(it => !go.includes(it));
    this.state = 'chase';
    this.open = false;
    this.W = W;
    this.chase = { W, t: 0, r: 1, trail: 1, loop: go[1].c, then: () => play(rest), miss: () => play(rest.slice(0, 1)) };
    b.start({ id: go[0].c, variant: 'c', seq: [{ ...go[0], v: undefined }], W, hold: W.hold, special: true });
  }

  change() {
    const b = this.me, C = b.U.change?.[b.form];
    if (!C) return;
    this.from = b.form;
    this.state = 'change';
    this.open = false;
    this.combo = null;
    this.W = null;
    b.recall();
    if (b.form !== C.rig) b.setForm(C.rig);
    b.start({ id: 'change', variant: C.to, seq: C.seq, hold: b.info.hold[0] });
  }

  /* ---------- 招式分解：照時間表走，可以倒帶 ---------- */
  show(def) {
    const b = this.me, W = def.W;
    this.S.clear();
    b.tidy();
    if (def.form && def.form !== b.form) b.setForm(def.form);
    seed = 20451;
    this.def = def;
    this.W = W || null;
    this.chase = null;
    this.combo = null;
    this.caught = this.pin = false;
    this.vy = 0;
    this.state = 'show';
    b.pos = [0, 0, 0];
    b.yaw = 0;
    b.grip = def.hold || b.info.hold[0];
    b.start(def, true);
    const h = b.p.shots[0], far = b.p.at(b.p.dur)[2];
    this.back = W && far > EDGE - FAR ? far / -2 : 0; // 會衝很遠的招式往後退一點再開始，才不會衝出牆外
    b.pos[2] = this.back;
    const z = this.back + (h === undefined ? 0 : b.p.at(h)[2]);
    this.foe.off = !W;
    this.foe.reset([0, 0, z + (W && (W.kind === 'melee' || W.kind === 'rush') ? NEAR : FAR)]);
    this.score.n = this.score.sum = 0;
    this.score.last = 9;
    this.settle();
  }

  rewind(def, t) {
    this.quiet = this.S.mute = true;
    this.show(def);
    this.me.fx = this.me.fx.filter(f => f.on); // 上一招還沒散掉的火光不要留在畫面上
    const T = clamp(t, 0, this.me.p.dur - 1e-4);
    while (this.me.t < T - 1e-5) {
      this.step(Math.min(1 / 60, T - this.me.t));
    }
    this.quiet = this.S.mute = false;
  }

  follow(dt) {
    const b = this.me;
    if (this.state !== 'show') {
      const up = b.pos[1];
      b.tick(dt, () => {
        if (!up) return;
        this.vy -= GRAVITY * dt;
        b.pos[1] = Math.max(0, up + this.vy * dt);
      });
      if (up && !b.pos[1]) { // 必殺打完人在空中，掉下來落地
        b.start(ONCE('jump_03', { r: 2 }));
      }
      else if (b.over) {
        b.start(IDLE);
      }
      return;
    }
    b.tick(dt, () => {
      b.pos = b.p.at(b.t);
      b.pos[2] += this.back;
    });
    if (b.over) {
      const def = this.def;
      this.state = 'rest';
      this.def = IDLE;
      b.pos[1] = 0;
      if (def.next && def.next !== b.form) b.setForm(def.next);
      if (def.W?.kind === 'volley') b.tidy(); // 必殺途中放出去的龍騎兵收回來
      if (def.W?.roam) b.settle(true);
      b.start(b.pos[1] ? LOOP('jump_02') : IDLE);
      this.tell('done', def);
    }
  }

  /* ---------- 每一步 ---------- */
  // 站太近會互相推開：先推標靶，標靶靠牆就換玩家退
  part(dt) {
    const a = this.me.pos, foe = this.foe, b = foe.b.pos;
    if (this.pin && this.state !== 'act' && this.state !== 'show') this.pin = this.caught = false;
    if (this.caught && this.W.grab) {
      const [at, yaw] = this.spot(this.W);
      const { d } = this.hug, w = 1 - smooth(Math.min(1, (this.hug.t += dt) / .25));
      for (let i = 0; i < 3; i++) {
        b[i] = at[i] + d[i] * w;
      }
      foe.b.yaw = turnTo(foe.b.yaw, yaw, 25, dt);
      foe.vy = 0;
      return;
    }
    if (this.pin) return;
    if (this.caught) {
      const y = this.me.yaw, w = 1 - Math.exp(-14 * dt);
      b[0] = clamp(b[0] + (a[0] + Math.sin(y) * NEAR - b[0]) * w, -EDGE, EDGE);
      b[2] = clamp(b[2] + (a[2] + Math.cos(y) * NEAR - b[2]) * w, -EDGE, EDGE);
      if (this.state !== 'act' && this.state !== 'show') this.caught = false;
      return;
    }
    const shove = this.me.def.W?.shove; // 飛踢：倒地的標靶也一起推走
    if (foe.off || foe.safe && this.state !== 'free' && !shove || Math.abs(a[1] - b[1]) > 14) return;
    let dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz);
    if (d >= TOUCH) return;
    if (d < .01) {
      dx = Math.sin(this.me.yaw);
      dz = Math.cos(this.me.yaw);
      d = 1;
    }
    const k = (TOUCH - Math.hypot(b[0] - a[0], b[2] - a[2])) / d;
    b[0] = clamp(b[0] + dx * k, -EDGE, EDGE);
    b[2] = clamp(b[2] + dz * k, -EDGE, EDGE);
    if (foe.safe && !shove) { // 倒地的標靶推不動，換玩家停下來
      b[0] -= dx * k;
      b[2] -= dz * k;
    }
    if (this.mode === 'free') {
      const e = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (e < TOUCH - .1) {
        a[0] -= dx / d * (TOUCH - e);
        a[2] -= dz / d * (TOUCH - e);
      }
    }
  }

  step(dt) {
    const h = this.me.fine ? 1 / 240 : 1 / 60, n = Math.max(1, Math.ceil(dt / h - 1e-6)), k = dt / n;
    for (let i = 0; i < n; i++) {
      this.S.step(k);
      if (this.mode === 'free') {
        this.free(k);
      }
      else {
        this.follow(k);
      }
      this.foe.step(k);
      this.part(k);
      this.score.last += k;
    }
  }

  paint(P) {
    this.me.paint(P);
    if (!this.foe.off && !this.hide) this.foe.b.paint(P);
    this.S.paint(P);
  }

  get bodies() {
    return this.foe.off || this.hide ? [this.me] : [this.me, this.foe.b];
  }
}
