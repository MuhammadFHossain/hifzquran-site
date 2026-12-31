/* What never stops moving, very quietly: a light on the gold, which stays with
   the mouse and wanders slowly by itself where there is none, and the painted
   garden of the first two pages, which sways by a pixel or two. None of it is
   ever on a word: each piece is drawn on a thin canvas of its own that lies on
   the art and under the letters.

   try.js fetches this only when the page is there and at rest, and never with
   Reduce Motion. Everything is whole without it. */

const HEAD = "#version 300 es\nprecision highp float; precision highp int;\n";
// The light on gold: soft round the light, and the single grains of the leaf that happen to face it.
const GOLD = `uniform vec2 P, tilt;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 facing(vec2 p) { return normalize(vec3((P - p) / 250. + tilt, 1.)); }
float grains(vec2 p, float cell, float density, vec3 H) { vec2 id = floor(p / cell); if (hash(id + .37) < 1. - density) return 0.;
  vec3 n = normalize(vec3((vec2(hash(id + 7.1), hash(id + 13.7)) - .5) * 1.7, 1.)); vec2 f = fract(p / cell) - .5;
  return smoothstep(.55, .12, length(f)) * pow(max(dot(n, H), 0.), 70.); }
float close(vec2 p, float r) { vec2 d = p - P; return exp(-dot(d, d) / (2. * r * r)); }
// Brightest right under the light, softer round it, and never so even that the grain is lost.
float lit(vec2 p, float glow) { return (close(p, 55.) * .3 + close(p, 170.) * glow) * (.45 + .55 * hash(floor(p / 1.1) + 3.)); }
// How golden a painted colour is: a warm yellow, neither petal, leaf, paper nor ink.
float golden(vec3 u) { float hi = max(u.r, max(u.g, u.b)), lo = min(u.r, min(u.g, u.b)), warm = (u.g - u.b) / max(u.r - u.b, .01);
  return smoothstep(.25, .45, (hi - lo) / max(hi, .01)) * smoothstep(.5, .62, warm) * smoothstep(1.02, .93, warm) * smoothstep(.3, .5, hi); }
`;
const SHEET = `${HEAD}in vec2 a; out vec2 uv; void main() { uv = a; gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.); }`;
/* The gold of a piece: whatever is gold in a painting. In the opening pages the
   painted garden sways too, the same on both sides: only inside the fields f, and
   less and less towards their edges, the cartouches with a name in them (h) and the
   round that holds the words (c). */
const SHINE = `${HEAD}${GOLD}in vec2 uv; out vec4 o; uniform sampler2D F; uniform vec2 size; uniform float bare, glow, there, time, high; uniform vec4 f1, f2, h1, h2; uniform vec3 c;
float box(vec2 p, vec2 a, vec2 b) { vec2 q = abs(p - (a + b) * .5) - (b - a) * .5; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
void main() {
  vec2 p = uv * size; vec4 under = vec4(0.), u = texture(F, vec2(uv.x, .5 + (uv.y - .5) * high));
  if (c.z > 0.) {
    vec2 q = p / size.x;
    float room = min(max(-box(q, f1.xy, f1.zw), -box(q, f2.xy, f2.zw)), min(length(q - c.xy) - c.z, min(box(q, h1.xy, h1.zw), box(q, h2.xy, h2.zw))));
    if (room > 0.) {
      float x = abs(q.x - .5), side = sign(q.x - .5) * smoothstep(0., .1, x);
      vec2 by = vec2(side * (.62 * sin(time * .55 + q.y * 5. + x * 4.) + .38 * sin(time * .97 + q.y * 10. + x * 9.)), .5 * cos(time * .7 + x * 8. + q.y * 6.));
      u = texture(F, uv + by * .006 * there * smoothstep(0., .08, room) * vec2(1., size.x / size.y), -.7);
      under = u * smoothstep(0., .004, room) * there;
    }
  }
  float m = mix(bare, golden(u.rgb / max(u.a, .01)), u.a);
  if (m < .03) { o = under; return; }
  vec3 H = facing(p);
  float l = clamp(lit(p, glow) + grains(p, 1.25, .55, H) * .95 + grains(p + .5, .8, .45, H) * .65, 0., 1.) * m * there;
  o = vec4(vec3(1., .93, .64) * l, l) + under * (1. - l); }`;
/* The vine in the paper at each side. It grows once along its own stem, each
   flower opening as the vine gets to it, and then it stands in very slow air:
   the stem gives a little, each flower nods by itself, and where the light comes
   by the gold is deeper. The picture is made by vines.py: how much gold, when the
   vine gets there and the flower's beat above; the way to the flower's middle below. */
const VINE = `${HEAD}in vec2 uv; out vec4 o; uniform sampler2D F; uniform vec2 size, P; uniform vec3 ink; uniform float bed, top, late, grown, time, deep; const float GAP = 16.;
ivec2 all; float high;
vec2 mid(vec2 q) { ivec2 i = ivec2(floor(q)); if (i.x < 0 || i.y < 0 || i.x >= all.x || float(i.y) >= high) return vec2(-1.);
  vec3 t = texelFetch(F, i + ivec2(0, int(high + GAP)), 0).rgb; return t.r + t.g == 0. ? vec2(-1.) : q - (t.rg * 255. - 128.) * .5; }
void main() {
  all = textureSize(F, 0); high = (float(all.y) - GAP) * .5; float k = float(all.x) / bed;
  vec2 p = uv * size; p.y -= top;
  float free = smoothstep(0., .5, p.x / bed);                                  // held at the window's edge, freer towards the page
  p += vec2(.62 * sin(time * .52 + p.y * .011 + p.x * .006) + .38 * sin(time * .87 + p.y * .023), .55 * cos(time * .61 + p.x * .021 + p.y * .008)) * (1. + 2.4 * free);
  vec2 q = p * k, m = mid(q); float show = 1.;
  if (q.x < 0. || q.y < 0. || q.x >= float(all.x) || q.y >= high) discard;
  vec2 t = texelFetch(F, ivec2(q), 0).gb;
  if (m.x >= 0.) {
    float open = clamp((grown - late - t.x) / .2, 0., 1.); open = 1. - pow(1. - open, 3.);
    float a = .11 * sin(time * .74 + t.y * 40.) + .9 * (1. - open), s = max(open, .02) * (1. + .025 * sin(time * .6 + t.y * 23.)); vec2 d = (q - m) / s;
    q = m + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)); vec2 n = mid(q);
    show = n.x < 0. || distance(n, m) > 2.5 ? 0. : min(1., open * 1.6);
  } else show = smoothstep(0., .03, grown - late - t.x);
  float g = texture(F, vec2(q.x / float(all.x), q.y / float(all.y))).r * show;
  vec2 away = uv * size - P; g *= deep * (1. + .75 * exp(-dot(away, away) / 28800.));
  o = vec4(ink * g, g); }`;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let gl, sheet, shine, vine, beds = [], pieces = [], lines = [], hushed = false;
const canvases = new Map(), textures = {};

function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  return { p, at: {} };
}
function use(it, values) {
  gl.useProgram(it.p);
  for (const [name, v] of Object.entries(values)) {
    const at = it.at[name] ??= gl.getUniformLocation(it.p, name);
    if (typeof v === "number") gl.uniform1f(at, v);
    else gl[`uniform${v.length}f`](at, ...v);
  }
}
function texture(src) {
  let t = textures[src];
  if (!t) {
    t = textures[src] = {};
    const img = new Image();
    img.src = src;
    img.decode().then(() => createImageBitmap(img, { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" })).then((map) => {
      t.at = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t.at);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
      t.share = map.height / map.width;
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      map.close();
    }).catch(() => {});                               // the picture itself is still there
  }
  if (!t.at) return false;
  gl.bindTexture(gl.TEXTURE_2D, t.at);
  return true;
}

/* Where there is gold in view now. */
// Where the garden of each opening page is, in widths of the page.
const FIELDS = {
  opening: { f1: [.035, .175, .965, 1.86], h1: [.27, .36, .73, .49], c: [.5, 1.02, .49] },
  "opening-indopak": { f1: [.115, .115, .885, .515], f2: [.115, 1.51, .885, 1.645], h1: [.235, .245, .765, .425], h2: [.305, 1.5, .695, 1.65], c: [.5, 1., .01] },
};
const REST = { f1: [0, 0, 0, 0], f2: [0, 0, 0, 0], h1: [9, 9, 9, 9], h2: [9, 9, 9, 9], c: [0, 0, 0] };
export function look() {
  if (!gl) return;
  const all = (s) => [...document.querySelectorAll(s)], shown = ".print:not([inert]) ";
  const next = [
    ...all(`${shown}.painting`).map((img) => ({ host: img.parentNode, src: img.src, after: img, field: FIELDS[/([\w-]+?)(-2)?\.webp/.exec(img.src)[1]], bare: 0, glow: .3 })),
    ...all(`${shown}.band > i:not(:has(svg))`).map((host) => ({ host, src: /url\("(.*?)"\)/.exec(getComputedStyle(host).backgroundImage)[1], bare: /\/band(-base)?\.webp/.test(getComputedStyle(host).backgroundImage) ? 1 : 0, glow: .45 })),
  ];
  for (const p of next) {
    p.canvas = canvases.get(p.host);
    if (!p.canvas) {
      p.canvas = document.createElement("canvas");
      p.canvas.className = "alive";
      p.canvas.ariaHidden = "true";
      canvases.set(p.host, p.canvas);
    }
    const old = pieces.find((x) => x.host === p.host);
    p.born = old?.born;
    p.canvas.style.cssText = "left:0;top:0;width:100%;height:100%";
    if (!p.canvas.isConnected) p.after ? p.after.after(p.canvas) : p.host.append(p.canvas);
  }
  for (const p of pieces) if (!next.some((x) => x.host === p.host)) { p.canvas.remove(); canvases.delete(p.host); }
  pieces = next;
  lines = all(`${shown}.band radialGradient, .grown radialGradient`);
  const stage = document.querySelector(".stage"), art = stage && getComputedStyle(stage), sides = art?.getPropertyValue("--sides").trim().split(" ") ?? [];
  if (!art || (!beds.length && !(parseFloat(getComputedStyle(stage, "::before").width) > 40))) return;           // no room for them beside a phone's page
  if (!beds.length) beds = ["bed", "bed far"].map((name) => { const b = document.createElement("canvas"); b.className = name; b.ariaHidden = "true"; stage.append(b); return b; });
  const next2 = [sides[0], sides[1]].map((n) => n && `art/vine-${n}.webp`), ink = art.getPropertyValue("--vine").match(/[\d.]+/g).map(Number);
  if (next2.join() !== beds.art?.join()) { beds.art = next2; beds.born = null; }          // another mushaf has another vine, and it grows
  beds.ink = ink.slice(0, 3).map((n) => n / 255);
  beds.deep = ink[3];
}
/* one bed of flowers: the foot first, then what hangs from the head, as one plant */
const GROWS = 2.6;                                    // seconds
function vines(now) {
  if (!beds.length || now - (beds.last ?? 0) < 30 || !beds.art.every((a) => !a || texture(a))) return;
  beds.last = now;
  beds.born ??= time;
  const far = beds[1].getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), age = Math.min(1, (time - beds.born) / GROWS);
  for (const b of beds) {
    const r = b === beds[1] ? far : b.getBoundingClientRect(), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (!w || !h) continue;
    if (b.width !== w) b.width = w;
    if (b.height !== h) b.height = h;
    if (sheet.width < w) sheet.width = w;
    if (sheet.height < h) sheet.height = h;
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    beds.art.forEach((a, n) => {
      if (!a) return;
      texture(a);
      const tall = far.width * ((textures[a].share * 600 - 16) / 2 / 600);
      use(vine, { size: [r.width, r.height], P: [b === beds[1] ? r.right - light[0] : light[0] - r.left, light[1] - r.top], ink: beds.ink, bed: far.width, top: n ? 0 : r.height - tall, late: n ? .5 : 0, grown: (1 - (1 - age) ** 1.7) * 1.75, time: time + (b === beds[1] ? 31 : 0), deep: beds.deep });
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    });
    const x = b.pen ??= b.getContext("2d");
    x.clearRect(0, 0, w, h);
    x.drawImage(sheet, 0, sheet.height - h, w, h, 0, 0, w, h);
  }
  const { classList } = beds[0].parentNode; classList.add("lives"); classList.remove("plain");
}

const light = [0, 0];                                 // where it is in the window
let mouse = null, moved = -1e9, time = 0, last = 0, pace = 0;
function frame(now, busy) {
  const still = calm.matches || hushed;
  // Thirty pictures a second are plenty for something so slow, unless the mouse carries the light.
  if (now - last < (now - moved < 600 ? 7 : 30)) return !still || pace > 0;
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  if (busy) return true;
  pace = Math.min(1, Math.max(0, pace + (still ? -dt : dt) / .6));      // it starts and stops in 0.6 seconds
  time += dt * pace;
  const W = innerWidth, H = innerHeight, held = mouse;
  const to = held ? mouse : [W * (.5 + .36 * Math.sin(time * .3)), H * (.46 + .3 * Math.sin(time * .43 + 1))];
  const f = pace * (1 - Math.exp(-dt * (held ? 11 : 1)));
  light[0] += (to[0] - light[0]) * f;
  light[1] += (to[1] - light[1]) * f;
  for (const g of lines) {                             // on a title drawn in lines the light is a brighter gold, where it falls
    const svg = g.ownerSVGElement, r = svg.getBoundingClientRect(), wide = svg.viewBox.baseVal.width, k = wide / (r.width || wide);
    g.setAttribute("cx", ((light[0] - r.left) * k).toFixed(1));
    g.setAttribute("cy", ((light[1] - r.top) * k).toFixed(1));
  }
  const tilt = [.08 * Math.sin(time * .8), .08 * Math.cos(time * .63)];
  for (const p of pieces) {
    const r = p.canvas.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
    if (!texture(p.src)) continue;
    const k = Math.min(devicePixelRatio || 1, p.field ? 2 : 1.5), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (p.canvas.width !== w) p.canvas.width = w;
    if (p.canvas.height !== h) p.canvas.height = h;
    if (sheet.width < w) sheet.width = w;
    if (sheet.height < h) sheet.height = h;
    p.born ??= now;
    const age = still ? 9 : (now - p.born) / 1000;          // by the clock, however few pictures a second there are
    const P = [light[0] - r.left, light[1] - r.top], size = [r.width, r.height];
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // A title's painting covers its place, and what is over is cut off above and below.
    use(shine, { high: p.field ? 1 : Math.min(1, r.height / r.width / textures[p.src].share), P, tilt, size, bare: p.bare, glow: p.glow, there: Math.min(1, age), time, ...REST, ...p.field });
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    const x = p.pen ??= p.canvas.getContext("2d");
    x.clearRect(0, 0, w, h);
    x.drawImage(sheet, 0, sheet.height - h, w, h, 0, 0, w, h);
  }
  vines(now);
  return !still || pace > 0;
}

/* busy: whether a page is turning, which has all the time to itself. Gives back
   what stops and starts it all, or nothing where it cannot be drawn. */
export function start(busy) {
  sheet = document.createElement("canvas");
  gl = sheet.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
  if (!gl) return;
  sheet.addEventListener("webglcontextlost", () => {  // the still pictures come back
    for (const p of pieces) p.canvas.remove();
    for (const b of beds) b.remove();
    const stage = document.querySelector(".stage"); stage?.classList.remove("lives"); stage?.classList.add("plain");
    pieces = beds = [];
    gl = null;
  });
  shine = program(SHEET, SHINE);
  vine = program(SHEET, VINE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.BLEND);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  light[0] = innerWidth * .72;
  light[1] = innerHeight * .12;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouse = [e.clientX, e.clientY]; moved = performance.now(); } }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse = null; });
  let running = false;
  const go = () => { if (!running && gl) { running = true; requestAnimationFrame(step); } };
  const step = (now) => { running = false; if (gl && frame(now, busy())) go(); };
  calm.addEventListener("change", go);
  // The shader is made beside the page while nothing asks for it.
  setTimeout(() => { look(); go(); }, 400);
  return () => { hushed = !hushed; go(); return hushed; };
}
