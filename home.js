// The home page story. One set of 20,000 dots takes five shapes while the page scrolls:
// portrait, reactor fuel assembly, gold medal, Thailand, and four research symbols.
import { superAI } from './relief.js';

const N = 20000;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const story = document.querySelector('.story');
const stage = story.querySelector('.stage');
const canvas = story.querySelector('.field');
const sceneEls = [...story.querySelectorAll('.scene')];

const FACE = 0, CORE = 1, MEDAL = 2, LAND = 3, GLYPH = 4;
const SCENES = [
  { form: FACE, bg: [1, 1, 1], halo: [0, 0, 0], glow: 0, colour: 0 },
  { form: FACE, bg: [1, 1, 1], halo: [0, 0, 0], glow: 0, colour: 1 },
  { form: CORE, bg: [0, .004, .016], halo: [.0, .17, .5], glow: 1, colour: 1 },
  { form: MEDAL, bg: [.012, .008, 0], halo: [.2, .12, .02], glow: 1, colour: 1 },
  { form: LAND, bg: [0, 0, 0], halo: [.035, .035, .07], glow: 1, colour: 1 },
  { form: GLYPH, bg: [1, 1, 1], halo: [0, 0, 0], glow: 0, colour: 1 },
];
const HOLD = .46; // share of each step where the scene stays put

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* Scroll position -> which two scenes, and how far between them ------------ */
let from = 0, to = 0, part = 0;
function readScroll() {
  const box = story.getBoundingClientRect();
  if (!box.height) return; // hidden in machine view
  const run = box.height - stage.offsetHeight;
  const p = clamp(-box.top / run) * (SCENES.length - 1 + HOLD);
  from = Math.min(Math.floor(p), SCENES.length - 1);
  to = Math.min(from + 1, SCENES.length - 1);
  part = to === from ? 0 : clamp((p - from - HOLD) / (1 - HOLD));
  const lift = Math.min(90, innerHeight * .1);
  sceneEls.forEach((el, i) => {
    let o = 0, y = 0;
    if (i === from) { o = 1 - smooth(0, .36, part); y = -lift * part * 1.6; }
    if (i === to && to !== from) { o = smooth(.62, .98, part); y = lift * (1 - smooth(.55, 1, part)); }
    el.style.setProperty('--o', o.toFixed(3));
    el.style.setProperty('--y', y.toFixed(1));
    el.classList.toggle('on', o > .5);
  });
  if ((from || part) && story.classList.contains('show-photo')) showPhoto(false); // the dots take over again
  const t = smooth(.3, .7, part);
  const bg = [0, 1, 2].map(c => Math.round(255 * mix(SCENES[from].bg[c], SCENES[to].bg[c], t)));
  story.style.setProperty('--stage', `rgb(${bg})`);
  const tone = bg[0] < 128 ? 'dark' : 'light';
  if (story.dataset.tone !== tone) { story.dataset.tone = tone; dispatchEvent(new Event('tonechange')); }
}

// Tabbing into a scene that is not on screen scrolls the story to it.
story.addEventListener('focusin', e => {
  const i = sceneEls.indexOf(e.target.closest('.scene'));
  if (i < 0 || sceneEls[i].classList.contains('on') || !pinned()) return;
  const run = story.offsetHeight - stage.offsetHeight;
  scrollTo(0, story.offsetTop + run * (i + HOLD / 2) / (SCENES.length - 1 + HOLD));
});
const pinned = () => getComputedStyle(stage).position === 'sticky';

/* Shapes ------------------------------------------------------------------- */
const rnd = (() => { let s = 20220401; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

// A hexagonal bundle of fuel rods in its channel box. A few hundred of the dots are neutrons.
function coreShape() {
  const out = new Float32Array(N * 4), rods = [];
  for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) if (Math.abs(q + r) <= 4) rods.push([(q + r / 2) * .1, r * .0866]);
  for (let i = 0; i < N; i++) {
    const kind = i % 24 === 0 ? 2 : i % 10 === 1 ? 1 : 0;
    let x, y = rnd() - .5, z;
    if (kind === 1) {
      const side = Math.floor(rnd() * 6), a = side * Math.PI / 3, b = a + Math.PI / 3, f = rnd(), R = .52;
      x = mix(Math.cos(a), Math.cos(b), f) * R; z = mix(Math.sin(a), Math.sin(b), f) * R;
      if (rnd() < .5) y = (rnd() < .5 ? -.5 : .5);
    } else {
      const [cx, cz] = rods[Math.floor(rnd() * rods.length)], a = rnd() * Math.PI * 2;
      const u = rnd(), cap = u < .4, d = .036 * (cap ? (u < .16 ? 1 : Math.sqrt(rnd())) : 1);
      if (cap) y = .5;
      x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d;
    }
    out.set([x, y * .74, z, kind], i * 4);
  }
  return out;
}

// Rejection-sample whatever `paint` draws, in a square of side 1 centred on zero.
function sample(size, paint, even = 0) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(size / 2, size / 2);
  g.scale(size, size);
  paint(g);
  const { data } = g.getImageData(0, 0, size, size), hits = [];
  for (let i = 0; i < size * size; i++) if (data[i * 4 + 3] > 127) hits.push(i);
  const any = () => {
    const k = hits[Math.floor(rnd() * hits.length)];
    return [((k % size) + rnd()) / size - .5, .5 - (Math.floor(k / size) + rnd()) / size];
  };
  if (!even) return any;
  // Of a few candidates keep the one with the most room, so that fine lettering stays crisp.
  const gap = Math.sqrt(hits.length / even) / size, cells = Math.ceil(1 / gap) + 2, grid = new Map();
  return () => {
    let best, room = -1;
    for (let n = 0; n < 9 && room < gap * gap; n++) {
      const p = any(), cx = Math.floor((p[0] + .5) / gap), cy = Math.floor((p[1] + .5) / gap);
      let near = gap * gap;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const q of grid.get((cy + j) * cells + cx + i) ?? []) near = Math.min(near, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
      if (near > room) { room = near; best = p; }
    }
    const key = Math.floor((best[1] + .5) / gap) * cells + Math.floor((best[0] + .5) / gap);
    if (grid.has(key)) grid.get(key).push(best); else grid.set(key, [best]);
    return best;
  };
}

// The Super AI Engineer 2021 gold medal: its lettering, chip and circuit on a wide rim.
function medalShape() {
  const out = new Float32Array(N * 4);
  const relief = sample(1500, g => { g.scale(.0005, .0005); superAI(g, () => '#000', { ground: false, wire: 8 }); }, N * .7);
  const ring = (r0, r1) => { const a = rnd() * 6.2832, R = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0)); return [Math.cos(a) * R, Math.sin(a) * R]; };
  for (let i = 0; i < N; i++) {
    const u = rnd();
    let x, y, z = .03, part = 0; // 0 field, 1 rolled edge, 2 relief, 3 rim
    if (u < .07) {
      const a = rnd() * 6.2832, b = rnd() * 6.2832, R = .497 + Math.cos(b) * .008;
      x = Math.cos(a) * R; y = Math.sin(a) * R; z = Math.sin(b) * .034; part = 1;
    } else if (u < .11) { [x, y] = ring(.406, .411); part = 1; }
    else if (u < .81) { [x, y] = relief(); part = 2; z = .036; }
    else if (u < .88) { [x, y] = ring(.413, .492); part = 3; }
    else if (u < .94) { [x, y] = ring(0, .403); z = .022; }
    else { [x, y] = ring(rnd() < .5 ? .4 : 0, .49); z = -.03; }
    out.set([x, y, z, part], i * 4);
  }
  return out;
}

// tau for tau-bench, an integral for calculus, braces for a tool call, a lens for retrieval.
function glyphSamplers() {
  const type = (text, size, dy = 0) => g => {
    g.font = `600 100px ui-serif, "New York", Georgia, "Times New Roman", serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const m = g.measureText(text);
    g.scale(size / 100, size / 100);
    g.fillText(text, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 + dy);
  };
  return [
    sample(420, type('τ', 1.75)),
    sample(420, type('∫', .92)),
    sample(420, type('{ }', .86)),
    sample(420, g => {
      g.lineCap = 'round'; g.lineWidth = .085;
      g.beginPath(); g.arc(-.07, -.07, .29, 0, 7); g.stroke();
      g.lineWidth = .115; g.beginPath(); g.moveTo(.18, .18); g.lineTo(.39, .39); g.stroke();
    }),
  ];
}

/* Shaders ------------------------------------------------------------------ */
const VERT = `#version 300 es
precision highp float;
in vec2 aFace, aLand;
in vec4 aInk, aCore, aMedal, aRnd;
in vec3 aGlyph;
uniform float uTime, uT, uDpr, uColA, uColB, uBorn, uCut, uUnit;
uniform int uA, uB;
uniform vec3 uCA, uCB, uMouse;
uniform vec4 uPulse[3];
out vec4 vCol;

struct Dot { vec3 p; vec3 c; float s; float a; };
float hash(float n) { return fract(sin(n) * 43758.5453); }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

vec3 persona(float r) {
  float k = floor(r * 7.0);
  if (k < 1.0) return vec3(.25, .61, 1.);
  if (k < 2.0) return vec3(.21, .84, .42);
  if (k < 3.0) return vec3(1., .62, .15);
  if (k < 4.0) return vec3(1., .33, .42);
  if (k < 5.0) return vec3(.76, .42, 1.);
  if (k < 6.0) return vec3(.36, .86, .95);
  return vec3(1., .86, .35);
}

Dot shape(int k, vec3 C, float colour) {
  Dot d;
  float H = C.z;
  if (k == 0) {
    d.p = vec3((aFace.x - .5) * 1.0118, .5 - aFace.y, 0.) * H;
    d.p.xy += H * .0011 * vec2(sin(uTime * .9 + aRnd.y * 40.), cos(uTime * .8 + aRnd.z * 40.));
    d.s = H * .001 * (.62 + 1.5 * aInk.x);
    vec2 m = (C.xy + d.p.xy) - uMouse.xy;
    float near = uMouse.z * exp(-dot(m, m) / (H * H * .017));
    float sweep = smoothstep(0., .3, colour * 1.35 - aFace.y - aRnd.x * .05);
    vec3 photo = pow(aInk.yzw, vec3(1.12));
    d.c = mix(vec3(.075, .075, .085), photo, max(sweep, clamp(near * 1.7, 0., 1.)));
    d.s *= 1. + max(near * .55, sweep * .28);
    d.s *= mix(1. - smoothstep(.66, .83, aFace.y), 1., smoothstep(.1, .7, colour)); // clear the name
    d.a = 1.;
  } else if (k == 1) {
    vec3 q = aCore.xyz;
    float hot = 0.;
    if (aCore.w > 1.5) {
      float w = uTime * (.22 + .4 * aRnd.x) + aRnd.y * 90., n = floor(w), f = fract(w), id = aRnd.z * 917.;
      vec3 a = vec3(hash(id + n) - .5, hash(id + n + 7.1) - .5, hash(id + n + 3.7) - .5);
      vec3 b = vec3(hash(id + n + 1.) - .5, hash(id + n + 8.1) - .5, hash(id + n + 4.7) - .5);
      q = mix(a, b, f) * vec3(1.05, 1., 1.05);
      hot = 1. - .75 * smoothstep(0., .22, min(f, 1. - f));
    }
    q.xz = rot(uTime * .11 + .3) * q.xz;
    q.yz = rot(.82) * q.yz;
    float depth = q.z + .5;
    d.p = q * H * .88;
    float top = smoothstep(.355, .37, aCore.y), high = aCore.y / .74 + .5;
    d.c = mix(vec3(.01, .1, .6), vec3(.1, .45, 1.), high * high);
    d.c = mix(d.c, vec3(.66, .92, 1.), top);
    if (aCore.w > .5 && aCore.w < 1.5) d.c = vec3(.1, .32, .8);
    if (aCore.w > 1.5) d.c = mix(vec3(.45, .85, 1.), vec3(1.), hot);
    d.s = H * .001 * (aCore.w > 1.5 ? 1.5 + 3. * hot : 1.3);
    d.a = aCore.w > 1.5 ? .6 + .4 * hot : mix(.22 + .6 * depth * high, .92, top);
  } else if (k == 2) {
    vec3 q = aMedal.xyz;
    float turn = sin(uTime * .55) * .75 + (float(uA == 2) * uT - float(uB == 2) * (1. - uT)) * 3.4;
    vec3 n = aMedal.w > .5 && aMedal.w < 1.5 ? normalize(vec3(q.xy, q.z * 9.)) : vec3(0., 0., sign(q.z));
    q.xz = rot(turn) * q.xz; n.xz = rot(turn) * n.xz;
    q.yz = rot(.12) * q.yz;
    float back = smoothstep(-.35, .15, n.z);
    float glint = pow(max(0., sin(q.x * 3.2 + q.y * 1.6 + turn * 3.2 + 1.)), 7.);
    d.p = q * H * .94;
    d.c = mix(vec3(.62, .36, .06), vec3(1., .74, .26), .35 + .65 * back);
    if (aMedal.w > 1.5 && aMedal.w < 2.5) d.c = mix(d.c, vec3(1., .87, .52), .75);
    d.c += glint * vec3(.5, .42, .26);
    d.s = H * .001 * (1.12 + glint * .6);
    d.a = (aMedal.w < .5 ? .4 : aMedal.w > 2.5 ? .45 : .92) * mix(.08, 1., back);
  } else if (k == 3) {
    vec2 q = vec2(aLand.x - .5, .5 - aLand.y);
    float pace = uTime * (.25 + aRnd.w * .5), way = aRnd.y * 6.2832;
    q += .0042 * vec2(cos(pace + way) + .5 * cos(pace * 2.3), sin(pace * 1.1 + way) + .5 * sin(pace * 1.9 + way));
    float wave = 0.;
    for (int i = 0; i < 3; i++) {
      float r = distance(q * H + C.xy, uPulse[i].xy) / H, age = uPulse[i].z;
      wave += uPulse[i].w * exp(-pow((r - age * .24) / .03, 2.)) * exp(-age * .75);
    }
    wave = min(wave, 1.4);
    d.p = vec3(q, 0.);
    d.p.yz = rot(.3) * d.p.yz;
    d.p.z += wave * .05;
    d.p.y += wave * .012;
    d.p *= H;
    d.c = mix(persona(aRnd.z), vec3(1.), min(1., wave * .7 + .04));
    d.s = H * .001 * (1.18 + wave * 1.9);
    d.a = mix(.5, .74, smoothstep(300., 800., H)) + wave * .3;
  } else {
    d.p = vec3(aGlyph.xy, 0.);
    d.p.xy += 1.1 * vec2(sin(uTime * .9 + aRnd.y * 40.), cos(uTime * .8 + aRnd.z * 40.));
    d.c = aGlyph.z < .5 ? vec3(0., .44, .89) : aGlyph.z < 1.5 ? vec3(.96, .36, .1) : aGlyph.z < 2.5 ? vec3(.53, .27, .87) : vec3(.05, .6, .36);
    d.c = mix(d.c, d.c * .55, aRnd.w * .5);
    d.s = uUnit * (.75 + .75 * aRnd.x);
    d.a = 1.;
  }
  return d;
}

void main() {
  Dot a = shape(uA, uCA, uColA), b = shape(uB, uCB, uColB);
  float t = uA == uB ? smoothstep(0., 1., uT) : smoothstep(aRnd.x * .36, aRnd.x * .36 + .64, uT);
  float mid = uA == uB ? 0. : sin(3.14159 * t);
  float show = 1.;
  if (uCut > .5) { t = step(.5, uT); mid = 0.; show = uA == uB ? 1. : abs(uT * 2. - 1.); }
  vec3 c = mix(uCA, uCB, t);
  vec3 p = mix(a.p, b.p, t);
  vec3 f = p / c.z * 3.1 + aRnd.yzw * .5;
  p += mid * c.z * .13 * vec3(sin(f.y * 2.1 + uTime * .5) + cos(f.z * 1.7), cos(f.x * 1.9 - uTime * .4) + sin(f.z * 2.3), sin(f.x * 1.6 + f.y * 2.) * 1.6);
  float F = c.z * 2.4;
  vec2 xy = c.xy + p.xy * F / max(F - p.z, F * .2);
  vec2 m = xy - uMouse.xy;
  float R = c.z * (uB == 4 ? .1 : .085);
  xy += normalize(m + .001) * R * .42 * uMouse.z * exp(-dot(m, m) / (R * R)) * (uB == 0 ? .3 : 1.);
  float born = smoothstep(aRnd.x * .5, aRnd.x * .5 + .5, uBorn);
  float px = mix(a.s, b.s, t) * 2. * uDpr * born * F / max(F - p.z, F * .2);
  gl_PointSize = max(px, 1.) + 1.;
  vCol = vec4(mix(a.c, b.c, t), mix(a.a, b.a, t) * show * min(1., px * px));
  gl_Position = vec4(xy / RES * 2., 0., 1.);
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec4 vCol; uniform float uGlow; out vec4 o;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float a = (1. - smoothstep(.72, 1., d)) * vCol.a;
  o = vec4(vCol.rgb * a, a * (1. - uGlow));
}`;
const BACK_VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
const BACK_FRAG = `#version 300 es
precision highp float;
uniform vec3 uBg, uHalo, uAt; uniform vec2 uRes; out vec4 o;
void main() {
  vec2 q = (gl_FragCoord.xy - uRes * .5 - uAt.xy) / uAt.z;
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  o = vec4(uBg + uHalo * exp(-dot(q, q) * 3.2) + n / 255., 1.);
}`;

/* Drawing ------------------------------------------------------------------ */
async function start() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return;
  const data = await fetch('assets/field.bin').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });

  const build = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  const dots = build(VERT.replace('precision highp float;', 'precision highp float;\nuniform vec2 RES;'), FRAG);
  const back = build(BACK_VERT, BACK_FRAG);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const attr = (name, array, size, type = gl.FLOAT, norm = false) => {
    const at = gl.getAttribLocation(dots.p, name), buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, type, norm, 0, 0);
    return buf;
  };
  attr('aFace', new Uint16Array(data, 0, N * 2), 2, gl.UNSIGNED_SHORT, true);
  attr('aLand', new Uint16Array(data, N * 4, N * 2), 2, gl.UNSIGNED_SHORT, true);
  attr('aInk', new Uint8Array(data, N * 8, N * 4), 4, gl.UNSIGNED_BYTE, true);
  attr('aRnd', Float32Array.from({ length: N * 4 }, rnd), 4);
  attr('aCore', coreShape(), 4);
  attr('aMedal', medalShape(), 4);
  const glyphs = new Float32Array(N * 3), samplers = glyphSamplers();
  for (let i = 0; i < N; i++) glyphs.set([...samplers[i % 4](), i % 4], i * 3);
  const glyphPx = new Float32Array(N * 3);
  const glyphBuf = attr('aGlyph', glyphPx, 3);

  let W = 1, H = 1, dpr = 1, spots = [];
  function measure() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    for (const el of sceneEls) el.style.setProperty('--y', 0);
    const base = stage.getBoundingClientRect();
    const place = el => {
      const r = el.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2 - W / 2, y: H / 2 - (r.top - base.top + r.height / 2), w: r.width, h: r.height };
    };
    spots = SCENES.map((s, i) => {
      if (s.form === GLYPH) return [0, 0, Math.min(W, H)];
      const b = place(sceneEls[i].querySelector('.spot, .portrait'));
      const wide = s.form === LAND ? .62 : 1.02;
      return [b.x, b.y, Math.min(b.h, b.w / wide)];
    });
    const boxes = [...story.querySelectorAll('.glyph')].map(place);
    for (let i = 0; i < N; i++) {
      const b = boxes[i % 4], s = Math.min(b.w, b.h) * 1.04;
      glyphPx[i * 3] = b.x - b.w / 2 + s / 2 + glyphs[i * 3] * s;
      glyphPx[i * 3 + 1] = b.y + glyphs[i * 3 + 1] * s;
      glyphPx[i * 3 + 2] = i % 4;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, glyphBuf);
    gl.bufferData(gl.ARRAY_BUFFER, glyphPx, gl.STATIC_DRAW);
    unit = Math.min(...boxes.map(b => Math.min(b.w, b.h))) / 230;
    readScroll();
  }
  let unit = 1;

  const mouse = { x: 0, y: 0, tx: 0, ty: 0, z: 0, tz: 0 };
  const toStage = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left - W / 2, H / 2 - (e.clientY - r.top)]; };
  if (!still) {
    stage.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      [mouse.tx, mouse.ty] = toStage(e);
      if (!mouse.tz) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.tz = 1;
    });
    stage.addEventListener('pointerleave', () => { mouse.tz = 0; });
    stage.addEventListener('pointerdown', e => ring(...toStage(e)));
  }
  const pulses = [[0, 0, 99, 0], [0, 0, 99, 0], [0, 0, 99, 0]];
  let nextPulse = 0, sinceRing = 9;
  const ring = (x, y) => { pulses[nextPulse] = [x, y, 0, 1]; nextPulse = (nextPulse + 1) % 3; sinceRing = 0; };

  let clock = still ? 3 : 0, born = still ? 1 : 0, last = 0, visible = true, raf = 0, eased = null;
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    if (!still) { clock += dt; born = Math.min(1, born + dt / 1.5); }
    // The dots trail the scroll slightly, so quick flicks still read as movement.
    const goal = from + part;
    eased = eased === null || still ? goal : mix(eased, goal, 1 - Math.exp(-dt * 9));
    if (Math.abs(eased - goal) < .0005) eased = goal;
    const i = Math.min(Math.floor(eased), SCENES.length - 1), j = Math.min(i + 1, SCENES.length - 1), t = eased - i;
    const A = SCENES[i], B = SCENES[j], CA = spots[i], CB = spots[j];
    const pour = smooth(.3, .7, t);
    const blend = k => A[k].map((v, c) => mix(v, B[k][c], pour));

    mouse.x = mix(mouse.x, mouse.tx, 1 - Math.exp(-dt * 14));
    mouse.y = mix(mouse.y, mouse.ty, 1 - Math.exp(-dt * 14));
    mouse.z = mix(mouse.z, mouse.tz, 1 - Math.exp(-dt * 6));
    sinceRing += dt;
    for (const p of pulses) p[2] += dt;
    const land = SCENES.findIndex(s => s.form === LAND);
    if (!still && Math.abs(eased - land) < .3 && sinceRing > 3.4) {
      const [x, y, h] = spots[land]; // Bangkok
      ring(x + (.488 - .5) * h, y + (.5 - .451) * h * .955);
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(back.p);
    gl.uniform3fv(back.u.uBg, blend('bg'));
    gl.uniform3fv(back.u.uHalo, blend('halo'));
    gl.uniform3f(back.u.uAt, mix(CA[0], CB[0], t) * dpr, mix(CA[1], CB[1], t) * dpr, mix(CA[2], CB[2], t) * dpr);
    gl.uniform2f(back.u.uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(dots.p);
    const u = dots.u;
    gl.uniform2f(u.RES, W, H);
    gl.uniform1f(u.uTime, clock);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uColA, A.form === FACE && B.form === FACE ? mix(A.colour, B.colour, t) : A.colour);
    gl.uniform1f(u.uColB, A.form === FACE && B.form === FACE ? mix(A.colour, B.colour, t) : B.colour);
    gl.uniform1f(u.uBorn, born);
    gl.uniform1f(u.uCut, still ? 1 : 0);
    gl.uniform1f(u.uUnit, unit);
    gl.uniform1i(u.uA, A.form);
    gl.uniform1i(u.uB, B.form);
    gl.uniform3fv(u.uCA, CA);
    gl.uniform3fv(u.uCB, CB);
    gl.uniform3f(u.uMouse, mouse.x, mouse.y, mouse.z);
    gl.uniform4fv(u.uPulse, pulses.flat());
    gl.uniform1f(u.uGlow, mix(A.glow, B.glow, pour));
    gl.drawArrays(gl.POINTS, 0, N);
    if (!still || eased !== goal) wake();
  }
  const wake = () => { if (!raf && visible && pinned()) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(stage);
  new ResizeObserver(() => { measure(); wake(); }).observe(stage);
  addEventListener('scroll', wake, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); story.classList.remove('is-live', 'show-photo'); story.querySelector('.reveal').hidden = true; visible = false; });

  measure();
  wake();
  story.classList.add('is-live');
  story.querySelector('.reveal').hidden = false;
}

// The name spans the page whatever font the visitor has. The Thai one is set to the same width,
// but a little smaller at most: its marks need room above and below the line.
const name = story.querySelector('.name'), [english, thai] = name.children;
const widthOf = el => {
  const line = document.createRange();
  line.selectNodeContents(el);
  return line.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize);
};
function fitName() {
  const wide = widthOf(english);
  if (!wide) return; // hidden in machine view
  story.style.setProperty('--em', (wide - .06).toFixed(3));
  story.style.setProperty('--th', Math.min(matchMedia('(max-width: 860px)').matches ? .86 : .97, wide / widthOf(thai)).toFixed(3));
}
// Press the name, large or in the bar, to read it in Thai and back.
const mark = document.querySelector('.mark'), markName = mark.querySelector('.mark-name');
const names = { en: markName.textContent, th: thai.textContent };
function speak() {
  const toThai = thai.hasAttribute('aria-hidden');
  thai.toggleAttribute('aria-hidden', !toThai);
  english.toggleAttribute('aria-hidden', toThai);
  for (const el of [thai, english]) if (el.hasAttribute('aria-hidden')) el.setAttribute('aria-hidden', 'true');
  markName.textContent = toThai ? names.th : names.en;
  markName.lang = toThai ? 'th' : 'en';
}
name.addEventListener('click', speak);
mark.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (scrollY > innerHeight * .5) scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
  speak();
});

// The photo behind the dots.
const reveal = story.querySelector('.reveal');
function showPhoto(on) {
  story.classList.toggle('show-photo', on);
  reveal.querySelector('b').textContent = on ? 'dots' : 'photo';
}
reveal.addEventListener('click', () => showPhoto(!story.classList.contains('show-photo')));

fitName();
document.fonts.ready.then(fitName);
document.fonts.addEventListener('loadingdone', fitName);
matchMedia('(max-width: 860px)').addEventListener('change', fitName);

readScroll();
addEventListener('scroll', readScroll, { passive: true });
addEventListener('resize', readScroll);
start()
  .catch(error => console.warn('The dot field could not start; the photo stays.', error))
  .finally(() => { document.documentElement.dataset.field = 'ready'; });
