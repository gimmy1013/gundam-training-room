/* ---------- 選擇機體 ---------- */
const picker = {
  form: 'A',
  id: null,

  item: id => FILES.roster.find(x => x.id === id),

  start() {
    const L = $('#list');
    for (const x of FILES.roster) {
      const li = el('li'), b = el('button', 'card'), img = el('img');
      b.type = 'button';
      b.dataset.id = x.id;
      b.disabled = !x.ready;
      img.src = 'units/' + x.id + '/card.png';
      img.alt = '';
      const [name, more] = x.name.split(/(?=（)/), who = el('span', 'who', name);
      if (more) who.append(el('span', 'more', more)); // 括號裡的字不拆成兩行
      b.append(img, who);
      if (!x.ready) b.append(el('span', 'soon', '尚未開放'));
      b.addEventListener('click', () => this.choose(x.id).catch(fail));
      li.append(b);
      L.append(li);
    }
    $('#go').addEventListener('click', () => {
      ear.open();
      enter(this.id);
    });
  },

  async choose(id) {
    this.want = id;
    for (const b of $$('.card')) {
      press(b, b.dataset.id === id);
    }
    if (this.id !== id) {
      this.wait(true);
      const u = await unitOf(id);
      if (this.want !== id) return; // 等資料的時候又改點別台
      this.id = id;
      app.id = id;
      app.unit = u;
      u.floor ||= unitFloor(this.item(id).en);
      this.back(true);
    }
    this.wait(false);
  },

  // 回到選擇頁：機體站回台上
  back(hello) {
    const { body: b, stage: S } = app.unit;
    S.clear();
    S.mute = true;
    b.tidy();
    b.pos = [0, 0, 0];
    b.yaw = 0;
    this.next = null;
    this.form = b.form;
    b.grip = b.info.hold[0];
    b.start(hello && !still && b.rig.acts.choice_01 ? { id: 'hello', variant: '', seq: [P('choice_01', {})] } : IDLE, true);
    b.tick(0, () => {});
    this.spec();
  },

  // 進機房前看看另一種形態
  turn(k) {
    const b = app.unit.body, C = app.unit.U.change?.[b.form];
    if (k === this.form || this.next) return;
    this.form = k;
    this.spec();
    if (!C || C.to !== k) {
      b.setForm(k);
      b.start(IDLE);
      return;
    }
    this.next = k;
    if (b.form !== C.rig) b.setForm(C.rig);
    b.start({ id: 'change', variant: k, seq: C.seq, hold: b.info.hold[0] });
  },

  step(dt) {
    const { body: b, stage: S } = app.unit;
    S.step(dt);
    if (b.over) {
      if (this.next) {
        b.setForm(this.next);
        this.next = null;
      }
      b.start(IDLE);
    }
    b.tick(dt, () => {});
  },

  spec() {
    const u = app.unit, x = this.item(this.id), I = u.H.info[this.form], box = $('#spec');
    $('#unit').textContent = x.name;
    $('#sub').textContent = x.en;
    box.replaceChildren();
    const forms = Object.keys(u.U.forms);
    if (forms.length > 1) {
      const g = el('div', 'seg form');
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', '形態');
      for (const k of forms) {
        const b = el('button', '', u.U.forms[k].label);
        b.type = 'button';
        press(b, k === this.form);
        b.addEventListener('click', () => this.turn(k));
        g.append(b);
      }
      box.append(g);
    }
    const s = el('dl', 'stats');
    for (const [k, v] of [['血量', I.hp], ['盾', I.shield], ['攻擊', I.attack], ['防禦', I.defence], ['移動', I.move], ['噴射', I.dash]]) {
      const d = el('div');
      d.append(el('dt', '', k), el('dd', 'num', num(v)));
      s.append(d);
    }
    box.append(s, el('h2', '', '武裝'));
    const L = el('ol', 'weapons');
    for (const W of u.body.arms[this.form]) {
      const r = el('li', 'wep' + (W.type === '必殺' ? ' sp' : '')), t = el('div', 'ttl');
      t.append(el('b', '', W.name), el('span', 'ty', W.type));
      const bits = ['威力 ' + num(W.power), '射程 ' + num(W.range)];
      if (W.ammo && W.type !== '必殺') bits.push(W.kind === 'melee' ? '可用 ' + W.ammo + ' 次' : W.ammo + ' 發');
      r.append(el('span', 'no', W.slot + 1), t, el('p', 'num', bits.join('　')));
      L.append(r);
    }
    box.append(L);
  },

  wait(on) {
    const b = $('#go');
    b.textContent = on ? '載入中…' : '進入訓練機房';
    b.disabled = on;
  }
};
