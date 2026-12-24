import { arc, disc, face, superAI } from './relief.js';

// The medal case. Each medal is struck from its entry further down the page, with the
// organiser's logo inlaid: the relief is painted as a height map, then lit as metal and hard enamel. Drag to spin it; click to read about it.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shelf = document.querySelector('.medals');
const METAL = { gold: [1, .66, .21], silver: [.88, .9, .93] };
// Outlines in polar form: radius for an angle, 1 at the widest.
const polygon = (n, soft) => a => {
  const s = Math.PI * 2 / n, r = Math.cos(s / 2) / Math.cos((((a % s) + s) % s) - s / 2);
  return Math.pow(Math.pow(r, soft) * .5 + .5 * Math.pow(Math.cos(s / 2) * 1.09, soft), 1 / soft);
};
const SHAPE = {
  round: () => 1,
  hex: polygon(6, 2), octagon: polygon(8, 3), penta: polygon(5, 1.6), square: polygon(4, 1.4),
  bloom: a => .955 + .045 * Math.cos(a * 10), burst: a => .968 + .032 * Math.cos(a * 28), clover: a => .92 + .08 * Math.cos(a * 6),
};
const STEPS = 336;
const radii = shape => {
  const r = Array.from({ length: STEPS }, (_, i) => SHAPE[shape](i / STEPS * Math.PI * 2)), top = Math.max(...r);
  return r.map(v => v / top);
};

/* Relief ------------------------------------------------------------------- */
const tone = (height, polish, enamel) => `rgb(${height * 255} ${polish * 255} ${enamel * 255})`;
function paint(size, draw, base = tone(.62, 1, 0)) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.scale(size / 2000, size / 2000);
  draw(g);
  return c;
}
const blank = (g, edge, inset) => {
  g.beginPath();
  edge.forEach((r, i) => { const a = i / STEPS * Math.PI * 2; g.lineTo(Math.sin(a) * (r * 1000 - inset), -Math.cos(a) * (r * 1000 - inset)); });
  g.closePath();
  g.fill();
};
const fit = (g, text, weight, size, width) => {
  g.font = `${weight} ${size}px ${face}`;
  const w = g.measureText(text).width;
  if (w > width) g.font = `${weight} ${size *= width / w}px ${face}`;
  return size;
};
const inner = m => Math.min(800, Math.min(...m.edge) * 1000 - 118);
// The organiser's logo, centred in the disc and scaled so its corners stay inside.
function logoBox(m) {
  const k = inner(m) / 800, { naturalWidth: w, naturalHeight: h } = m.logo, s = m.span * k / Math.max(w, h);
  const x = w * s, y = h * s, room = Math.min(1, (inner(m) - 215 * k) * 2 * .97 / Math.hypot(x * .9, y * .9));
  return [-x * room / 2, -y * room / 2, x * room, y * room];
}
function silhouette(img, colour) {
  const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
function front(g, m) {
  const D = inner(m), k = D / 800;
  g.fillStyle = tone(.4, 1, 1); blank(g, m.edge, 78);
  g.fillStyle = tone(.66, 1, 0); disc(g, D);
  g.fillStyle = tone(.4, 0, 0); disc(g, D - 20 * k);
  g.fillStyle = tone(.66, 1, 0); disc(g, D - 176 * k);
  g.fillStyle = tone(.4, 1, 1); disc(g, D - 198 * k);
  g.fillStyle = tone(.8, 1, 0);
  arc(g, m.name.toUpperCase(), { r: D - 98 * k, size: 106 * k, weight: 750, track: .06, span: 3.9 });
  arc(g, `${m.place} ${m.word}`.trim().toUpperCase(), { r: D - 98 * k, at: Math.PI, size: 122 * k, weight: 850, under: true, track: .08, span: 1.5 });
  const [x, y, w, h] = logoBox(m);
  if (m.inlay === 'inlay') { // a raised wire around each field of enamel
    const wire = silhouette(m.logo, tone(.66, 1, 0));
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, d = 13 * k; g.drawImage(wire, x + Math.cos(a) * d, y + Math.sin(a) * d, w, h); }
  }
  g.drawImage(silhouette(m.logo, m.inlay === 'metal' ? tone(.7, 1, 0) : m.inlay === 'flat' ? tone(.5, 1, 1) : tone(.44, 1, 1)), x, y, w, h);
}
// The enamel colours, in the same place as the relief.
function colours(g, m) {
  g.fillStyle = m.disc; disc(g, inner(m) - 180 * inner(m) / 800);
  if (m.logo && m.inlay !== 'metal') g.drawImage(m.logo, ...logoBox(m));
}
function back(g, m) {
  g.fillStyle = tone(.34, 0, 0); blank(g, m.edge, 88);
  const words = m.name.split(' ').reduce((all, w) => {
    const i = all.length - 1;
    if (all[i] && (all[i] + ' ' + w).length <= 16) all[i] += ' ' + w; else all.push(w);
    return all;
  }, []);
  const step = 148, top = -(words.length * step) / 2 + 40;
  g.fillStyle = tone(.85, 1, 0);
  g.textAlign = 'center';
  words.forEach((l, i) => { fit(g, l, 700, 126, 1220); g.fillText(l, 0, top + i * step); });
  g.fillRect(-90, top + words.length * step - 62, 180, 9);
  fit(g, m.date, 600, 96, 900);
  g.fillText(m.date, 0, top + words.length * step + 78);
}

/* Renderer ----------------------------------------------------------------- */
const QUAD = `#version 300 es
out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
// Rounds the painted steps into struck edges, and keeps a wider blur for shadow and occlusion.
const PRESS = `#version 300 es
precision highp float;
uniform sampler2D uSrc; uniform vec2 uDir; uniform float uFirst; in vec2 uv; out vec4 o;
void main() {
  vec4 sum = vec4(0.), w = vec4(0.);
  for (int i = -16; i <= 16; i++) {
    float x = float(i); vec4 s = texture(uSrc, uv + uDir * x), k = exp(-x * x / vec4(4.2, 110., 1.1, 1.1));
    sum += (uFirst > .5 ? s.rrgb : s) * k; w += k;
  }
  o = sum / w;
}`;
const VERT = `#version 300 es
in vec3 aPos, aNor; uniform mat3 uTurn; out vec3 vPos, vNor, vAt;
void main() {
  vPos = aPos; vNor = aNor; vAt = uTurn * aPos;
  float d = 6.4; gl_Position = vec4(vAt.xy * d * .9, (d - vAt.z) * .2 - 1.1, d - vAt.z);
}`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uFront, uBack, uInk; uniform mat3 uTurn; uniform vec3 uMetal; uniform float uRays, uPlain;
in vec3 vPos, vNor, vAt; out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float box(vec3 d, vec3 c, vec2 half_, float soft) {
  c = normalize(c); float z = dot(d, c); if (z <= 0.) return 0.;
  vec3 u = normalize(cross(vec3(0, 1, .01), c)), v = cross(c, u);
  vec2 q = abs(vec2(dot(d, u), dot(d, v)) / z) - half_;
  return smoothstep(soft, -soft, max(q.x, q.y)) * smoothstep(0., .25, z);
}
// A dark photo studio with softboxes; roughness widens their edges.
vec3 studio(vec3 d, float rough) {
  float s = .05 + rough * .95, spread = 1. / (1. + rough * 1.1);
  vec3 c = mix(vec3(.025, .026, .032), vec3(.62, .63, .66), smoothstep(-.55, .85, d.y * .8 - d.x * .5));
  c += vec3(1., .98, .95) * 2.5 * spread * box(d, vec3(-.55, .72, .62), vec2(.42, .3), s);
  c += vec3(.95, .97, 1.) * 1.7 * spread * box(d, vec3(.95, .12, .38), vec2(.13, .8), s);
  c += vec3(1., .96, .9) * .95 * spread * box(d, vec3(-.95, -.25, .3), vec2(.1, .7), s);
  c += vec3(1.) * .55 * spread * box(d, vec3(.15, -.9, .5), vec2(.9, .12), s);
  c *= 1. - .72 * box(d, vec3(.12, -.12, 1.), vec2(.16, .5), .1 + s * .5) * (1. - rough);
  return c;
}
void main() {
  vec3 V = normalize(vec3(0., 0., 6.4) - vAt), n = normalize(vNor), smoothN = n;
  float polish = 1., enamel = 0., hollow = 1., r = length(vPos.xy);
  float side = sign(vPos.z);
  if (abs(vNor.z) > .999) {
    vec2 uv = vec2(vPos.x * side, vPos.y) * .5 + .5;
    vec2 e = vec2(1.3) / vec2(textureSize(uFront, 0));
    #define T(q) (side > 0. ? texture(uFront, q) : texture(uBack, q))
    vec4 t = T(uv);
    vec2 slope = vec2(T(uv + vec2(e.x, 0)).r - T(uv - vec2(e.x, 0)).r, T(uv + vec2(0, e.y)).r - T(uv - vec2(0, e.y)).r);
    vec2 swell = vec2(T(uv + vec2(e.x * 3., 0)).g - T(uv - vec2(e.x * 3., 0)).g, T(uv + vec2(0, e.y * 3.)).g - T(uv - vec2(0, e.y * 3.)).g);
    polish = t.b; enamel = side > 0. ? smoothstep(.35, .65, t.a) : 0.;
    float sand = (1. - polish) * (1. - enamel);
    vec2 g = vPos.xy * 210.;
    vec2 pit = (vec2(grain(g), grain(g + 71.3)) - .5) + .6 * (vec2(grain(g * 2.1), grain(g * 2.1 + 9.7)) - .5);
    vec2 hair = (vec2(grain(vPos.xy * vec2(9., 210.)), grain(vPos.xy * vec2(190., 8.))) - .5) * .035;
    slope += swell * .62 * polish * (1. - enamel); // rims and figures are pillowed, not flat
    vec2 q = -slope * 4.6 * (1. - enamel * .55) + pit * .36 * sand + hair * polish * (1. - enamel);
    q += vPos.xy * .3 * (1. - sand * .5); // a slight dome, so the light travels
    n = normalize(vec3(q.x * (1.), q.y, side));
    if (side < 0.) n = normalize(vec3((-slope.x * -4.6) + pit.x * .36 * sand + vPos.x * .3 * (1. - sand * .5), q.y, side));
    vec2 toward = vec2(-.55, .8) * .011;
    float shade = max(0., T(uv + toward * vec2(side, 1.)).g - t.r);
    hollow = (1. - 1.25 * max(0., t.g - t.r)) * (1. - 1.5 * shade) * mix(1., .74 + .3 * pit.x, sand);
    smoothN = normalize(vec3(vPos.xy * .42 - slope * 1.2, side));
  }
  n = normalize(uTurn * n); smoothN = normalize(uTurn * smoothN);
  if (dot(n, V) < .02) n = normalize(n + V * (.02 - dot(n, V)));
  float rough = mix(.62, .13, polish), nv = max(dot(n, V), 0.);
  vec3 F = uMetal + (1. - uMetal) * pow(1. - nv, 5.);
  vec3 c = F * (studio(reflect(-V, n), rough) * mix(.92, 1.08, polish) + .5 * mix(.7, 0., polish) * max(0., dot(n, normalize(vec3(-.5, .75, .6)))));
  // Tarnish settles where the metal is low.
  c *= mix(vec3(1.), mix(vec3(1.), uMetal, .5), clamp((1. - hollow) * 1.6, 0., 1.)) * clamp(hollow, .12, 1.1);
  if (enamel > 0.) {
    // Glass over an engine-turned ground, then a clear polished surface.
    vec3 ink = pow(texture(uInk, vPos.xy * .5 + .5).rgb, vec3(2.2));
    float pale = smoothstep(.45, .9, dot(ink, vec3(.333)));
    float a = atan(vPos.y, vPos.x), fan = sin(a * uRays), px = fwidth(a * uRays);
    fan = mix(fan, 0., smoothstep(.8, 2.4, px)) * step(uPlain, r); // logos sit on plain glass
    vec3 under = normalize(uTurn * normalize(vec3(vec2(-sin(a), cos(a)) * fan * mix(.17, .025, pale) + vPos.xy * .34, 1.)));
    float glow = dot(studio(reflect(-V, under), .4), vec3(.333));
    vec3 deep = ink * mix(.14 + 1.25 * glow, .62 + .45 * glow, pale) + ink * ink * .4 * glow * (1. - pale);
    float fres = .045 + .955 * pow(1. - max(dot(smoothN, V), 0.), 5.);
    vec3 e = deep * clamp(hollow, .3, 1.) + fres * studio(reflect(-V, smoothN), .02) * 2.;
    c = mix(c, e, enamel);
  }
  c *= 1.2;
  c = clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.);
  o = vec4(pow(c, vec3(1. / 2.2)), 1.);
}`;

function mint() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const deep = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.bindAttribLocation(p, 1, 'aNor');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return { p, u: name => gl.getUniformLocation(p, name) };
  };
  const press = program(QUAD, PRESS), coin = program(VERT, FRAG), flat = gl.createVertexArray();
  const texture = (size, mip) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (size) gl.texImage2D(gl.TEXTURE_2D, 0, deep ? gl.RGBA16F : gl.RGBA8, size, size, 0, gl.RGBA, deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  function strike(art) {
    const size = art.width, src = texture(0), half = texture(size), out = texture(size, true), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.useProgram(press.p);
    gl.bindVertexArray(flat);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, size, size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (const [from, to, x, y] of [[src, half, 1, 0], [half, out, 0, 1]]) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
      gl.bindTexture(gl.TEXTURE_2D, from);
      gl.uniform2f(press.u('uDir'), x / size, y / size);
      gl.uniform1f(press.u('uFirst'), x);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindTexture(gl.TEXTURE_2D, out);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb); gl.deleteTexture(src); gl.deleteTexture(half);
    return out;
  }
  function tint(art) {
    const t = texture(0, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  // A blank with a rounded edge, cut to the outline.
  function blankMesh(edge) {
    const T = .06, B = .022, data = [], at = i => { const a = i / STEPS * Math.PI * 2, r = edge[(i + STEPS) % STEPS]; return [Math.sin(a) * r, Math.cos(a) * r]; };
    const rings = [];
    for (let j = 0; j <= 10; j++) {
      const t = j <= 5 ? j / 5 * Math.PI / 2 : (j - 1) / 5 * Math.PI / 2 - Math.PI / 5 * 0, up = j <= 5;
      const a = up ? t : (j - 6) / 4 * Math.PI / 2 + Math.PI / 2;
      rings.push([Math.sin(a) * B - B, Math.cos(a) * B + (up ? T - B : B - T), Math.sin(a), Math.cos(a)]);
    }
    const P = [], out = [];
    for (let i = 0; i < STEPS; i++) {
      const [x0, y0] = at(i - 1), [x1, y1] = at(i + 1), l = Math.hypot(x1 - x0, y1 - y0);
      P.push(at(i)); out.push([-(y1 - y0) / l, (x1 - x0) / l]);
    }
    const v = (i, [inset, z, side, up]) => { i %= STEPS; data.push(P[i][0] + out[i][0] * inset, P[i][1] + out[i][1] * inset, z, out[i][0] * side, out[i][1] * side, up); };
    for (let i = 0; i < STEPS; i++) {
      for (let j = 0; j < 10; j++) { v(i, rings[j]); v(i, rings[j + 1]); v(i + 1, rings[j]); v(i + 1, rings[j]); v(i, rings[j + 1]); v(i + 1, rings[j + 1]); }
      for (const [s, ring] of [[1, rings[0]], [-1, rings[10]]]) { data.push(0, 0, s * T, 0, 0, s); v(i, ring); v(i + 1, ring); }
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12); }
    return { vao, count: data.length / 6 };
  }
  return {
    canvas,
    make: m => ({ mesh: blankMesh(m.edge), front: strike(paint(768, g => (m.real ? superAI(g, tone) : front(g, m)))), back: strike(paint(512, g => back(g, m))), metal: METAL[m.metal], plain: m.inlay === 'metal' ? 0 : inner(m) / 1000, ink: tint(paint(768, g => colours(g, m), m.colour)) }),
    shoot(k, size, yaw, pitch) {
      if (canvas.width !== size) canvas.width = canvas.height = size;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
      gl.viewport(0, 0, size, size);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(coin.p);
      gl.uniformMatrix3fv(coin.u('uTurn'), false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
      gl.uniform3fv(coin.u('uMetal'), k.metal);
      gl.uniform1f(coin.u('uRays'), 72);
      gl.uniform1f(coin.u('uPlain'), k.plain);
      [k.front, k.back, k.ink].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(coin.u(['uFront', 'uBack', 'uInk'][i]), i); });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(k.mesh.vao);
      gl.drawArrays(gl.TRIANGLES, 0, k.mesh.count);
    },
  };
}

/* The case ----------------------------------------------------------------- */
const coins = [...document.querySelectorAll('.entry[data-medal]')].map((entry, n) => {
  const [metal, shape, colour, middle] = entry.dataset.medal.split(' '), [inlay, span] = (entry.dataset.inlay ?? '').split(' ');
  let logo = null;
  if (entry.dataset.logo) { logo = new Image(); logo.src = entry.dataset.logo; }
  const result = entry.querySelector('.award-result');
  const m = {
    metal, colour, disc: middle, logo, inlay, span: +span, edge: radii(shape), real: entry.id === 'super-ai-2022',
    place: result.firstChild.textContent.trim(), word: result.querySelector('small')?.textContent ?? '',
    name: entry.querySelector('.entry-title').textContent.trim(), date: entry.querySelector('.entry-date').textContent.trim(),
  };
  const el = document.createElement('a'), coin = document.createElement('span'), label = document.createElement('span');
  const title = document.createElement('b'), when = document.createElement('small');
  el.className = 'medal';
  el.href = `#${entry.id}`;
  el.draggable = false;
  coin.className = 'coin';
  title.textContent = m.name;
  when.textContent = m.date;
  label.append(title, when);
  el.append(coin, label);
  shelf.append(el);
  return { m, el, coin, id: entry.id, turn: still ? 0 : -540 - n * 50, speed: 0, tilt: 0, lean: 0, aim: 0, n, awake: still };
});
shelf.hidden = false;

// Without WebGL the case shows photographs of the same medals.
const photos = () => { for (const c of coins) { const i = new Image(); i.src = `assets/medals/${c.id}.webp`; i.alt = ''; i.draggable = false; c.coin.replaceChildren(i); } };

await Promise.race([Promise.all([...[600, 700, 800].map(w => document.fonts.load(`${w} 40px Inter`)), ...coins.map(c => c.m.logo?.decode())]), new Promise(r => setTimeout(r, 4000))]).catch(() => {});
let press = null;
try {
  press = mint();
  if (press) for (const c of coins) {
    c.k = press.make(c.m);
    const view = document.createElement('canvas');
    c.coin.append(view);
    c.view = view.getContext('2d');
  }
} catch (error) { console.warn('The medals could not be struck; showing photographs.', error); press = null; }
if (press) run(); else photos();
document.documentElement.dataset.medals = 'ready';

function run() {
  let held = null, visible = false, raf = 0, before = 0, live = true;
  const wake = () => { if (!raf && live) raf = requestAnimationFrame(draw); };
  press.canvas.addEventListener('webglcontextlost', () => { live = false; photos(); });
  function draw(now) {
    raf = 0;
    if (!live) return;
    const dt = Math.min(.034, (now - before) / 1000 || .016);
    before = now;
    const size = Math.round(coins[0].coin.clientWidth * 1.16 * Math.min(2, Math.max(1.5, devicePixelRatio)));
    if (!size) return; // hidden in machine view; coming back into sight wakes it
    for (const c of coins) {
      if (!c.awake) continue;
      if (held?.c !== c) {
        // Friction while it is fast, then a spring to whichever face is nearer.
        const rest = Math.abs(c.speed) > 420 ? null : Math.round(c.turn / 360) * 360;
        c.speed += (rest === null ? -c.speed * 1.1 : (rest - c.turn) * 26 - c.speed * 4.2) * dt;
        c.turn += c.speed * dt;
      }
      c.lean += (c.aim - c.lean) * Math.min(1, dt * 8);
      c.nod = (c.nod ?? 0) + (c.tilt - (c.nod ?? 0)) * Math.min(1, dt * 8);
      const sway = still ? -12 : Math.sin(now / 1500 + c.n * .9) * 13;
      const rock = still ? 4 : Math.cos(now / 1900 + c.n * 1.3) * 5;
      press.shoot(c.k, size, (c.turn + c.lean * 26 + sway) * Math.PI / 180, (c.nod * 16 + rock) * Math.PI / 180);
      const v = c.view.canvas;
      if (v.width !== size) v.width = v.height = size; else c.view.clearRect(0, 0, size, size);
      c.view.drawImage(press.canvas, 0, 0);
    }
    if (visible && !still) wake();
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(shelf);
  const arrive = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) {
      const c = coins.find(k => k.el === e.target);
      setTimeout(() => { c.awake = true; }, (c.n % 4) * 90);
      arrive.unobserve(e.target);
    }
  }, { threshold: .2 });
  if (still) addEventListener('resize', wake);
  for (const c of coins) {
    arrive.observe(c.el);
    c.el.addEventListener('dragstart', e => e.preventDefault());
    c.el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || held) return;
      const r = c.coin.getBoundingClientRect();
      c.aim = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
      c.tilt = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
    });
    c.el.addEventListener('pointerleave', () => { c.aim = 0; c.tilt = 0; });
    c.coin.addEventListener('pointerdown', e => { if (!e.button && !still) held = { c, x: e.clientX, t: e.timeStamp, moved: 0 }; });
    c.el.addEventListener('click', e => { if (c.spun) { e.preventDefault(); c.spun = false; } else if (!still) c.speed += 700; });
  }
  addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - held.x, dt = Math.max(.008, (e.timeStamp - held.t) / 1000);
    held.moved += Math.abs(dx);
    held.c.turn += dx * 1.3;
    held.c.speed = held.c.speed * .5 + Math.max(-2600, Math.min(2600, dx * 1.3 / dt)) * .5;
    held.x = e.clientX;
    held.t = e.timeStamp;
  });
  const drop = () => { if (held) { held.c.spun = held.moved > 6; const { c } = held; setTimeout(() => { c.spun = false; }, 60); held = null; } };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  wake();
}
