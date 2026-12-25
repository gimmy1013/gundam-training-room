/* ---------- 音效 ----------
   每個音效一個檔案（sfx/編號.js），是遊戲原本的聲音，一個取樣都沒有改。進機房時才下載，有按過按鈕才會出聲。 */
const SOUNDS = {};
const SFX = (no, rate, ch, text) => SOUNDS[no] = { rate, ch, text };

class Ear {
  constructor() {
    this.on = true;
    try {
      this.on = localStorage.getItem('sound') !== '0';
    }
    catch { }
    this.buf = new Map();
    this.last = new Map();
    this.at = [0, 0, 0];
    this.right = [1, 0, 0];
  }

  // 瀏覽器規定要先有按鈕或按鍵，才能出聲
  open() {
    if (!this.on) return;
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      this.ctx = new A();
      this.out = this.ctx.createGain();
      this.out.gain.value = .5;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && !this.held) this.ctx.resume();
    if (this.want) this.need(this.want);
  }

  need(list) {
    this.want = list;
    if (!this.on) return;
    for (const no of list) {
      if (!this.buf.has(no)) this.buf.set(no, this.get(no));
    }
  }

  async get(no) {
    try {
      await script('sfx/' + no + '.js');
      const s = SOUNDS[no], u = new Uint8Array(await gunzip(s.text)), n = u.length >> 1, c = s.ch;
      delete SOUNDS[no];
      // 檔案存的是「和前兩個取樣的差」，高低位元組分開放，比較好壓縮
      const out = Array.from({ length: c }, () => new Float32Array(n / c)), a = [0, 0], b = [0, 0];
      for (let i = 0; i < n; i++) {
        const q = i % c, z = u[i] << 8 | u[n + i], v = ((z >>> 1 ^ -(z & 1)) + 2 * a[q] - b[q]) << 16 >> 16;
        b[q] = a[q];
        a[q] = v;
        out[q][(i - q) / c] = v / 32768;
      }
      const w = { out, rate: s.rate, ch: c, n: n / c };
      this.buf.set(no, w);
      return w;
    }
    catch (e) {
      console.warn(e.message);
      this.buf.set(no, null);
    }
  }

  play(no, p, gain) {
    const { ctx } = this, w = this.buf.get(no);
    if (!this.on || !ctx || ctx.state !== 'running' || !w || !w.out) return;
    const now = ctx.currentTime;
    if (now - (this.last.get(no) ?? -1) < .035) return; // 同一格重複的聲音只放一次
    this.last.set(no, now);
    if (!w.audio) {
      w.audio = ctx.createBuffer(w.ch, w.n, w.rate);
      w.out.forEach((d, i) => w.audio.copyToChannel(d, i));
    }
    const d = sub3(p, this.at), L = Math.hypot(...d) || 1;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = w.audio;
    g.gain.value = gain * Math.min(1, 110 / (L + 10));
    let tail = g;
    if (ctx.createStereoPanner) {
      tail = ctx.createStereoPanner();
      tail.pan.value = clamp((d[0] * this.right[0] + d[1] * this.right[1] + d[2] * this.right[2]) / L * .7, -1, 1);
      g.connect(tail);
    }
    s.connect(g);
    tail.connect(this.out);
    s.start();
    (this.live ||= new Set()).add(s);
    s.onended = () => this.live.delete(s);
  }

  // 倒帶、換招、離開機房時把還在響的聲音停掉
  hush() {
    for (const s of this.live || []) {
      try {
        s.stop();
      }
      catch { }
    }
    this.live?.clear();
  }

  // 暫停播放時聲音一起停住
  hold(on) {
    this.held = on;
    if (!this.ctx) return;
    if (on) {
      this.ctx.suspend();
    }
    else if (this.on) {
      this.ctx.resume();
    }
  }

  toggle() {
    this.on = !this.on;
    try {
      localStorage.setItem('sound', this.on ? '1' : '0');
    }
    catch { }
    if (this.on) {
      this.open();
    }
    else {
      this.hush();
    }
    return this.on;
  }
}
