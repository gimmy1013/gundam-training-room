/* ---------- 招式分解：選招、時間軸、慢動作、逐格 ---------- */
const show = {
  form: 'A', dur: 1, shown: '', scrub: false, defs: new Map(),

  start() {
    $('#play').addEventListener('click', () => {
      const R = app.room;
      if (!app.play && app.cur && R.state === 'show' && R.me.t >= this.dur - 2e-3) return this.run(app.cur);
      this.go(!app.play);
    });
    $('#again').addEventListener('click', () => this.again());
    $('#stand').addEventListener('click', () => this.idle());
    const s = $('#seek');
    s.addEventListener('input', () => {
      this.scrub = true;
      this.bar();
      this.seek(+s.value);
    });
    s.addEventListener('change', () => this.scrub = false);
    s.addEventListener('pointerup', () => s.blur());
    for (const b of $$('#speed button')) {
      b.addEventListener('click', () => {
        app.speed = +b.dataset.s;
        for (const c of $$('#speed button')) {
          press(c, c === b);
        }
      });
    }
    const flip = (id, k, fn) => {
      const b = $(id);
      press(b, app[k]);
      b.addEventListener('click', () => {
        app[k] = !app[k];
        press(b, app[k]);
        fn?.();
      });
    };
    flip('#fx', 'fx');
    flip('#auto', 'auto', () => cam.free = false);
    flip('#loop', 'loop');
  },

  // 換一台機體：重新列出它的招式
  join(u) {
    this.defs.clear();
    app.cur = null;
    u.room.on.done = def => {
      if (app.loop && !def.next) app.room.show(def);
    };
    const F = $('#form'), names = Object.keys(u.U.forms);
    F.replaceChildren();
    F.hidden = names.length < 2;
    for (const k of names) {
      const b = el('button', '', u.U.forms[k].label);
      b.type = 'button';
      b.dataset.f = k;
      b.addEventListener('click', () => this.turn(k));
      F.append(b);
    }
  },

  idle() {
    const b = app.room.me;
    app.cur = null;
    this.form = b.form;
    cam.free = false;
    app.room.show(IDLE);
    this.go(true);
    this.list();
    this.line();
  },

  run(def) {
    cam.free = false;
    cam.last = null;
    app.cur = def;
    ear.hush();
    app.room.show(def);
    this.go(true);
    this.line();
    this.mark();
  },

  again() {
    if (app.cur) this.run(app.cur);
  },

  turn(k) {
    const { room, unit } = app, C = unit.U.change?.[this.form];
    if (k === this.form || !C) return;
    if (room.me.form !== this.form && room.me.def.next !== this.form) room.me.setForm(this.form);
    this.form = C.to;
    this.run({ id: 'to' + C.to, variant: '', form: C.rig, next: C.to, name: C.label, label: '', seq: C.seq });
    this.list();
  },

  go(on) {
    app.play = on;
    ear.hold(!on);
    const b = $('#play');
    b.classList.toggle('on', on);
    b.setAttribute('aria-label', on ? '暫停' : '播放');
    b.title = on ? '暫停（空白鍵）' : '播放（空白鍵）';
  },

  seek(t) {
    if (!app.cur) return;
    ear.hush();
    this.go(false);
    app.room.rewind(app.cur, t);
    viewShow(0, app.auto && !cam.free);
    this.time();
  },

  /* ---------- 選單 ---------- */
  chip(text, def) {
    const b = el('button', 'chip', text);
    b.type = 'button';
    b.dataset.k = def.id + def.variant;
    b.addEventListener('click', () => this.run(def));
    return b;
  },

  def(k, make) {
    if (!this.defs.has(k)) this.defs.set(k, make());
    return this.defs.get(k);
  },

  move(W, v) {
    return this.def(W.gid + v, () => ({ id: W.gid, variant: v, form: W.form, name: W.name, label: W.v[v][0],
        special: W.type === '必殺', seq: W.v[v][1], W, hold: W.hold }));
  },

  list() {
    const L = $('#weapons'), B = $('#basics'), { body } = app.unit;
    L.replaceChildren();
    B.replaceChildren();
    for (const W of body.arms[this.form]) {
      const r = el('li', 'wep' + (W.type === '必殺' ? ' sp' : '')), t = el('div', 'ttl'), c = el('div', 'chips');
      r.dataset.id = W.gid;
      t.append(el('b', '', W.name), el('span', 'ty', W.type));
      for (const v in W.v) {
        c.append(this.chip(W.v[v][0], this.move(W, v)));
      }
      r.append(el('span', 'no', W.slot + 1), t, c);
      L.append(r);
    }
    for (const [g, all] of basicMoves(app.unit.H.info[this.form], body.rigs[this.form].acts)) {
      const r = el('div', 'row'), c = el('div', 'chips');
      for (const [name, [id, seq]] of all) {
        const def = this.def(this.form + id, () => ({ id, variant: '', form: this.form, name: g + '・' + name, label: '',
            seq }));
        c.append(this.chip(name, def));
      }
      r.append(el('span', 'g', g), c);
      B.append(r);
    }
    this.mark();
  },

  mark() {
    const d = app.cur, k = d ? d.id + d.variant : '';
    for (const b of $$('.chip')) {
      press(b, b.dataset.k === k);
    }
    for (const w of $$('.wep')) {
      w.classList.toggle('on', !!d && w.dataset.id === d.id);
    }
    for (const b of $$('#form button')) {
      press(b, b.dataset.f === this.form);
    }
    const n = $('#now');
    n.classList.toggle('sp', !!d?.special);
    n.textContent = d ? d.name + (d.label && !d.special ? '・' + d.label : '') : '待機';
  },

  /* ---------- 時間軸 ---------- */
  line() {
    const T = $('#marks'), s = $('#seek');
    T.replaceChildren();
    this.shown = '';
    if (!app.cur) {
      s.disabled = true;
      s.value = 0;
      s.max = 1;
      $('#time').textContent = '';
      this.bar();
      return;
    }
    const { p } = app.room.me, put = (c, t) => {
      const e = el('i', c);
      e.style.left = t / p.dur * 100 + '%';
      T.append(e);
    };
    this.dur = p.dur;
    s.disabled = false;
    s.max = p.dur;
    s.value = 0;
    for (const I of p.items) {
      if (I.t0 > 0 && !I.i) put('cut', I.t0);
    }
    for (const t of p.marks) {
      put('hit', t);
    }
    this.bar();
  },

  bar() {
    const s = $('#seek');
    s.style.setProperty('--p', s.max > 0 ? s.value / s.max : 0);
  },

  time() {
    if (!app.cur) return;
    const R = app.room, t = R.state === 'show' ? R.me.t : this.dur;
    const x = t.toFixed(2) + ' / ' + this.dur.toFixed(2) + ' 秒';
    if (x === this.shown) return;
    this.shown = x;
    $('#time').textContent = x;
    $('#seek').setAttribute('aria-valuetext', x);
    if (!this.scrub) {
      $('#seek').value = t;
      this.bar();
    }
  },

  /* ---------- 鍵盤 ---------- */
  key(e) {
    const t = e.target, k = e.code, btn = t.tagName === 'BUTTON', n = /^(?:Digit|Numpad)(\d)$/.exec(k)?.[1], R = app.room;
    if (k === 'Space' && !btn) {
      e.preventDefault();
      $('#play').click();
    }
    else if (n === '0') {
      this.idle();
    }
    else if (n) { // 同一個數字再按一次，換下一種動作
      const W = app.unit.body.arms[this.form].find(w => w.slot === n - 1);
      if (!W) return;
      const V = Object.keys(W.v), c = app.cur?.W === W ? V.indexOf(app.cur.variant) : -1;
      this.run(this.move(W, V[(c + 1) % V.length]));
    }
    else if (k === 'KeyR') {
      const C = app.unit.U.change?.[this.form];
      if (C && !e.repeat) this.turn(C.to);
    }
    else if (k === 'Enter' && !btn) {
      this.again();
    }
    else if (k === 'KeyM') {
      startFree();
    }
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && t.id !== 'seek' && app.cur) {
      e.preventDefault();
      const now = R.state === 'show' ? R.me.t : this.dur;
      this.seek(clamp(now + (k === 'ArrowLeft' ? -1 : 1) / 30, 0, this.dur));
    }
  }
};
