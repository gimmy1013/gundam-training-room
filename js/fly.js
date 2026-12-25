/* ---------- 自己會飛的小模型 ----------
   實彈從砲口直直飛到目標；迴旋鏢飛出去繞一圈回到手上；龍騎兵從翅膀上出發，停在標靶旁邊開幾槍，打完就消失。
   它們各有自己的骨架和特效，放在場地（Stage）裡，不屬於機體。模型在資料檔的 props。 */
class Small {
  constructor(S, H, no) {
    this.S = S;
    this.H = H;
    this.store = (H.spare ||= {})[no] ||= []; // 用完的骨架留著下次用，顯示卡裡的資料就不用重做
    const r = this.rig = this.store.pop() || new Rig(H, no);
    r.solve(Fx.ID);
    this.rest = r.world.slice(); // 零件彼此不會動，算一次就好
    this.root = new Float32Array(16);
    this.fx = [];
    this.dead = false;
  }

  // 放到 p、朝 f、上方是 u、放大 k 倍
  put(p, f, u, k = 1) {
    const x = norm(cross(u, f)), y = cross(f, x);
    this.p = p;
    this.root.set([...x.map(v => v * k), 0, ...y.map(v => v * k), 0, ...f.map(v => v * k), 0, ...p, 1]);
    this.rig.solve(this.root);
  }

  // 節點 n 現在的位置和方向
  node(n, L = Fx.ID) {
    const M = mul(new Float32Array(16), this.root, this.rest, 0, n * 16);
    return mul(M, M, L);
  }

  spot(name) {
    return at(this.node(this.rig.ix.get(name)), 0, 0, 0);
  }

  // 動作檔裡的特效
  light(e) {
    const n = this.rig.byId.get(e[4]);
    if (n === undefined) return;
    const L = local(e), f = this.S.add(this.H, e[3], () => this.node(n, L));
    if (f) this.fx.push(f);
  }

  lights(name) {
    for (const e of this.rig.acts[name]?.e || []) {
      if (e[1] === 'f') this.light(e);
    }
  }

  free() {
    for (const f of this.fx) {
      f.stop();
    }
    this.store.push(this.rig);
  }

  paint() {}
}

/* ---------- 實彈 ---------- */
class Shell extends Small {
  // a 砲口、goal() 目標現在的位置、v 每秒飛多遠、hit(位置, 方向) 飛到了
  constructor(S, H, no, a, goal, v, hit) {
    super(S, H, no);
    this.goal = goal;
    this.v = v;
    this.hit = hit;
    this.go(a);
    this.lights('_global');
  }

  go(p) {
    this.f = norm(sub3(this.goal(), p));
    this.put(p, this.f, Math.abs(this.f[1]) > .99 ? [0, 0, 1] : [0, 1, 0]);
  }

  step(dt) {
    const g = this.goal(), L = Math.hypot(...sub3(g, this.p)), d = this.v * dt;
    if (L <= d) {
      this.dead = true;
      this.hit(g, this.f);
    }
    else {
      this.go(this.p.map((v, i) => v + (g[i] - v) * d / L));
    }
  }
}

/* ---------- 迴旋鏢：丟出去打中目標，再繞回來，手上那一支先收起來 ---------- */
class Toss extends Small {
  // me 誰丟的、W 武器、i 第幾支、goal() 目標現在的位置、hit(位置) 飛到了
  constructor(me, W, i, goal, hit) {
    const B = W.toss;
    super(me.S, me.H, B.model);
    const hand = this.hand = () => me.node(W.from[i]), a = hand(), g = goal(), y = me.yaw;
    const L = Math.hypot(g[0] - a[0], g[2] - a[2]), left = (a[0] - me.pos[0]) * Math.cos(y) - (a[2] - me.pos[2]) * Math.sin(y);
    Object.assign(this, { me, B, goal, hit, a, t: 0, pts: [], done: false });
    this.go = Math.max(.4, L * GU / (W.speed * 60)); // 資料表的速度：每 1/60 秒飛多少
    this.all = this.go * 2.38;
    this.side = (left < 0 ? -9 : 9) * clamp(L / 60, .4, 2.4); // 左手丟的往左繞
    this.dir = norm([g[0] - a[0], 0, g[2] - a[2]]);
    this.part = me.rig.ix.get(B.parts[i]);
    me.out.set(this.part, this);
    me.rig.hidden.add(this.part);
    this.turn(a);
    this.lights('_global');
  }

  // 平平地轉，中心在 p
  turn(p) {
    const q = -this.t * TAU * 3.4, c = Math.cos(q), s = Math.sin(q), [x, y, z] = this.B.pivot;
    this.put([p[0] - c * x - s * z, p[1] - y, p[2] + s * x - c * z], [s, 0, c], [0, 1, 0]);
    this.p = p;
  }

  step(dt) {
    const { S, B } = this, u = (this.t += dt) / this.all, k = this.go / this.all;
    if (u >= 1) {
      this.dead = true;
      return;
    }
    if (!this.done) this.b = this.goal();
    const s = u < k ? 1 - Math.pow(1 - u / k, 1.7) : 1 - Math.pow((u - k) / (1 - k), 1.5);
    const home = u < k ? this.a : this.hand(), w = Math.sin(u * TAU) * this.side;
    this.turn([mix(home[0], this.b[0], s) + this.dir[2] * w, mix(home[1], this.b[1], s) + Math.sin(u * Math.PI) * 1.5,
      mix(home[2], this.b[2], s) - this.dir[0] * w]);
    this.pts.unshift({ a: this.p, b: at(this.root, ...B.tip), t: S.time, g: 1 });
    if (this.pts.length > 40) this.pts.length = 40;
    if (!this.done && u >= k) {
      this.done = true;
      this.hit(this.b);
    }
  }

  free() {
    super.free();
    if (this.me.out.get(this.part) === this) this.me.regain(this.part);
  }

  paint(P) {
    P.trail({ pts: this.pts, life: .16, fade: .8 }, this.B.trail, this.S.time, .55);
  }
}

/* ---------- 龍騎兵 ---------- */
const RING = [[.7, .5], [-.7, .75], [1.7, .2], [-1.7, .35], [2.7, .65], [-2.7, .1]]; // 各自停在標靶的哪一邊、多高

class Bit extends Small {
  // me 從哪台機體出發、W 武器、i 第幾具、goal() 標靶現在的位置、fire(這一具) 開火
  constructor(me, W, i, goal, fire) {
    const B = W.bits, [no, part, q, p] = B.seat[i];
    super(me.S, me.H, no);
    Object.assign(this, { me, B, i, goal, fire, t: 0, n: 0, tails: { tale_01: [], tale_02: [] } });
    const M = mul(new Float32Array(16), me.rig.world, TRS([1, 1, 1], q, p), me.rig.ix.get(part.toLowerCase()) * 16);
    this.f = [M[8], M[9], M[10]];
    this.u = [M[4], M[5], M[6]];
    this.a = [M[12], M[13], M[14]];
    this.c = goal();
    this.turn = Math.atan2(this.a[0] - this.c[0], this.a[2] - this.c[2]);
    this.out = this.a.map((v, k) => v + this.f[k] * 15 + [0, 7, 0][k]); // 先順著翅膀的方向彈出去
    this.go = .5 + Math.hypot(...sub3(this.c, this.a)) / (W.speed * 60 / GU); // 飛多久
    this.put(this.a, this.f, this.u);
    this.lights('_global');
    this.burst(B.on);
  }

  burst([no, size]) {
    const s = size / GU;
    this.S.add(this.H, no, aim(this.p, this.f, [s, s, s]));
  }

  // 第 n 槍要停的位置，相對於標靶
  side(n) {
    const [a, h] = RING[(this.i + n * 2) % RING.length], y = this.turn + a, r = this.B.near / GU;
    return [Math.sin(y) * Math.cos(h) * r, Math.sin(h) * r, Math.cos(y) * Math.cos(h) * r];
  }

  // 開火動作的第 f 格是出發後第幾秒
  when(n, f) {
    return this.go + this.B.wait + n * this.B.every + f / 30;
  }

  step(dt) {
    const { B, S } = this, k = dt / 3, E = this.rig.acts.funnel_atk.e, last = E.find(e => e[1] === 'h' && e[2] === 1)[0];
    for (let i = 0; i < 3; i++) { // 走細一點，拖尾的弧線才會圓
      const t = this.t += k, g = this.goal(), n = Math.min(this.n, B.shots - 1);
      this.c = this.c.map((v, j) => easeTo(v, g[j], 10, k));
      const w = smooth((t - this.when(n - 1, last) - .1) / .6), p0 = this.side(Math.max(0, n - 1)), p1 = this.side(n);
      const r = Math.hypot(...p1), d = norm(p0.map((v, j) => mix(v, p1[j], n ? w : 1)));
      const b = this.c.map((v, j) => v + d[j] * r), u = smooth(t / this.go);
      const far = b.map((v, j) => v + d[j] * 14); // 從外側繞進來
      const p = [this.a, this.out, far, b].reduce((s, q, j) => {
        const m = [1, 3, 3, 1][j] * (1 - u) ** (3 - j) * u ** j;
        return s.map((v, c) => v + q[c] * m);
      }, [0, 0, 0]);
      p[1] = Math.max(2, p[1] + Math.sin(t * 5 + this.i * 2) * .3 * u);
      const go = norm(sub3(p, this.p)), to = u > .6 ? norm(sub3(this.c, p)) : Math.hypot(...go) ? go : this.f;
      this.f = norm(this.f.map((v, j) => easeTo(v, to[j], 12, k)));
      this.u = norm(this.u.map((v, j) => easeTo(v, j === 1 ? 1 : 0, 5, k)));
      this.put(p, this.f, this.u, mix(1, B.scale, Math.min(1, t / .3)));
      for (const name in this.tails) {
        const T = this.tails[name];
        T.unshift({ p: this.spot(name), t: S.time - dt + k * (i + 1) });
        while (S.time - T[T.length - 1].t > Bit.life) {
          T.pop();
        }
      }
    }
    if (this.n < B.shots) {
      for (const e of E) {
        const at = this.when(this.n, e[0]);
        if (at <= this.t - dt || at > this.t) continue;
        if (e[1] === 's') S.play(e[2], this.p);
        if (e[1] === 'f') this.light(e);
        if (e[1] === 'h' && e[2] === 1) this.shot = true;
      }
      if (this.shot) {
        this.shot = false;
        this.n++;
        this.fire(this);
      }
    }
    else if (this.t > this.when(this.n - 1, last) + .35) {
      this.quit();
    }
  }

  quit() {
    this.dead = true;
    this.burst(this.B.off);
    if (this.me.away.get(this.i) === this) this.me.away.set(this.i, null);
  }

  paint(P) {
    for (const name in this.tails) {
      P.tail(this.tails[name], this.B.trail, this.B.width / GU, Bit.life, this.S.time);
    }
  }
}

Bit.life = .22;
