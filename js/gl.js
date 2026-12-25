/* ---------- 繪圖 ---------- */
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
const SRC = {
  model: [
    `
    layout(location = 0) in vec3 aP;
    layout(location = 1) in vec4 aN;
    layout(location = 2) in vec2 aU;
    layout(location = 3) in uvec4 aI;
    uniform mat4 uVP;
    uniform highp sampler2D uB;
    uniform float uFlip;
    out vec3 vW;
    out vec3 vN;
    out vec2 vU;
    flat out int vM;
    void main() {
      int n = int(aI.x)*4;
      mat4 b = mat4(texelFetch(uB, ivec2(n, 0), 0), texelFetch(uB, ivec2(n+1, 0), 0), texelFetch(uB, ivec2(n+2, 0), 0), texelFetch(uB, ivec2(n+3, 0), 0));
      vec4 w = b*vec4(aP, 1.);
      vN = mat3(b)*aN.xyz;
      if (uFlip>.5) {
        w.y = -w.y;
        vN.y = -vN.y;
      }
      vW = w.xyz;
      vU = aU*(32767./8192.);
      vM = int(aI.y);
      gl_Position = uVP*vec4(w.xyz, 1.);
    }
    `,
    `
    in vec3 vW;
    in vec3 vN;
    in vec2 vU;
    flat in int vM;
    out vec4 o;
    uniform sampler2D uT;
    uniform sampler2DShadow uS;
    uniform mat4 uSM;
    uniform vec3 uEye, uL;
    uniform vec3 uD[16], uE[16];
    uniform vec4 uPL[4];
    uniform vec3 uPC[4];
    uniform float uFlip;
    float sh(vec3 p, float nl) {
      vec4 q = uSM*vec4(p, 1.);
      vec3 s = q.xyz*.5+.5;
      if (any(lessThan(s, vec3(0.)))||any(greaterThan(s, vec3(1.))))return 1.;
      s.z -= .0012+.002*(1.-nl);
      float a = 0.;
      for (int i = -1; i<=1; i++)for (int j = -1; j<=1; j++)a += texture(uS, vec3(s.xy+vec2(i, j)*(1.1/2048.), s.z));
      return a/9.;
    }
    void main() {
      if (uFlip>.5&&vW.y>0.)discard;
      vec3 N = normalize(vN), V = normalize(uEye-vW);
      vec3 L = uL;
      if (uFlip>.5) {
        L.y = -L.y;
        V = normalize(vec3(uEye.x, -uEye.y, uEye.z)-vec3(vW.x, -vW.y, vW.z));
        V.y = -V.y;
      }
      vec3 a = pow(max(uD[vM]*texture(uT, vU).rgb, 0.), vec3(2.2));
      float nl = dot(N, L), s = uFlip>.5?1.:sh(vW+N*.06, max(nl, 0.));
      float up = (uFlip>.5?-N.y:N.y)*.5+.5;
      vec3 amb = mix(vec3(.10, .115, .13), vec3(.36, .42, .47), up);
      vec3 c = a*(amb+vec3(1.55, 1.46, 1.34)*max(nl, 0.)*s+vec3(.20, .26, .33)*max(dot(N, normalize(vec3(-.7, .25, .35))), 0.));
      vec3 H = normalize(L+V);
      float g = max(dot(N, H), 0.);
      c += (.10+a*.5)*pow(g, 26.)*.55*s*step(0., nl);
      float f = pow(1.-max(dot(N, V), 0.), 3.2);
      c += vec3(.34, .50, .60)*f*(.18+.5*smoothstep(-.1, .8, dot(N, normalize(vec3(.35, .45, -.85)))));
      for (int i = 0; i<4; i++) {
        vec3 d = uPL[i].xyz-vW;
        float r = uPL[i].w;
        if (uFlip>.5)d.y = -uPL[i].y-vW.y;
        float k = max(dot(N, normalize(d))*.75+.25, 0.)/(1.+dot(d, d)/(r*r));
        c += (a+.03)*uPC[i]*k;
      }
      c += pow(uE[vM], vec3(2.2))*1.6;
      vec3 e = pow(c, vec3(1./2.2));
      if (uFlip>.5)e *= 1.-smoothstep(0., 16., -vW.y);
      o = vec4(e, 1.);
    }
    `
  ],
  depth: [
    `
    layout(location = 0) in vec3 aP;
    layout(location = 3) in uvec4 aI;
    uniform mat4 uVP;
    uniform highp sampler2D uB;
    void main() {
      int n = int(aI.x)*4;
      mat4 b = mat4(texelFetch(uB, ivec2(n, 0), 0), texelFetch(uB, ivec2(n+1, 0), 0), texelFetch(uB, ivec2(n+2, 0), 0), texelFetch(uB, ivec2(n+3, 0), 0));
      gl_Position = uVP*b*vec4(aP, 1.);
    }
    `,
    `
    void main() {
    }
    `
  ],
  sky: [
    `
    out vec2 vP;
    void main() {
      vec2 p = vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
      vP = p;
      gl_Position = vec4(p, 1., 1.);
    }
    `,
    `
    in vec2 vP;
    out vec4 o;
    uniform mat3 uR;
    uniform vec2 uK, uO;
    void main() {
      vec3 d = normalize(uR*vec3((vP+uO)*uK, -1.));
      float h = d.y;
      vec3 c = mix(vec3(.205, .262, .285), vec3(.052, .072, .084), smoothstep(0., .42, abs(h)));
      c += vec3(.05, .035, .045)*exp(-abs(h)*9.);
      o = vec4(c, 1.);
    }
    `
  ],
  floor: [
    `
    layout(location = 0) in vec2 aP;
    uniform mat4 uVP;
    uniform vec3 uC;
    out vec3 vW;
    void main() {
      vW = vec3(uC.x+aP.x*420., 0., uC.z+aP.y*420.);
      gl_Position = uVP*vec4(vW, 1.);
    }
    `,
    `
    in vec3 vW;
    out vec4 o;
    uniform sampler2DShadow uS;
    uniform sampler2D uT;
    uniform mat4 uSM;
    uniform vec3 uC, uEye, uDC;
    uniform vec4 uPL[4];
    uniform vec3 uPC[4];
    uniform float uAlt;
    float grid(vec2 p, float s, float w) {
      vec2 q = p/s, f = fwidth(q), g = abs(fract(q-.5)-.5);
      vec2 a = 1.-smoothstep(f*w, f*(w+1.), g);
      return max(a.x, a.y)*(1.-smoothstep(.25, .7, max(f.x, f.y)));
    }
    void main() {
      vec4 q = uSM*vec4(vW, 1.);
      vec3 s = q.xyz*.5+.5;
      float a = 1.;
      if (all(greaterThan(s.xy, vec2(0.)))&&all(lessThan(s.xy, vec2(1.)))) {
        a = 0.;
        for (int i = -2; i<=2; i++)for (int j = -2; j<=2; j++)a += texture(uS, vec3(s.xy+vec2(i, j)*(1.5/2048.), s.z-.0008));
        a /= 25.;
      }
      float r = length(vW.xz-uC.xz), lit = exp(-r*r/2600.);
      vec3 c = mix(vec3(.105, .135, .148), vec3(.30, .345, .36), lit);
      c += vec3(.55, .62, .64)*(grid(vW.xz, 40., .8)*.20+grid(vW.xz, 8., .5)*.075)*(.35+lit);
      vec2 u = (vW.xz-uDC.xy)/64.+.5;
      if (all(greaterThan(u, vec2(0.)))&&all(lessThan(u, vec2(1.)))) {
        vec4 d = texture(uT, vec2(u.x, u.y));
        c = mix(c, d.rgb/max(d.a, .001), d.a*uDC.z);
      }
      float ao = 1.-.5*exp(-r*r/90.)*exp(-uAlt*.35);
      c *= mix(.40, 1., a)*ao;
      for (int i = 0; i<4; i++) {
        vec3 d = uPL[i].xyz-vW;
        float R = uPL[i].w;
        c += uPC[i]*.22*max(normalize(d).y, 0.)/(1.+dot(d, d)/(R*R));
      }
      float far = smoothstep(60., 330., length(vW.xz-uEye.xz));
      vec3 fog = vec3(.225, .272, .297);
      float fr = pow(1.-clamp(normalize(uEye-vW).y, 0., 1.), 4.);
      o = vec4(mix(c, fog, far), mix(.86-.30*fr, 1., max(far, 1.-smoothstep(0., 40., 42.-r))));
    }
    `
  ],
  fx: [
    `
    layout(location = 0) in vec3 aP;
    layout(location = 1) in vec2 aU;
    layout(location = 2) in vec3 aC;
    uniform mat4 uVP;
    uniform float uFlip;
    out vec2 vU;
    out vec3 vC;
    out float vY;
    out float vH;
    void main() {
      float k = floor(aU.x/64.+.5);
      vU = vec2(aU.x-64.*k, aU.y);
      vH = k>0.?aP.y/k:9.;
      vC = aC;
      vec3 p = aP;
      if (uFlip>.5)p.y = -p.y;
      vY = uFlip>.5?p.y:-1.;
      gl_Position = uVP*vec4(p, 1.);
    }
    `,
    `
    in vec2 vU;
    in vec3 vC;
    in float vY;
    in float vH;
    out vec4 o;
    uniform sampler2D uT;
    uniform float uG, uCap;
    void main() {
      if (vY>0.)discard;
      vec3 c = max(texture(uT, vU).rgb-.03, 0.)*1.031*vC*uG*smoothstep(0., 1., vH);
      if (uCap>.5)c = min(c, vec3(1.));
      o = vec4(c, 0.);
    }
    `
  ],
  down: [
    `
    out vec2 v;
    void main() {
      vec2 p = vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.);
      v = p*.5+.5;
      gl_Position = vec4(p, 0., 1.);
    }
    `,
    `
    in vec2 v;
    out vec4 o;
    uniform sampler2D uT;
    uniform vec2 uH;
    uniform float uTh;
    void main() {
      vec3 c = texture(uT, v).rgb*4.;
      for (int i = 0; i<4; i++) {
        vec2 d = vec2(i<2?-1.:1., (i&1)==0?-1.:1.);
        c += texture(uT, v+d*uH).rgb;
      }
      c /= 8.;
      if (uTh>0.) {
        float m = max(c.r, max(c.g, c.b));
        c *= smoothstep(uTh, uTh+.55, m);
      }
      o = vec4(min(c, vec3(8.)), 1.);
    }
    `
  ],
  up: [0, `
    in vec2 v;
    out vec4 o;
    uniform sampler2D uT;
    uniform vec2 uH;
    void main() {
      vec3 c = vec3(0.);
      c += texture(uT, v+vec2(-uH.x*2., 0.)).rgb+texture(uT, v+vec2(uH.x*2., 0.)).rgb+texture(uT, v+vec2(0., uH.y*2.)).rgb+texture(uT, v+vec2(0., -uH.y*2.)).rgb;
      c += 2.*(texture(uT, v+uH).rgb+texture(uT, v-uH).rgb+texture(uT, v+vec2(uH.x, -uH.y)).rgb+texture(uT, v+vec2(-uH.x, uH.y)).rgb);
      o = vec4(c/12., 1.);
    }
    `],
  out: [0, `
    in vec2 v;
    out vec4 o;
    uniform sampler2D uT, uB;
    uniform float uK;
    uniform vec2 uN;
    void main() {
      vec3 c = texture(uT, v).rgb+texture(uB, v).rgb*uK;
      float m = max(c.r, max(c.g, c.b)), k = m/pow(pow(m, 5.)+1., .2);
      c = mix(c*(k/max(m, 1e-4)), vec3(k), smoothstep(1.1, 4.2, m)*.72);
      vec2 p = (v-.5)*vec2(1., .9);
      c *= 1.-dot(p, p)*.38;
      float n = fract(sin(dot(gl_FragCoord.xy+uN, vec2(12.9898, 78.233)))*43758.5453);
      o = vec4(c+(n-.5)/255., 1.);
    }
    `]
};

class View {
  constructor(cv, H) {
    this.cv = cv;
    this.H = H;
    const gl = this.gl = cv.getContext('webgl2',
        { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl');
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    const an = this.an = gl.getExtension('EXT_texture_filter_anisotropic');
    this.p = {};
    for (const k in SRC) {
      const s = [SRC[k][0] || SRC.down[0], SRC[k][1]], p = gl.createProgram();
      [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((t, i) => {
        const h = gl.createShader(t);
        gl.shaderSource(h, HEAD + s[i]);
        gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) {
          throw new Error(k + (i ? ' frag ' : ' vert ') + gl.getShaderInfoLog(h));
        }
        gl.attachShader(p, h);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(k + ' ' + gl.getProgramInfoLog(p));
      }
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const n = gl.getActiveUniform(p, i).name;
        u[n.replace('[0]', '')] = gl.getUniformLocation(p, n);
      }
      this.p[k] = { p, u };
    }
    this.tex = {};
    for (const k in H.tex) {
      const t = H.tex[k], F = t.c === 1 ? gl.LUMINANCE : t.c === 3 ? gl.RGB : gl.RGBA;
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const x = this.tex[k] = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, F, t.w, t.h, 0, F, gl.UNSIGNED_BYTE,
          new Uint8Array(H.buf, H.at + t.o, t.w * t.h * t.c));
      gl.generateMipmap(gl.TEXTURE_2D);
      const w = k === 'body' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ['0767', '1801', '0683'].includes(k) ? gl.REPEAT : w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (an && k === 'body') gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    this.dif = new Float32Array(48);
    this.emi = new Float32Array(48);
    H.mats.forEach((m, i) => {
      this.dif.set(m.d.slice(0, 3), i * 3);
      this.emi.set(m.e.slice(0, 3), i * 3);
    });
    this.sm = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.sm);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [a, b] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ]) {
      gl.texParameteri(gl.TEXTURE_2D, a, b);
    }
    this.sf = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sm, 0);
    gl.drawBuffers([gl.NONE]);
    this.empty = gl.createVertexArray();
    this.fv = gl.createVertexArray();
    gl.bindVertexArray(this.fv);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.xv = gl.createVertexArray();
    gl.bindVertexArray(this.xv);
    this.xb = gl.createBuffer();
    this.xi = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.xb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.xi);
    for (const [i, n, o] of [[0, 3, 0], [1, 2, 12], [2, 3, 20]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
    }
    gl.bindVertexArray(null);
    this.decal = gl.createTexture();
    this.size = '';
  }

  body(rig, extra) {
    const { gl, H } = this, V = [], I = [];
    const list = rig.mesh.map((m, i) => [m, i]).filter(x => x[0] >= 0);
    if (extra !== undefined) list.push([extra, rig.n]);
    let nv = 0;
    for (const [m, node] of list) {
      const M = H.meshes[m], P = new Float32Array(H.buf, H.at + M.p, M.nv * 3);
      const N = new Int8Array(H.buf, H.at + M.n, M.nv * 4);
      const U = new Int16Array(H.buf, H.at + M.u, M.nv * 2);
      const X = new Uint16Array(H.buf, H.at + M.i, M.nf * 3);
      const seen = new Map();
      for (const [st, cnt, mat] of M.s) {
        for (let k = st; k < st + cnt * 3; k++) {
          const key = X[k] * 16 + mat;
          let v = seen.get(key);
          if (v === undefined) {
            v = nv++;
            seen.set(key, v);
            const j = X[k];
            V.push([P[j * 3], P[j * 3 + 1], P[j * 3 + 2], N[j * 4], N[j * 4 + 1], N[j * 4 + 2], U[j * 2],
                U[j * 2 + 1], node, mat]);
          }
          I.push(v);
        }
      }
    }
    const b = new ArrayBuffer(nv * 24), d = new DataView(b);
    V.forEach((v, i) => {
      const o = i * 24;
      for (let c = 0; c < 3; c++) {
        d.setFloat32(o + c * 4, v[c], true);
        d.setInt8(o + 12 + c, v[3 + c]);
      }
      d.setInt16(o + 16, v[6], true);
      d.setInt16(o + 18, v[7], true);
      d.setUint8(o + 20, v[8]);
      d.setUint8(o + 21, v[9]);
    });
    const va = gl.createVertexArray();
    gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
    }
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
    gl.vertexAttribPointer(2, 2, gl.SHORT, true, 24, 16);
    gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 24, 20);
    gl.bindVertexArray(null);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, (rig.n + 1) * 4, 1, 0, gl.RGBA, gl.FLOAT, null);
    for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
      gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST);
    }
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE);
    }
    rig.gpu = { va, t, n: I.length, tris: I.length / 3 };
  }

  setDecal(c) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.decal);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE);
    }
    if (this.an) gl.texParameterf(gl.TEXTURE_2D, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  resize(w, h) {
    const k = w + 'x' + h;
    if (this.size === k) return;
    this.size = k;
    this.w = w;
    this.h = h;
    const { gl } = this;
    this.cv.width = w;
    this.cv.height = h;
    for (const x of this.old || []) {
      x();
    }
    this.old = [];
    const F = this.hdr ? gl.RGBA16F : gl.RGBA8;
    const rb = (f, n) => {
      const r = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h);
      this.old.push(() => gl.deleteRenderbuffer(r));
      return r;
    };
    const tx = (W, H) => {
      const t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, F, W, H);
      for (const [a, b] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
      ]) {
        gl.texParameteri(gl.TEXTURE_2D, a, b);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      this.old.push(() => {
        gl.deleteTexture(t);
        gl.deleteFramebuffer(f);
      });
      return { t, f, w: W, h: H };
    };
    let n = 4;
    try {
      const s = gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES);
      n = Math.min(4, s && s.length ? Math.max(...s) : 0);
    }
    catch { }
    this.ms = gl.createFramebuffer();
    const c = rb(F, n), d = rb(gl.DEPTH_COMPONENT24, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    this.okMS = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const ms = this.ms;
    this.old.push(() => gl.deleteFramebuffer(ms));
    this.scene = tx(w, h);
    this.chain = [];
    let W = w, Hh = h;
    for (let i = 0; i < 5; i++) {
      W = Math.max(2, W >> 1);
      Hh = Math.max(2, Hh >> 1);
      this.chain.push(tx(W, Hh));
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  use(k) {
    this.gl.useProgram(this.p[k].p);
    return this.p[k].u;
  }

  bind(i, t) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
  }

  parts(rig, VP, flip, S) {
    const { gl } = this, u = this.use('model');
    this.bind(0, rig.gpu.t);
    this.bind(1, this.tex.body);
    this.bind(2, this.sm);
    gl.uniform1i(u.uB, 0);
    gl.uniform1i(u.uT, 1);
    gl.uniform1i(u.uS, 2);
    gl.uniformMatrix4fv(u.uVP, false, VP);
    gl.uniformMatrix4fv(u.uSM, false, S.SM);
    gl.uniform1f(u.uFlip, flip ? 1 : 0);
    gl.uniform3fv(u.uEye, S.eye);
    gl.uniform3fv(u.uL, S.L);
    gl.uniform3fv(u.uD, this.dif);
    gl.uniform3fv(u.uE, this.emi);
    gl.uniform4fv(u.uPL, S.pl);
    gl.uniform3fv(u.uPC, S.pc);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(flip ? gl.FRONT : gl.BACK);
    gl.bindVertexArray(rig.gpu.va);
    gl.drawElements(gl.TRIANGLES, rig.gpu.n, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.CULL_FACE);
  }

  glow(paint, VP, flip, g) {
    const { gl } = this, u = this.use('fx');
    gl.uniformMatrix4fv(u.uVP, false, VP);
    gl.uniform1f(u.uFlip, flip ? 1 : 0);
    gl.uniform1i(u.uT, 0);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.bindVertexArray(this.xv);
    for (const b of paint.b.values()) {
      if (!b.ni) continue;
      if (b.ds === 6) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      }
      else if (b.ds === 5) {
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
      }
      else {
        gl.blendFunc(gl.ONE, gl.ONE);
      }
      gl.uniform1f(u.uG, g);
      gl.uniform1f(u.uCap, b.ds === 6 || b.ds === 5 ? 1 : 0);
      this.bind(0, this.tex[b.tx]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.xb);
      gl.bufferData(gl.ARRAY_BUFFER, b.v.subarray(0, b.nv * 8), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.xi);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.i.subarray(0, b.ni), gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, b.ni, gl.UNSIGNED_INT, 0);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  draw(rig, paint, S) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, rig.gpu.t);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, (rig.n + 1) * 4, 1, gl.RGBA, gl.FLOAT, rig.bones);
    // 影子
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf);
    gl.viewport(0, 0, 2048, 2048);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    let u = this.use('depth');
    gl.uniformMatrix4fv(u.uVP, false, S.SM);
    this.bind(0, rig.gpu.t);
    gl.uniform1i(u.uB, 0);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    gl.bindVertexArray(rig.gpu.va);
    gl.drawElements(gl.TRIANGLES, rig.gpu.n, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 場景
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.okMS ? this.ms : this.scene.f);
    gl.viewport(0, 0, this.w, this.h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    u = this.use('sky');
    gl.uniformMatrix3fv(u.uR, false, S.R);
    gl.uniform2fv(u.uK, S.K);
    gl.uniform2fv(u.uO, S.O);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    if (S.eye[1] > 0) {
      this.parts(rig, S.VP, true, S);
      this.glow(paint, S.VP, true, .55);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      u = this.use('floor');
      gl.uniformMatrix4fv(u.uVP, false, S.VP);
      gl.uniform3fv(u.uC, S.root);
      gl.uniform3fv(u.uEye, S.eye);
      gl.uniformMatrix4fv(u.uSM, false, S.SM);
      gl.uniform4fv(u.uPL, S.pl);
      gl.uniform3fv(u.uPC, S.pc);
      gl.uniform1f(u.uAlt, S.root[1]);
      gl.uniform3fv(u.uDC, S.dc);
      this.bind(0, this.sm);
      this.bind(1, this.decal);
      gl.uniform1i(u.uS, 0);
      gl.uniform1i(u.uT, 1);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(this.fv);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    }
    this.parts(rig, S.VP, false, S);
    this.glow(paint, S.VP, false, 1);
    if (this.okMS) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.f);
      gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    // 亮處的光暈
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);
    const pass = (k, src, dst, f) => {
      const u = this.use(k);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
      gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h);
      this.bind(0, src.t);
      gl.uniform1i(u.uT, 0);
      f(u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let p = this.scene;
    this.chain.forEach((c, i) => {
      const s = p;
      pass('down', s, c, u => {
        gl.uniform2f(u.uH, .5 / s.w, .5 / s.h);
        gl.uniform1f(u.uTh, i ? 0 : .82);
      });
      p = c;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = this.chain.length - 1; i > 0; i--) {
      const s = this.chain[i], d = this.chain[i - 1];
      pass('up', s, d, u => gl.uniform2f(u.uH, .5 / s.w, .5 / s.h));
    }
    gl.disable(gl.BLEND);
    pass('out', this.scene, null, u => {
      this.bind(1, this.chain[0].t);
      gl.uniform1i(u.uB, 1);
      gl.uniform1f(u.uK, .42);
      gl.uniform2f(u.uN, S.t % 1 * 91, S.t % 1 * 47);
    });
  }
}
