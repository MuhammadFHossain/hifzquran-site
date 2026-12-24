/* The garden: everything painted that moves. One WebGL canvas lies over the coloured
   ground, and under the pages, the words and the pictures. It holds
     - the woven vine, one plant, from the middle of the top of the page down both sides
       to the middle of its foot;
     - the tall flowers at the sides of a leaf (.garden), which sway;
     - the scrolling stems in the ground, a shade lighter than it.
   A picture with data-mat gets its own thin canvas over it, for the light on its gold;
   the map says where the gold is, and the ink is never in it. The same canvas paints an
   opening page stem by stem, as the app does (paint).

   site.js moves the light and calls Garden.frame. Without WebGL2 or a script the pages keep
   their still paintings (.garden). The vine is the app's own (its Weave),
   with the app's own tiny flowers, art/tiny.webp. */
"use strict";
window.Garden = (function () {
  var TAU = Math.PI * 2, root = document.documentElement;
  // the tiny flowers in art/tiny.webp: kind, colour, radius, place, size, middle (or the foot of a leaf)
  var BOX = [["p","rose",4.2,129,236,61,62,28.0,30.9],["p","rose",3.0,753,236,45,49,22.4,24.5],["p","rose",5.6,341,85,78,78,39.0,39.0],["p","white",4.2,332,169,62,64,30.8,31.5],["p","white",3.0,50,301,47,48,21.8,23.8],["p","white",5.6,76,0,76,82,37.6,40.9],["p","sky",4.2,698,85,65,65,32.1,32.1],["p","sky",3.0,99,301,48,48,24.0,23.7],["p","sky",5.6,94,85,81,81,40.4,40.4],["p","cream",4.2,383,236,62,61,31.3,28.5],["p","cream",3.0,445,301,47,47,23.1,22.0],["p","cream",5.6,421,85,81,78,40.4,39.0],["p","lapis",4.2,192,236,63,62,31.4,30.9],["p","lapis",3.0,800,236,47,49,23.2,24.3],["p","lapis",5.6,260,85,79,79,39.2,39.2],["p","saff",4.2,0,236,63,63,31.3,31.3],["p","saff",3.0,494,301,47,47,22.0,23.0],["p","saff",5.6,0,0,74,83,36.7,41.0],["p","coral",4.2,257,236,61,62,28.8,31.5],["p","coral",3.0,543,301,49,47,24.3,23.1],["p","coral",5.6,154,0,82,82,41.0,41.0],["p","violet",4.2,65,236,62,63,30.9,31.4],["p","violet",3.0,594,301,47,47,24.1,24.3],["p","violet",5.6,177,85,81,80,40.1,39.5],["p","turq",4.2,396,169,64,64,31.9,31.9],["p","turq",3.0,849,236,46,49,23.0,24.3],["p","turq",5.6,238,0,82,82,40.9,40.9],["p","blush",4.2,320,236,61,62,32.1,31.0],["p","blush",3.0,643,301,47,47,24.4,22.9],["p","blush",5.6,504,85,82,78,40.6,38.7],["p","pale",4.2,447,236,64,61,31.8,30.3],["p","pale",3.0,0,301,48,49,23.6,24.0],["p","pale",5.6,588,85,77,77,38.3,38.3],["p","jade",4.2,765,85,65,65,32.0,32.0],["p","jade",3.0,692,301,47,47,22.5,22.3],["p","jade",5.6,322,0,78,82,38.8,40.5],["t","rose",3.3,22,352,30,35,14.5,29.6],["t","coral",3.3,54,352,30,35,14.5,29.6],["t","sky",3.3,86,352,30,35,14.5,29.6],["t","white",3.3,118,352,30,35,14.5,29.6],["t","saff",3.3,150,352,30,35,14.5,29.6],["t","violet",3.3,182,352,30,35,14.5,29.6],["l","green",5.0,821,301,21,42,10.0,35.4],["l","green",5.8,741,301,22,46,9.8,40.2],["l","green",6.6,691,236,24,51,13.8,45.0],["l","green",7.4,572,236,25,56,13.5,49.8],["l","green",8.2,513,236,28,61,10.4,54.6],["l","green",9.0,667,85,29,66,12.3,59.4],["l","sage",5,844,301,21,42,8.5,35.4],["l","sage",6,395,301,23,48,11.3,41.4],["l","sage",7,638,236,25,54,12.7,47.4],["l","sage",8,543,236,27,60,14.3,53.4],["l","gold",3.6,214,352,18,33,9.3,27.0],["l","gold",4.4,0,352,20,38,11.2,31.8],["l","gold",5.2,798,301,21,43,11.1,36.6],["l","gold",6.0,420,301,23,48,9.9,41.4],["l","gold",6.8,665,236,24,52,12.1,46.2]];
  var BRIGHT = ["rose", "white", "sky", "cream", "saff", "coral", "turq", "blush", "pale", "violet"];   // clear on a dark ground
  function pick(k, lo, hi, cols) { return BOX.filter(function (b) { return b[0] === k && b[2] >= lo && b[2] <= hi && (!cols || cols.indexOf(b[1]) >= 0); }); }
  var SMALL = pick("p", 2.9, 4.3, BRIGHT), BIG = pick("p", 4.1, 5.7, BRIGHT), LEAF = pick("l", 3, 6.6), BUD = pick("t", 3, 4);
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rand(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

  // ---- shaders ----
  var HEAD = "#version 300 es\nprecision highp float; precision highp int;\n";
  var VIEW = "uniform vec4 view; vec4 place(vec2 p){ vec2 q = (p - view.xy) / view.zw; return vec4(q.x*2.-1., 1.-q.y*2., 0., 1.); }\n";
  // the light on gold: a soft sheen round the light, and the single grains of the leaf that happen to face it
  var GOLD = "uniform vec2 P; uniform float time; const float PI = 3.14159265;\n" +
    "float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n" +
    "vec3 facing(vec2 p){ return normalize(vec3((P - p) / 360., 1.)); }\n" +
    "float grains(vec2 p, float cell, float density, vec3 H){ vec2 id = floor(p / cell); if (hash(id + .37) < 1. - density) return 0.;\n" +
    "  vec3 n = normalize(vec3((vec2(hash(id + 7.1), hash(id + 13.7)) - .5) * 1.7, 1.)); vec2 f = fract(p / cell) - .5;\n" +
    "  return smoothstep(.55, .12, length(f)) * pow(max(dot(n, H), 0.), 70.); }\n" +
    "float close(vec2 p, float r){ vec2 d = p - P; return exp(-dot(d, d) / (2. * r * r)); }\n";

  var GROUND_V = HEAD + VIEW + "in vec2 a; out vec2 p; void main(){ p = a; gl_Position = place(a); }";
  var GROUND_F = HEAD + "in vec2 p; out vec4 o; uniform sampler2D S; uniform float tile, off; void main(){ float a = texture(S, vec2(p.x, p.y + off) / tile).r * .05; o = vec4(vec3(1., .96, .88) * a, a); }";

  // the woven vine: s runs along it, d across it, N points across it
  var BEND = "uniform float eye, amp, w, tip, len;\n" +
    "float bend(float s){ return 1.1 * sin(s / 118. - time * .62) + .5 * sin(s / 47. + time * .9); }\n";
  var VINE_V = HEAD + VIEW + "in vec2 a; in vec2 q; in vec2 m; out vec2 p, sd, N; void main(){ p = a; sd = q; N = m; gl_Position = place(a); }";
  var VINE_F = HEAD + GOLD + BEND + "in vec2 p, sd, N; out vec4 o; uniform sampler2D G;\n" +
    "void main(){\n" +
    "  float s = sd.x, d = sd.y - bend(s), A = amp * (1. + .08 * sin(s / 31. + time * .5));\n" +
    "  float sn = sin(PI * s / eye), sl = A * PI / eye * cos(PI * s / eye), k = 1. / sqrt(1. + sl * sl), px = fwidth(d) * .75, hw = w * .5;\n" +
    "  vec2 e = vec2(d - A * sn, d + A * sn) * k, c = smoothstep(hw + px, hw - px, abs(e)), ink = smoothstep(hw + .6 + px, hw + .6 - px, abs(e));\n" +
    "  float x = floor(s / eye + .5), at = smoothstep(eye * .24, eye * .14, abs(s - x * eye)); vec2 gap = smoothstep(hw + 1.5 + px, hw + 1.5 - px, abs(e)) * at;\n" +
    "  if (mod(x, 2.) < .5) { c.y *= 1. - gap.x; ink.y *= 1. - gap.x; } else { c.x *= 1. - gap.y; ink.x *= 1. - gap.y; }\n" +
    "  float on = c.x > c.y ? e.x : e.y, near = close(p, 230.), side = dot(N, normalize(P - p + 1e-3)) * on / hw;\n" +
    "  vec3 leaf = texture(G, p / vec2(256., 208.)).rgb, H = facing(p);\n" +
    "  float v = clamp(.52 + .42 * side - .2 * abs(on / hw), 0., 1.); vec3 g = mix(vec3(.50, .33, .10), vec3(1., .90, .62), v) * (.72 + .5 * leaf);\n" +
    "  g += near * vec3(1., .86, .5) * .18 + (grains(p, 1.1, .5, H) * .9 + grains(p + .5, .7, .4, H) * .6) * vec3(1., .94, .74);\n" +
    "  float C = max(c.x, c.y), I = max(ink.x, ink.y) * .8, live = smoothstep(tip, tip - 14., s) * step(s, len);\n" +
    "  float a = C + I * (1. - C); o = vec4(min(g, 1.) * C + vec3(.20, .12, .03) * I * (1. - C), a) * live;\n" +
    "}";

  var TINY_V = HEAD + VIEW + "in vec2 a; in vec2 q; in vec2 m; out vec2 uv, l; void main(){ uv = q; l = m; gl_Position = place(a); }";
  var TINY_F = HEAD + "in vec2 uv, l; out vec4 o; uniform sampler2D F; void main(){ vec4 c = texture(F, uv); o = vec4(min(c.rgb * l.x, c.aaa), c.a) * l.y; }";

  // the tall flowers: a cloth of points that sways, more the higher it is
  var TALL_V = HEAD + VIEW + "in vec2 a; out vec2 uv, p; uniform vec4 rect; uniform float time, seed, rise, big;\n" +
    "void main(){ uv = a; float h = 1. - a.y, k = pow(h, 1.35); vec2 q = rect.xy + a * rect.zw;\n" +
    "  q.x += k * big * (.62 * sin(time * .55 + a.y * 3.1 + seed) + .38 * sin(time * .97 + a.x * 4. + a.y * 7.3 + seed * 2.));\n" +
    "  q.y += h * big * .28 * cos(time * .7 + a.x * 5. + a.y * 5.1 + seed);\n" +
    "  q.y = rect.y + rect.w + (q.y - rect.y - rect.w) * rise; p = q; gl_Position = place(q); }";
  var TALL_F = HEAD + GOLD + "in vec2 uv, p; out vec4 o; uniform sampler2D F, T; uniform float grown; uniform vec4 clip;\n" +
    "void main(){ if (p.y < clip.x || p.y > clip.y) discard; vec4 c = texture(F, uv) * (1. - smoothstep(clip.z, clip.y, p.y) * clip.w); if (c.a < .004) discard;\n" +
    "  float t = grown < 1. ? texture(T, uv).r : 0., show = grown < 1. ? smoothstep(t - .05, t, grown * 1.05) : 1.;\n" +
    "  vec3 u = c.rgb / c.a; float near = close(p, 260.); u *= 1. + .05 * near;\n" +
    // the wire stems are gold: a yellow brown that is neither petal nor leaf
    "  float hi = max(u.r, max(u.g, u.b)), lo = min(u.r, min(u.g, u.b)), warm = (u.g - u.b) / max(u.r - u.b, .01), g = smoothstep(.25, .45, (hi - lo) / max(hi, .01)) * smoothstep(.5, .62, warm) * smoothstep(1.02, .93, warm) * smoothstep(.3, .5, hi);\n" +
    "  vec3 H = facing(p); u += g * (near * .14 * vec3(1., .86, .5) + (grains(p, 1.2, .45, H) + .6 * grains(p + .5, .8, .4, H)) * vec3(1., .94, .74));\n" +
    "  o = vec4(min(u, 1.), 1.) * c.a * show; }";

  // the light on the gold of a picture
  var MAT_V = HEAD + "in vec2 a; out vec2 uv; void main(){ uv = a; gl_Position = vec4(a.x*2.-1., 1.-a.y*2., 0., 1.); }";
  var MAT_F = HEAD + GOLD + "in vec2 uv; out vec4 o; uniform sampler2D M; uniform vec2 size, tilt; void main(){ float m = texture(M, uv).r; if (m < .03) { o = vec4(0.); return; }\n" +
    "  vec2 p = uv * size; vec3 H = normalize(facing(p) + vec3(tilt, 0.)); float near = close(p, 200.);\n" +
    "  float l = clamp(near * .12 + grains(p, 1.25, .55, H) * .95 + grains(p + .5, .8, .45, H) * .65, 0., 1.) * m; o = vec4(vec3(1., .94, .72) * l, l); }";
  // an opening page as it is painted: the finished page (F), in the order of its map (T). Where the map is black nothing is
  // drawn: the words there are the page's own
  var PAINT_F = HEAD + "in vec2 uv; out vec4 o; uniform sampler2D F, T; uniform float grown; void main(){ float t = texture(T, uv).r; if (t < .05) { o = vec4(0.); return; }\n" +
    "  t = clamp((t - .094) / .906, 0., 1.); o = vec4(texture(F, uv).rgb, 1.) * smoothstep(t - .05, t, grown * 1.05); }";
  var cv, gl, prog = {}, buf = {}, tex = {}, quality = 1, W, H, CH, dpr, docH, top = 0;
  var tall = [], vine = null, glints = [], grew = {}, here = false;             // grew: how far each pair of plants is, 0 to 1

  function make(name, vs, fs) {
    var p = gl.createProgram();
    var sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o); return o; });
    ["a", "q", "m"].forEach(function (n, k) { gl.bindAttribLocation(p, k, n); }); gl.linkProgram(p); prog[name] = { p: p, sh: sh };
  }
  function finish(name) {
    var p = prog[name].p; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ": " + gl.getProgramInfoLog(p) + prog[name].sh.map(function (o) { return gl.getShaderInfoLog(o); }).join(" "));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var x = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[x] = gl.getUniformLocation(p, x); }
    prog[name].u = u;
  }
  function use(name) { var o = prog[name]; gl.useProgram(o.p); return o.u; }
  function set1(u, o) { for (var k in o) if (u[k]) { var v = o[k]; if (typeof v === "number") gl.uniform1f(u[k], v); else gl["uniform" + v.length + "f"].apply(gl, [u[k]].concat(v)); } }
  function bind(u, map) { var k = 0; for (var n in map) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, map[n].t); gl.uniform1i(u[n], k++); } }
  // points for a strip or a list of triangles: place, then two pairs more
  function points(name, data, dyn) {
    var b = buf[name] || (buf[name] = { a: gl.createVertexArray(), b: gl.createBuffer() }); gl.bindVertexArray(b.a); gl.bindBuffer(gl.ARRAY_BUFFER, b.b);
    if (data) { gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.STREAM_DRAW : gl.STATIC_DRAW); if (!b.on) { for (var k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 2, gl.FLOAT, false, 24, k * 8); } b.on = true; } }
  }
  function load(src, o) {
    if (tex[src]) return tex[src]; var t = tex[src] = { t: null, ready: false }; o = o || {};
    fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: o.alpha ? "premultiply" : "none", colorSpaceConversion: "none" }); }).then(function (i) {
      if (!gl) return; t.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.alpha);
      gl.texImage2D(gl.TEXTURE_2D, 0, o.grey ? gl.R8 : gl.RGBA, o.grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); var w = o.wrap === "mirror" ? gl.MIRRORED_REPEAT : o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      t.ready = true; t.w = i.width; t.h = i.height; if (i.close) i.close(); if (Garden.wake) Garden.wake();
    }).catch(function () { t.bad = true; if (gl && !/\/(mat|shots)\//.test(src)) stop(); });
    return t;
  }

  // ---- the path of the vine: the right half of a rounded frame, from the middle of its top; the left half is the same turned over.
  // Its corner is the one of the pages, a superellipse of 2.6: ROUND holds it as [length, across, down, the way across] from the level end to the upright one ----
  var ROUND = (function () { var out = [], s = 0, x0 = 0, y0 = 0; for (var k = 0; k <= 64; k++) { var t = k / 64 * TAU / 4, x = Math.pow(Math.sin(t), 2 / 2.6), y = 1 - Math.pow(Math.cos(t), 2 / 2.6); s += Math.hypot(x - x0, y - y0); x0 = x; y0 = y; var nx = Math.pow(x, 1.6), ny = Math.pow(1 - y, 1.6), l = Math.hypot(nx, ny); out.push([s, x, y, -nx / l, ny / l]); } return out; })();
  var LONG = ROUND[64][0];
  function round(t) { t = clamp(t, 0, 1) * LONG; var k = 1; while (k < 64 && ROUND[k][0] < t) k++; var a = ROUND[k - 1], b = ROUND[k], f = (t - a[0]) / (b[0] - a[0]); return a.map(function (v, j) { return v + (b[j] - v) * f; }); }
  function Path(x0, y0, x1, y1, r) {
    var h = this; h.cx = (x0 + x1) / 2; h.x1 = x1; h.y0 = y0; h.y1 = y1; h.r = r = Math.min(r, (x1 - x0) / 2);
    h.a = x1 - r - h.cx; h.b = h.a + r * LONG; h.c = h.b + (y1 - y0 - 2 * r); h.d = h.c + r * LONG; h.L = h.d + h.a;
  }
  Path.prototype.at = function (s) {                       // place, and the way across (inward)
    var h = this, r = h.r, t;
    if (s <= h.a) return [h.cx + s, h.y0, 0, 1];
    if (s <= h.b) { t = round((s - h.a) / (h.b - h.a)); return [h.x1 - r + r * t[1], h.y0 + r * t[2], t[3], t[4]]; }
    if (s <= h.c) return [h.x1, h.y0 + r + s - h.b, -1, 0];
    if (s <= h.d) { t = round((h.d - s) / (h.d - h.c)); return [h.x1 - r + r * t[1], h.y1 - r * t[2], t[3], -t[4]]; }
    return [h.x1 - r - (s - h.d), h.y1, 0, -1];
  };
  Path.prototype.stops = function (lo, hi, end) {          // the places on it where a strip needs a point, between two heights
    var h = this, out = [], k; function add(s) { if (s <= end) out.push(s); }
    if (h.y0 > lo - 60 && h.y0 < hi + 60) add(0);
    if (h.y0 + h.r > lo - 60 && h.y0 < hi + 60) for (k = 0; k <= 24; k++) add(h.a + (h.b - h.a) * k / 24);
    var u = clamp(lo - 60 - h.y0 - h.r + h.b, h.b, h.c), v = clamp(hi + 60 - h.y0 - h.r + h.b, h.b, h.c); if (v > u) { add(u); if (v <= end) add(v); else if (u < end) out.push(end); }
    if (h.y1 > lo - 60 && h.y1 - h.r < hi + 60 && end > h.c) { for (k = 0; k <= 24; k++) add(h.c + (h.d - h.c) * k / 24); add(h.L); }
    return out;
  };
  function strip(path, half, lo, hi, end, flip) {
    var v = [], s = path.stops(lo, hi, end); s.forEach(function (x) { var p = path.at(x), X = flip ? 2 * path.cx - p[0] : p[0], n = flip ? -p[2] : p[2]; [-half, half].forEach(function (d) { v.push(X + n * d, p[1] + p[3] * d, x, d, n, p[3]); }); });
    return v;
  }

  /* What grows on a vine, in order along it: at every crossing a leaf or a bud, in every second opening a flower,
     in the others a pair of leaves. The same on both sides, so left and right match. */
  function dress(v, seed) {
    var r = rand(seed * 991 + 7), any = function (a) { return a[Math.floor(r() * a.length)]; }, last = "", out = [], n = Math.floor(v.end / v.eye), z = v.scale;
    function put(s, d, b, a, k, o) { out.push({ s: s, d: d, b: b, a: a, k: k * z / 6, w: r() * TAU, flower: b[0] === "p", one: o }); }
    for (var k = 0; k <= n; k++) {
      var s = k * v.eye; if (k) { var u = k % 2 ? 1 : -1, bud = k % 5 === 0; put(s, u * .6, any(bud ? BUD : LEAF), Math.PI / 2 + u * (.95 + r() * .35), (bud ? .85 : .78 + r() * .25)); }
      s += v.eye / 2; if (s > v.end) break;
      if (k % 2 === 0) { var f = any(k % 6 === 0 ? BIG : SMALL); while (f[1] === last) f = any(SMALL); last = f[1]; put(s, 0, f, r() * 6, .98 + r() * .12); }
      else [1, -1].forEach(function (g) { put(s, 0, any(LEAF), Math.PI / 2 + g * .4, .62 + r() * .14); });
    }
    put(0, 0, BIG[2], 0, 1.12, true); put(v.end, 0, BIG[5], 0, 1.12, true);
    out.sort(function (a, b) { return a.s - b.s; }); return out;
  }
  function plant(path, scale, tip) {
    var v = { path: path, end: path.L, scale: scale, amp: 4 * scale, w: 1.02 * Math.sqrt(scale), tip: tip };
    // while the page changes its height (a question opens) the vine keeps its number of turns and is only pulled longer
    v.n = Math.max(2, Math.round(v.end / (21 * scale))); if (vine && vine.scale === scale && Math.abs(v.n / vine.n - 1) < .35) v.n = vine.n; v.eye = v.end / v.n; v.items = dress(v, 3); return v;
  }
  // the same sway as in BEND, for the flowers
  function bend(s, t) { return 1.1 * Math.sin(s / 118 - t * .62) + .5 * Math.sin(s / 47 + t * .9); }

  // ---- what is where, measured from the page ----
  function rectOf(el) { var r = el.getBoundingClientRect(), y = window.scrollY; return [r.left, r.top + y, r.right, r.bottom + y]; }
  function measure() {
    W = root.clientWidth; H = window.innerHeight; docH = Math.max(document.body.scrollHeight, root.scrollHeight);
    CH = Math.min(docH, Math.ceil(H * 1.25)); dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    cv.style.height = CH + "px"; var w = Math.round(W * dpr), h = Math.round(CH * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var small = W <= 720, z = small ? .82 : clamp(W / 860, 1.15, 1.7), wide = parseFloat(getComputedStyle(document.body).getPropertyValue("--gut")) || 14;
    tall = [];
    [].forEach.call(document.querySelectorAll(".garden img"), function (img, k) {
      var hold = img.parentNode.tagName === "PICTURE" ? img.parentNode : img, w = hold.offsetWidth, h = w * img.getAttribute("height") / img.getAttribute("width"), set = small && hold !== img && hold.querySelector("source"), src = set ? set.getAttribute("srcset") : img.getAttribute("src");
      // where a page follows, the stems go on behind its round corners, and fade there
      var leaf = img.closest(".leaf, .lost"), r = rectOf(leaf), page = leaf.nextElementSibling, turn = page && page.classList.contains("page") ? parseFloat(getComputedStyle(page).getPropertyValue("--turn")) : 0, foot = r[3] + turn * 1.5;
      tall.push({ src: src, x: k % 2 ? W - w : 0, y: foot - h, w: w, h: h, dir: k % 2 ? -1 : 1, seed: k * 1.7, clip: [r[1], foot, foot - turn * .8 - 1, turn ? 1 : 0], name: hold.dataset.grow && src.replace(/-[lr](-s)?\.webp.*/, ""), grow: hold.dataset.grow });
    });
    var i = wide / 2, r = Math.min(W * .16, small ? 54 : 100); vine = root.dataset.vine === "off" ? null : plant(new Path(i, i, W - i, docH - i, r), z, !vine ? 0 : vine.tip >= vine.end ? 1e6 : vine.tip);
    glints.forEach(function (g) { fit(g); });
  }
  function fit(g) {
    var im = g.img, w = im.offsetWidth, h = im.offsetHeight; if (!w) { g.w = 0; return; }
    var k = Math.min(dpr, 1.5, cv.width / w, cv.height / h), a = Math.round(w * k), b = Math.round(h * k); g.w = w; g.h = h; if (g.c.width !== a) g.c.width = a; if (g.c.height !== b) g.c.height = b;
    g.c.style.cssText = "left:" + im.offsetLeft + "px;top:" + im.offsetTop + "px;width:" + w + "px;height:" + h + "px"; var cs = getComputedStyle(im); ["borderRadius", "cornerShape", "clipPath"].forEach(function (n) { if (cs[n]) g.c.style[n] = cs[n]; });
  }
  // a picture whose gold is lit: put(img, map) makes the canvas over it, or gives it another map
  function light(img, map) {
    var g = glints.filter(function (x) { return x.img === img; })[0];
    if (!g) { g = { img: img, c: document.createElement("canvas") }; g.c.className = "glint"; g.c.setAttribute("aria-hidden", "true"); g.x = g.c.getContext("2d"); img.after(g.c); glints.push(g); }
    if (g.paint) painted(g); g.map = map; g.off = !map; if (W) fit(g); return g;
  }

  // a page is painted over the bare one: page and order are addresses, done is told when it is finished or cannot be done
  function paint(img, page, order, seconds, done) { var g = light(img, (glints.filter(function (x) { return x.img === img; })[0] || {}).map); g.paint = { page: page, order: order, seconds: seconds, done: done }; }
  function painted(g) { var q = g.paint; g.paint = null; [q.page, q.order].forEach(function (u) { if (tex[u] && tex[u].t) gl.deleteTexture(tex[u].t); delete tex[u]; }); q.done(); }

  // starts in small steps, so that a phone can go on scrolling: the shaders are made beside the page where the browser can
  function start(done) {
    cv = document.createElement("canvas"); cv.id = "garden"; cv.setAttribute("aria-hidden", "true");
    try { gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" }); } catch (e) {}
    if (!gl) { done(false); return; }
    make("ground", GROUND_V, GROUND_F); make("vine", VINE_V, VINE_F); make("tiny", TINY_V, TINY_F); make("tall", TALL_V, TALL_F); make("mat", MAT_V, MAT_F); make("paint", MAT_V, PAINT_F);
    var beside = gl.getExtension("KHR_parallel_shader_compile"), left = Object.keys(prog);
    (function next() {
      if (beside && !gl.getProgramParameter(prog[left[0]].p, beside.COMPLETION_STATUS_KHR)) { setTimeout(next, 30); return; }
      try { finish(left.shift()); } catch (e) { if (window.console) console.error(e); done(false); return; }
      if (left.length) setTimeout(next, 0); else { grow(); done(true); }
    })();
  }
  // the still garden comes back: the browser took the canvas away, or a flower could not be fetched
  function stop() { root.classList.remove("gl", "live"); cv.remove(); glints.forEach(function (g) { g.c.remove(); if (g.paint) g.paint.done(); }); gl = null; }
  function grow() {
    if (!root.classList.contains("gl")) [].forEach.call(document.querySelectorAll(".garden [data-grow] img"), function (i) { grew[i.getAttribute("src").replace(/-[lr](-s)?\.webp.*/, "")] = 1; });      // it came late, and the still flowers are there: they do not grow again
    // the cloth: 14 by 20 little squares
    var v = [], X = 14, Y = 20; for (var y = 0; y < Y; y++) for (var x = 0; x < X; x++) [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]].forEach(function (c) { v.push((x + c[0]) / X, (y + c[1]) / Y, 0, 0, 0, 0); });
    points("cloth", new Float32Array(v)); buf.cloth.n = v.length / 6;
    points("unit", new Float32Array([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0]));
    var A = Garden.base; load(A + "scroll.webp", { grey: true, wrap: "mirror" }); load(A + "leaf.webp", { wrap: "repeat" }); load(A + "tiny.webp", { alpha: true });
    cv.addEventListener("webglcontextlost", stop);
    document.body.prepend(cv); root.classList.add("live"); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  }

  // One picture of the garden. s: time in seconds, dt, light [x, y] on the screen, still (Reduce Motion)
  function frame(s) {
    if (!gl) return; var t = s.time, sy = window.scrollY, S = tex[Garden.base + "scroll.webp"], G = tex[Garden.base + "leaf.webp"], F = tex[Garden.base + "tiny.webp"];
    top = clamp(sy - (CH - H) / 2, 0, Math.max(0, docH - CH)); var lo = top, hi = top + CH, Lx = s.light[0], Ly = s.light[1] + sy, view = [0, top, W, CH], P = [Lx, Ly];

    // the gold in the pictures first: each is drawn in a corner of the canvas and handed to its own
    var turn = s.n % 2, seen = 0;
    glints.forEach(function (g, k) {
      if ((g.off && !g.paint) || !g.w) return; var M = tex[g.map], r, Q = g.paint, u; r = g.img.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || r.right < 0 || r.left > W) return;
      if (Q) {
        var A = load(Q.page), B = load(Q.order, { grey: true }); if (s.still || A.bad || B.bad) { painted(g); return; } if (!A.ready || !B.ready) return; Q.born = Q.born || t;
        gl.viewport(0, 0, g.c.width, g.c.height); gl.disable(gl.BLEND); u = use("paint"); points("unit"); bind(u, { F: A, T: B }); var grown = clamp((t - Q.born) / Q.seconds, 0, 1); set1(u, { grown: grown }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
        g.x.clearRect(0, 0, g.c.width, g.c.height); g.x.drawImage(cv, 0, cv.height - g.c.height, g.c.width, g.c.height, 0, 0, g.c.width, g.c.height); if (grown === 1) painted(g); return;
      }
      if (!M) { load(g.map, { grey: true }); return; } if (!M.ready) return; seen++;
      var over = s.light[0] > r.left - 200 && s.light[0] < r.right + 200 && s.light[1] > r.top - 200 && s.light[1] < r.bottom + 200; if (!over && (k + s.n) % 3 && !s.still) return;
      u = use("mat"); gl.viewport(0, 0, g.c.width, g.c.height); gl.disable(gl.BLEND); points("unit"); bind(u, { M: M });
      set1(u, { P: [(s.light[0] - r.left) / r.width * g.w, (s.light[1] - r.top) / r.height * g.h], size: [g.w, g.h], tilt: s.tilt, time: t }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
      g.x.clearRect(0, 0, g.c.width, g.c.height); g.x.drawImage(cv, 0, cv.height - g.c.height, g.c.width, g.c.height, 0, 0, g.c.width, g.c.height);
    });

    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); cv.style.transform = "translate3d(0," + top + "px,0)";
    var u, v;
    if (S.ready) { u = use("ground"); bind(u, { S: S }); set1(u, { view: view, tile: W <= 720 ? 300 : 420, off: -sy * .1 }); points("quad", new Float32Array([0, lo, 0, 0, 0, 0, W, lo, 0, 0, 0, 0, 0, hi, 0, 0, 0, 0, W, hi, 0, 0, 0, 0]), true); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    // the tall flowers
    if (!here && (S.ready || S.bad)) { here = true; cv.className = "here"; }
    // a pair grows in 3.2 seconds, both sides together, from when a third of it is on the screen
    var growing = false; tall.forEach(function (q, k) {
      if (!q.grow || k % 2 || grew[q.name] >= 1) return; var two = [q, tall[k + 1]];
      if (grew[q.name] === undefined && (q.y + q.h * .67 > sy + H || !two.every(function (b) { return load(b.src, { alpha: true }).ready && load(b.grow, { grey: true }).ready; }))) return;
      grew[q.name] = s.still ? 1 : Math.min(1, (grew[q.name] || 0) + s.dt / 3.2); growing = growing || grew[q.name] < 1;
    });
    tall.forEach(function (q) {
      if (q.y > hi + H || q.y + q.h < lo - H) return; var tx = load(q.src, { alpha: true }); if (!tx.ready || q.y > hi || q.y + q.h < lo) return; if (q.grow && grew[q.name] === undefined) return;
      u = use("tall"); var grown = q.grow ? 1 - Math.pow(1 - grew[q.name], 1.5) : 1; bind(u, { F: tx, T: q.grow && tex[q.grow] && tex[q.grow].ready ? tex[q.grow] : tx });
      set1(u, { view: view, P: P, time: t, rect: [q.x - q.dir * 6, q.y, q.w, q.h + 4], seed: q.seed, rise: 1 + clamp((q.y + q.h * .5 - sy - H / 2) / H, -1, 1) * .05, big: W <= 720 ? 3 : 6, grown: grown, clip: q.clip });
      points("cloth"); gl.drawArrays(gl.TRIANGLES, 0, buf.cloth.n);
    });
    // the vine, then what grows on it
    if (!vine) return growing; v = vine; var p = v.path, want = p.b + clamp(sy + H * 1.15 - p.y0 - p.r, 0, 1e9); if (sy + H * 1.15 > p.y1 - p.r) want = p.L + 20;
    if (s.still) v.tip = 1e6; else if (want > v.tip) v.tip += Math.min((want - v.tip) * (1 - Math.exp(-s.dt * 2.6)) + 40 * s.dt, want - v.tip);
    if (G.ready) { u = use("vine"); bind(u, { G: G }); set1(u, { view: view, P: P, time: t, eye: v.eye, amp: v.amp, w: v.w, tip: v.tip, len: v.end });
      [0, 1].forEach(function (f) { var d = strip(p, v.amp + 9, lo, hi, v.end, f); if (d.length < 24) return; points("line", new Float32Array(d), true); gl.drawArrays(gl.TRIANGLE_STRIP, 0, d.length / 6); }); }
    if (F.ready) {
      var d = [];
      for (var k = 0; k < v.items.length; k++) {
        var i = v.items[k]; if (i.s > v.tip) break; var q = p.at(i.s); if (q[1] < lo - 24 || q[1] > hi + 24) continue;
        var grow = clamp((v.tip - i.s) / 70, 0, 1); grow = 1 - Math.pow(1 - grow, 3); var off = i.d + bend(i.s, t), h = Math.atan2(-q[2], q[3]);
        for (var f = 0; f < (i.one ? 1 : 2); f++) {
          var X = q[0] + q[2] * off, Y = q[1] + q[3] * off; if (f) X = 2 * p.cx - X;
          var dx = X - Lx, dy = Y - Ly, near = Math.exp(-(dx * dx + dy * dy) / 16000), a = h + i.a + (i.flower ? .22 : .1) * Math.sin(t * .8 + i.w), z = i.k * grow * (1 + .06 * near), c = Math.cos(a) * z, n = Math.sin(a) * z, m = f ? -1 : 1, b = i.b, li = 1 + near * .06;
          var ax = -b[7], ay = -b[8], bx = b[5] - b[7], by = b[6] - b[8], C = [[ax, ay, 0, 0], [bx, ay, 1, 0], [ax, by, 0, 1], [ax, by, 0, 1], [bx, ay, 1, 0], [bx, by, 1, 1]];
          for (var j = 0; j < 6; j++) { var e = C[j]; d.push(X + m * (e[0] * c - e[1] * n), Y + e[0] * n + e[1] * c, (b[3] + e[2] * b[5]) / 900, (b[4] + e[3] * b[6]) / 390, li, Math.min(1, grow * 1.6)); }
        }
      }
      if (d.length) { u = use("tiny"); bind(u, { F: F }); set1(u, { view: view }); points("tinies", new Float32Array(d), true); gl.drawArrays(gl.TRIANGLES, 0, d.length / 6); }
    }
    return growing;
  }

  return { start: start, measure: measure, frame: frame, light: light, paint: paint, coarse: function (q) { quality = q === 1 ? 1 : quality * q; measure(); }, base: document.currentScript.src.replace(/garden\.js.*/, "art/") };
})();
