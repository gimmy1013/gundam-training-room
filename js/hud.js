/* ---------- 自由操作：鍵盤、滑鼠、觸控 ---------- */
const WAYS = { KeyW: 'z1', ArrowUp: 'z1', KeyS: 'z-1', ArrowDown: 'z-1', KeyA: 'x1', ArrowLeft: 'x1', KeyD: 'x-1',
    ArrowRight: 'x-1' };

const input = {
  keys: new Set(), pads: new Set(), stick: null, fire: false, dash: false, two: { w: '', t: 0 },

  clear() {
    this.keys.clear();
    this.pads.clear();
    this.stick = null;
    this.fire = this.dash = false;
    drag.clear();
    if (app.room) Object.assign(app.room.cmd, { tap: 0, quick: 0, pick: -1, special: 0, change: 0 });
  },

  tap() {
    if (app.room) app.room.cmd.tap = .25;
  },

  key(e, down) {
    const k = e.code, c = app.room?.cmd;
    if (!down) {
      this.keys.delete(k);
      return;
    }
    if (e.target.closest?.('button') && (k === 'Space' || k === 'Enter')) return; // 用鍵盤按按鈕
    if (WAYS[k] || k === 'Space') e.preventDefault();
    if (e.repeat) return;
    document.body.classList.remove('touch-on');
    this.keys.add(k);
    if (WAYS[k]) { // 同方向連按兩下是噴射，按住就一直噴
      const now = performance.now(), w = WAYS[k];
      if (this.two.w === w && now - this.two.t < 300) this.dash = true;
      this.two = { w, t: now };
      return;
    }
    const n = /^(?:Digit|Numpad)(\d)$/.exec(k)?.[1];
    if (n === '0') {
      hud.spot();
    }
    else if (n && c && app.room.arms.some(w => w.slot === n - 1)) {
      c.pick = n - 1;
    }
    else if (k === 'KeyJ') {
      this.tap();
    }
    else if (k === 'KeyQ' || k === 'KeyE') {
      c.quick = k === 'KeyQ' ? 1 : -1;
    }
    else if (k === 'KeyR') {
      c.change = .4;
    }
    else if (k === 'KeyT') {
      hud.lock();
    }
    else if (k === 'KeyH') {
      hud.help();
    }
    else if (k === 'KeyM') {
      startShow();
    }
  },

  // 每一格把按著的鍵換成指令
  poll(c) {
    const on = (...a) => a.some(k => this.keys.has(k)) ? 1 : 0, { pads, stick } = this;
    let x = on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight'), z = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
    if (stick) [x, z] = stick;
    if (!x && !z || app.room.dry) this.dash = false;
    if (pads.has('boost') && !x && !z) z = 1;
    c.x = x;
    c.z = z;
    c.boost = this.dash || pads.has('boost');
    c.jump = this.keys.has('Space') || pads.has('jump');
    c.guard = this.keys.has('KeyF') || pads.has('guard');
    const now = performance.now(); // 滑鼠按著不動就連續攻擊
    const hold = app.mode === 'free' && [...drag.values()].some(a => a.mouse && a.go < 5 && now - a.t > 260);
    c.fire = this.fire || hold || this.keys.has('KeyJ') || pads.has('fire');
  }
};

/* ---------- 自由操作：畫面上的資訊 ---------- */
const hud = {
  pops: [], was: new Map(), lag: 1, noteT: 0,

  // 內容有變才寫進網頁
  put(e, k, v) {
    let m = this.was.get(e);
    if (!m) this.was.set(e, m = {});
    if (m[k] === v) return;
    m[k] = v;
    if (k === 'text') {
      e.textContent = v;
    }
    else if (k === 'hidden') {
      e.hidden = v;
    }
    else if (k[0] === '.') {
      e.classList.toggle(k.slice(1), v);
    }
    else {
      e.style.setProperty(k, v);
    }
  },

  start() {
    const box = $('#setup'), gear = $('#gear');
    const open = this.open = on => {
      box.hidden = !on;
      gear.setAttribute('aria-expanded', on);
    };
    gear.addEventListener('click', () => open(box.hidden));
    cv.addEventListener('pointerdown', () => open(false));
    const group = (id, fn) => {
      const all = $$(id + ' button');
      for (const b of all) {
        b.addEventListener('click', () => {
          fn(b.dataset);
          for (const o of all) {
            press(o, o === b);
          }
        });
      }
    };
    group('#act', d => app.room.foe.act = d.a);
    group('#slow', d => app.slow = +d.s);
    for (const b of $$('.sw[data-o]')) {
      b.addEventListener('click', () => {
        const o = app.room.opt, k = b.dataset.o;
        o[k] = !o[k];
        press(b, o[k]);
      });
    }
    $('#spot').addEventListener('click', () => {
      this.spot();
      open(false);
    });
    $('#help').addEventListener('click', () => this.help());
    let keys = true;
    try {
      keys = localStorage.getItem('keys') !== '0';
    }
    catch { }
    this.help(keys);
    const m = $('#mouse');
    m.addEventListener('click', async () => {
      if (document.pointerLockElement) return document.exitPointerLock();
      open(false);
      try {
        await cv.requestPointerLock();
      }
      catch {
        this.note('這裡沒辦法鎖住滑鼠，請用拖曳轉視角');
      }
    });
    document.addEventListener('pointerlockchange', () => {
      const on = document.pointerLockElement === cv;
      press(m, on);
      input.fire = false;
      drag.clear();
      if (on) this.note('移動滑鼠轉視角，左鍵攻擊，Esc 離開');
    });
    this.touch();
  },

  touch() {
    const B = document.body.classList;
    if (matchMedia('(pointer: coarse)').matches) B.add('touch-on');
    addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') B.add('touch-on');
    }, true);
    for (const b of $$('.pads button')) {
      const k = b.dataset.do, act = () => {
        if (k === 'fire') input.tap();
        if (k === 'change') app.room.cmd.change = .4;
      };
      const up = () => {
        input.pads.delete(k);
        b.classList.remove('down');
      };
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        input.pads.add(k);
        b.classList.add('down');
        act();
      });
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('click', e => e.detail || act()); // 用鍵盤或輔助工具按
    }
    const s = $('#stick'), dot = s.firstElementChild;
    const move = e => {
      const r = s.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / (R * .72), y = (e.clientY - r.top - R) / (R * .72);
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      dot.style.transform = `translate(${x * R * .5}px, ${y * R * .5}px)`;
      input.stick = l < .2 ? [0, 0] : [-x, -y];
    };
    let id = null;
    s.addEventListener('pointerdown', e => {
      e.preventDefault();
      id = e.pointerId;
      s.setPointerCapture(id);
      move(e);
    });
    s.addEventListener('pointermove', e => e.pointerId === id && move(e));
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      s.addEventListener(k, () => {
        id = null;
        input.stick = null;
        dot.style.transform = '';
      });
    }
    s.addEventListener('contextmenu', e => e.preventDefault());
  },

  // 把機房發生的事接到畫面上
  join(u) {
    Object.assign(u.room.on, {
      hit: h => app.mode === 'free' && this.pop(h),
      empty: W => this.note(W.name + '用完了，裝填中'),
      far: W => this.note('太遠了，' + W.short + '的射程是 ' + num(W.range)),
      revive: () => this.note('標靶被擊破，已經換上新的'),
      form: () => this.slots()
    });
    for (const b of $$('.sw[data-o]')) {
      press(b, u.room.opt[b.dataset.o]);
    }
    for (const b of $$('#act button')) {
      press(b, b.dataset.a === u.room.foe.act);
    }
    $('#foe').textContent = u.room.foe.b.U.name;
    for (const e of $$('.pads [data-do="change"], [data-need="change"]')) { // 有的機體不會變形
      e.hidden = !u.U.change;
    }
  },

  fresh() {
    this.lag = 1;
    for (const p of this.pops) {
      p.e.remove();
    }
    this.pops = [];
    this.note('');
    this.slots();
    this.update(0);
  },

  slots() {
    const L = $('#arms'), R = app.room;
    L.replaceChildren();
    this.arms = R.arms.map(W => {
      const li = el('li'), b = el('button', 'arm' + (W.type === '必殺' ? ' sp' : ''));
      const n = el('span', 'cnt num'), bar = el('i');
      b.type = 'button';
      b.title = W.name + '　威力 ' + num(W.power) + '　射程 ' + num(W.range);
      b.append(el('span', 'no', W.slot + 1), el('b', '', W.short || W.name), n, bar);
      b.addEventListener('click', () => {
        R.cmd.pick = W.slot;
      });
      li.append(b);
      L.append(li);
      return { W, b, n, bar };
    });
  },

  note(t) {
    this.noteT = 2.2;
    this.put($('#note'), 'text', t);
  },

  spot() {
    const { room } = app;
    room.place();
    Object.assign(fol, { yaw: Math.PI, off: 0 });
    viewFree(0, true);
    this.lag = 1;
  },

  lock() {
    const R = app.room;
    R.lock = !R.lock;
    fol.yaw = wrap(fol.yaw + fol.off);
    fol.off = 0;
    this.note(R.lock ? '已鎖定標靶' : '已取消鎖定，機體會朝鏡頭的方向');
  },

  help(on = $('#keys').hidden) {
    $('#keys').hidden = !on;
    press($('#help'), on);
    try {
      localStorage.setItem('keys', on ? '1' : '0');
    }
    catch { }
  },

  pop({ W, power, p }) {
    const e = el('span', 'pop num' + (W.type === '必殺' ? ' sp' : ''), num(power));
    $('#pops').append(e);
    this.pops.push({ e, t: 0, p: [...p], x: (Math.random() - .5) * 56, y: Math.random() * 20 });
    if (this.pops.length > 24) this.pops.shift().e.remove();
  },

  update(real) {
    const R = app.room, { foe } = R, W = R.weapon, put = (...a) => this.put(...a), wide = cam.w > .35; // 必殺特寫時收起準星
    // 標靶
    const k = foe.hp / foe.max;
    this.lag = k > this.lag ? k : Math.max(k, this.lag - real * .55);
    put($('#foeBar'), 'transform', `scaleX(${k.toFixed(4)})`);
    put($('#foeLag'), 'transform', `scaleX(${this.lag.toFixed(4)})`);
    put($('#foeHp'), 'text', num(foe.hp) + ' / ' + num(foe.max));
    put($('#foeSay'), 'text', foe.state === 'down' ? '倒地中，打不到' : foe.state === 'lose' ? '擊破' : '');
    // 準星
    const q = !wide && !foe.off ? project(foe.core) : null, M = $('#mark');
    const seen = q && q[0] > -40 && q[0] < cv.clientWidth + 40 && q[1] > -40 && q[1] < cv.clientHeight + 40;
    put(M, 'hidden', !seen);
    if (seen) {
      const s = clamp(21 / SC.K[1] / q[2] * cv.clientHeight / 2, 30, 260), far = R.gap > W.range / GU;
      M.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`;
      put(M, '--s', Math.round(s) + 'px');
      put(M, '.out', far || foe.safe);
      put(M, '.free', !R.lock);
      put($('#dist'), 'text', num(R.gap * GU) + (far ? '　太遠' : ''));
    }
    // 武裝
    this.arms.forEach(a => {
      const { W } = a, m = R.mag(W), sp = W.type === '必殺', all = !W.ammo || sp;
      const load = m.cool > 0 && W.cool ? 1 - m.cool / (W.cool / 60) : !all && m.n < W.ammo ? m.t / W.reload : 1;
      put(a.b, '.on', sp ? R.W === W && ['act', 'chase'].includes(R.state) : W === R.weapon);
      put(a.b, '.empty', !all && m.n <= 0);
      put(a.n, 'text', all ? '' : R.opt.ammo ? '∞' : m.n + ' / ' + W.ammo);
      put(a.bar, 'transform', `scaleX(${clamp(load, 0, 1).toFixed(3)})`);
      put(a.b, '.fill', load < 1);
    });
    put($('#gas'), 'transform', `scaleX(${(R.gas / 100).toFixed(3)})`);
    put($('#gas'), '.dry', R.dry);
    // 連擊
    const s = R.score;
    put($('#score'), 'hidden', !s.n || s.last > 2.5 && !R.caught);
    if (s.n) {
      put($('#hits'), 'text', s.n);
      put($('#sum'), 'text', num(s.sum));
      put($('#by'), 'text', s.W?.name || '');
    }
    // 飄起來的數字
    for (let i = this.pops.length; i--;) {
      const p = this.pops[i], q = project(p.p);
      p.t += real * Math.max(.5, app.slow);
      if (p.t > .95 || !q) {
        p.e.remove();
        this.pops.splice(i, 1);
        continue;
      }
      const u = p.t / .95, up = 1 - (1 - u) * (1 - u);
      p.e.style.transform = `translate(-50%, -50%) translate(${(q[0] + p.x).toFixed(1)}px, ${(q[1] - 26 - p.y - up * 54).toFixed(1)}px)`;
      p.e.style.opacity = u < .65 ? 1 : (1 - u) / .35;
    }
    this.noteT -= real;
    if (this.noteT <= 0) put($('#note'), 'text', '');
  }
};
