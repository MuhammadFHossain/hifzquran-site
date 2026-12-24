/* The garden: everything painted that moves. One WebGL canvas lies over the coloured
   ground and the paper, and under the words and pictures. It holds
     - the woven vine, one plant, from the middle of the top of the page down both sides
       to the middle of its foot, and the smaller vines round a card (data-vine);
     - the tall flowers at the sides of a leaf (.garden), which lean in the wind;
     - the scrolling stems in the ground, and gold dust, seen where the light falls;
     - the light on every gold edge.
   A picture with data-mat gets its own thin canvas over it, for the light on its gold;
   the map says where the gold is, and the ink is never in it.

   site.js moves the light and calls Garden.frame. Without WebGL2 or a script the pages keep
   their still paintings (.garden) and gold edges. The vine is the app's own (its Weave),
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
    "float close(vec2 p, float r){ vec2 d = p - P; return exp(-dot(d, d) / (2. * r * r)); }\n" +
    "float box(vec2 p, vec4 b, float r){ vec2 c = (b.xy + b.zw) * .5, h = (b.zw - b.xy) * .5 - r, q = abs(p - c) - h; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }\n";

  var GROUND_V = HEAD + VIEW + "in vec2 a; out vec2 p; void main(){ p = a; gl_Position = place(a); }";
  var GROUND_F = HEAD + GOLD + "in vec2 p; out vec4 o; uniform sampler2D S, G; uniform vec4 page; uniform float rad, tile, R, star, sweep; uniform vec2 off; uniform vec4 T[24]; uniform int n;\n" +
    "void main(){\n" +
    "  float paper = 1. - smoothstep(-6., -3., box(p, page, rad)); if (p.y < sweep) paper = 0.;\n" +
    "  float near = close(p, R), keep = 1.; for (int i = 0; i < n; i++) keep = min(keep, smoothstep(0., 56., box(p, T[i], 6.)));\n" +
    "  float s = texture(S, (p + off) / tile).r; vec3 leaf = texture(G, p / vec2(256., 208.)).rgb, H = facing(p);\n" +
    "  float g = grains(p, 1.7, .22, H); vec3 gold = leaf * 1.12 + g * vec3(1., .93, .72);\n" +
    // the coloured ground: stems a shade lighter than it, gold where the light falls, and a warm glow
    "  float a1 = s * .05, a2 = s * near * keep * .9; vec3 c = vec3(1., .96, .88) * a1 * (1. - a2) + gold * a2; float a = a1 * (1. - a2) + a2;\n" +
    "  c += vec3(1., .80, .46) * near * .085;\n" +
    "  vec2 id = floor(p / 5.); float h = hash(id + 3.3), tw = .5 + .5 * sin(time * (.5 + h * 1.7) + h * 90.), dot5 = smoothstep(.34, .05, length(fract(p / 5.) - .5 + (vec2(hash(id + 1.), hash(id + 2.)) - .5) * .5));\n" +
    "  float dust = step(.982, h) * dot5 * tw * keep * (near * 1.1 + star); c += dust * vec3(1., .9, .66); a = max(a, dust);\n" +
    // the paper: the same stems in gold leaf, only where the light falls
    "  float b2 = s * near * keep * .62; vec3 cp = (leaf * 1.02 + g * vec3(1., .95, .8) * .8) * b2;\n" +
    "  o = mix(vec4(c, a), vec4(cp, b2), paper);\n" +
    "}";

  // the woven vine: s runs along it, d across it, N points across it
  var BEND = "uniform float eye, amp, w, tip, len, taper; uniform vec4 pluck[2];\n" +
    "float bend(float s){ float b = 1.1 * sin(s / 118. - time * .62) + .5 * sin(s / 47. + time * .9);\n" +
    "  for (int i = 0; i < 2; i++) { float d = s - pluck[i].x; b += pluck[i].y * exp(-pluck[i].z * 1.7) * sin(pluck[i].z * 13. - abs(d) / 17.) * exp(-d * d / (2. * pow(50. + pluck[i].z * 240., 2.))); } return b; }\n";
  var VINE_V = HEAD + VIEW + "in vec2 a; in vec2 q; in vec2 m; out vec2 p, sd, N; void main(){ p = a; sd = q; N = m; gl_Position = place(a); }";
  var VINE_F = HEAD + GOLD + BEND + "in vec2 p, sd, N; out vec4 o; uniform sampler2D G;\n" +
    "void main(){\n" +
    "  float s = sd.x, d = sd.y - bend(s), A = amp * (1. + .08 * sin(s / 31. + time * .5)) * (taper > 0. ? pow(clamp((len - s) / taper, 0., 1.), .7) : 1.);\n" +
    "  float sn = sin(PI * s / eye), sl = A * PI / eye * cos(PI * s / eye), k = 1. / sqrt(1. + sl * sl), px = fwidth(d) * .75, hw = w * .5;\n" +
    "  vec2 e = vec2(d - A * sn, d + A * sn) * k, c = smoothstep(hw + px, hw - px, abs(e)), ink = smoothstep(hw + .6 + px, hw + .6 - px, abs(e));\n" +
    "  float x = floor(s / eye + .5), at = smoothstep(eye * .24, eye * .14, abs(s - x * eye)); vec2 gap = smoothstep(hw + 1.5 + px, hw + 1.5 - px, abs(e)) * at;\n" +
    "  if (mod(x, 2.) < .5) { c.y *= 1. - gap.x; ink.y *= 1. - gap.x; } else { c.x *= 1. - gap.y; ink.x *= 1. - gap.y; }\n" +
    "  float on = c.x > c.y ? e.x : e.y, near = close(p, 230.), side = dot(N, normalize(P - p + 1e-3)) * on / hw;\n" +
    "  vec3 leaf = texture(G, p / vec2(256., 208.)).rgb, H = facing(p);\n" +
    "  float v = clamp(.52 + .42 * side - .2 * abs(on / hw), 0., 1.); vec3 g = mix(vec3(.50, .33, .10), vec3(1., .90, .62), v) * (.72 + .5 * leaf);\n" +
    "  g += near * vec3(1., .86, .5) * .55 + (grains(p, 1.1, .5, H) * .9 + grains(p + .5, .7, .4, H) * .6) * vec3(1., .94, .74);\n" +
    "  float C = max(c.x, c.y), I = max(ink.x, ink.y) * .8, live = smoothstep(tip, tip - 14., s) * step(s, len);\n" +
    "  float a = C + I * (1. - C); o = vec4(min(g, 1.) * C + vec3(.20, .12, .03) * I * (1. - C), a) * live;\n" +
    "}";

  var TINY_V = HEAD + VIEW + "in vec2 a; in vec2 q; in vec2 m; out vec2 uv, l; void main(){ uv = q; l = m; gl_Position = place(a); }";
  var TINY_F = HEAD + "in vec2 uv, l; out vec4 o; uniform sampler2D F; void main(){ vec4 c = texture(F, uv); o = vec4(min(c.rgb * l.x, c.aaa), c.a) * l.y; }";

  // the tall flowers: a cloth of points that sways, more the higher it is; the wind from the mouse parts it
  var TALL_V = HEAD + VIEW + "in vec2 a; out vec2 uv, p; uniform vec4 rect; uniform vec2 P, wind; uniform float time, seed, lean, rise, big;\n" +
    "void main(){ uv = a; float h = 1. - a.y, k = pow(h, 1.35); vec2 q = rect.xy + a * rect.zw;\n" +
    "  q.x += k * big * (.62 * sin(time * .55 + a.y * 3.1 + seed) + .38 * sin(time * .97 + a.x * 4. + a.y * 7.3 + seed * 2.)) + k * lean;\n" +
    "  q.y += h * big * .28 * cos(time * .7 + a.x * 5. + a.y * 5.1 + seed);\n" +
    "  vec2 r = q - P; float f = exp(-dot(r, r) / 42000.) * smoothstep(0., .3, h); q += f * (wind + normalize(r + 1e-3) * 9.);\n" +
    "  q.y = rect.y + rect.w + (q.y - rect.y - rect.w) * rise; p = q; gl_Position = place(q); }";
  var TALL_F = HEAD + GOLD + "in vec2 uv, p; out vec4 o; uniform sampler2D F, T; uniform float grown, rad; uniform vec4 clip, page;\n" +
    "void main(){ if (p.y < clip.x || p.y > clip.y) discard; vec4 c = texture(F, uv) * (1. - smoothstep(clip.z, clip.y, p.y) * clip.w); c *= smoothstep(-.5, .5, box(p, page, rad) - 1.); if (c.a < .004) discard;\n" +
    "  float t = grown < 1. ? texture(T, uv).r : 0., show = grown < 1. ? smoothstep(t - .05, t, grown * 1.05) : 1.;\n" +
    "  vec3 u = c.rgb / c.a; float near = close(p, 260.); u *= 1. + .16 * near;\n" +
    // the wire stems are gold: a yellow brown that is neither petal nor leaf
    "  float hi = max(u.r, max(u.g, u.b)), lo = min(u.r, min(u.g, u.b)), warm = (u.g - u.b) / max(u.r - u.b, .01), g = smoothstep(.25, .45, (hi - lo) / max(hi, .01)) * smoothstep(.5, .62, warm) * smoothstep(1.02, .93, warm) * smoothstep(.3, .5, hi);\n" +
    "  vec3 H = facing(p); u += g * (near * .42 * vec3(1., .86, .5) + (grains(p, 1.2, .45, H) + .6 * grains(p + .5, .8, .4, H)) * vec3(1., .94, .74));\n" +
    "  o = vec4(min(u, 1.), 1.) * c.a * show; }";

  // the light on a gold edge or on the gold of a picture
  var RIM_F = HEAD + GOLD + "in vec2 p, sd, N; out vec4 o; uniform float w; void main(){ vec3 H = facing(p); float m = smoothstep(w, w - .8, abs(sd.y)), near = close(p, 240.);\n" +
    "  float l = clamp(near * .55 + grains(p, 1.3, .5, H) * .95 + grains(p + .5, .8, .4, H) * .6, 0., 1.) * m; o = vec4(vec3(1., .93, .70) * l, l); }";
  var MAT_V = HEAD + "in vec2 a; out vec2 uv; void main(){ uv = a; gl_Position = vec4(a.x*2.-1., 1.-a.y*2., 0., 1.); }";
  var MAT_F = HEAD + GOLD + "in vec2 uv; out vec4 o; uniform sampler2D M; uniform vec2 size, tilt; void main(){ float m = texture(M, uv).r; if (m < .03) { o = vec4(0.); return; }\n" +
    "  vec2 p = uv * size; vec3 H = normalize(facing(p) + vec3(tilt, 0.)); float near = close(p, 200.);\n" +
    "  float l = clamp(near * .34 + grains(p, 1.25, .55, H) * .95 + grains(p + .5, .8, .45, H) * .65, 0., 1.) * m; o = vec4(vec3(1., .94, .72) * l, l); }";
  // the sun or the moon on its arch
  var SUN_F = HEAD + "in vec2 p; out vec4 o; uniform vec4 sun; uniform vec3 col; uniform float time; void main(){ vec2 d = p - sun.xy; float r = length(d) / sun.z, a = atan(d.y, d.x);\n" +
    "  float disc = smoothstep(1.04, .96, r), ray = smoothstep(.55, .0, abs(fract(a / 6.2831853 * 16. + time * .02) - .5) * 2. * r * .42) * smoothstep(2.1, 1.15, r) * step(1.12, r) * sun.w;\n" +
    "  float halo = exp(-r * r / 9.) * .55; vec3 c = col * halo + mix(col, vec3(1., .97, .86), .55) * disc + col * ray * .8; o = vec4(min(c, 1.), clamp(max(disc, max(ray * .8, halo * .35)), 0., 1.)); }";

  var cv, gl, prog = {}, buf = {}, tex = {}, quality = 1, W, H, CH, dpr, docH, top = 0;
  var bands = [], words = [], tall = [], rims = [], vines = [], glints = [], arch = null, plucks = [[0, 0, 9, 0], [0, 0, 9, 0]], pl = 0, born = 0;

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
    }).catch(function () { if (gl && src.indexOf("/mat/") < 0) stop(); });
    return t;
  }

  // ---- the path of a vine: the right half of a rounded frame, from the middle of its top; the left half is the same turned over ----
  function Path(x0, y0, x1, y1, r) {
    var h = this; h.cx = (x0 + x1) / 2; h.x1 = x1; h.y0 = y0; h.y1 = y1; h.r = r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2 || r);
    h.a = x1 - r - h.cx; h.b = h.a + r * TAU / 4; h.c = h.b + (y1 - y0 - 2 * r); h.d = h.c + r * TAU / 4; h.L = h.d + h.a;
  }
  Path.prototype.at = function (s) {                       // place, and the way across (inward)
    var h = this, r = h.r, t;
    if (s <= h.a) return [h.cx + s, h.y0, 0, 1];
    if (s <= h.b) { t = (s - h.a) / r; return [h.x1 - r + r * Math.sin(t), h.y0 + r - r * Math.cos(t), -Math.sin(t), Math.cos(t)]; }
    if (s <= h.c) return [h.x1, h.y0 + r + s - h.b, -1, 0];
    if (s <= h.d) { t = (s - h.c) / r; return [h.x1 - r + r * Math.cos(t), h.y1 - r + r * Math.sin(t), -Math.cos(t), -Math.sin(t)]; }
    return [h.x1 - r - (s - h.d), h.y1, 0, -1];
  };
  Path.prototype.stops = function (lo, hi, end) {          // the places on it where a strip needs a point, between two heights
    var h = this, out = [], k; function add(s) { if (s <= end) out.push(s); }
    if (h.y0 > lo - 60 && h.y0 < hi + 60) add(0);
    if (h.y0 + h.r > lo - 60 && h.y0 < hi + 60) for (k = 0; k <= 14; k++) add(h.a + (h.b - h.a) * k / 14);
    var u = clamp(lo - 60 - h.y0 - h.r + h.b, h.b, h.c), v = clamp(hi + 60 - h.y0 - h.r + h.b, h.b, h.c); if (v > u) { add(u); if (v <= end) add(v); else if (u < end) out.push(end); }
    if (h.y1 > lo - 60 && h.y1 - h.r < hi + 60 && end > h.c) { for (k = 0; k <= 14; k++) add(h.c + (h.d - h.c) * k / 14); add(h.L); }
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
      if (k === n && !v.whole) break; s += v.eye / 2; if (s > v.end) break;
      if (k % 2 === 0) { var f = any(k % 6 === 0 ? BIG : SMALL); while (f[1] === last) f = any(SMALL); last = f[1]; put(s, 0, f, r() * 6, .98 + r() * .12); }
      else [1, -1].forEach(function (g) { put(s, 0, any(LEAF), Math.PI / 2 + g * .4, .62 + r() * .14); });
    }
    put(0, 0, BIG[2], 0, 1.12, true); if (v.whole) put(v.end, 0, BIG[5], 0, 1.12, true);
    out.sort(function (a, b) { return a.s - b.s; }); return out;
  }
  function vine(path, o) {
    var v = { path: path, end: o.end || path.L, taper: o.taper || 0, whole: !o.end, scale: o.scale, eye: 21 * o.scale, amp: 4 * o.scale, w: 1.02 * Math.sqrt(o.scale), tip: o.tip == null ? 1e6 : o.tip, main: o.main };
    v.eye = v.end / Math.max(2, Math.round(v.end / v.eye)); v.items = dress(v, o.seed || 1); return v;
  }
  // the same sway as in BEND, for the flowers
  function bend(s, t) { var b = 1.1 * Math.sin(s / 118 - t * .62) + .5 * Math.sin(s / 47 + t * .9); plucks.forEach(function (p) { if (p[2] > 4) return; var d = s - p[0]; b += p[1] * Math.exp(-p[2] * 1.7) * Math.sin(p[2] * 13 - Math.abs(d) / 17) * Math.exp(-d * d / (2 * Math.pow(50 + p[2] * 240, 2))); }); return b; }

  // ---- what is where, measured from the page ----
  function rectOf(el) { var r = el.getBoundingClientRect(), y = window.scrollY; return [r.left, r.top + y, r.right, r.bottom + y]; }
  function measure() {
    W = root.clientWidth; H = window.innerHeight; docH = Math.max(document.body.scrollHeight, root.scrollHeight);
    CH = Math.min(docH, Math.ceil(H * 1.25)); dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    cv.style.height = CH + "px"; var w = Math.round(W * dpr), h = Math.round(CH * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var small = W <= 720, z = small ? .82 : clamp(W / 860, 1.15, 1.7), wide = parseFloat(getComputedStyle(document.body).getPropertyValue("--gut")) || 14;
    bands = []; words = []; rims = []; tall = tall.filter(function () { return false; }); var old = vines[0]; vines = []; arch = null;
    [].forEach.call(document.querySelectorAll(".leaf, .bed"), function (el) {
      var r = rectOf(el), pg = el.querySelector(".page"), b = { el: el, y0: r[1], y1: r[3], star: el.dataset.star ? +el.dataset.star : 0 };
      if (pg) { b.page = rectOf(pg); b.rad = parseFloat(getComputedStyle(pg).borderTopLeftRadius) || 0; b.night = pg.dataset.night != null ? pg : null; var e = parseFloat(getComputedStyle(pg).borderTopWidth) || 0; rims.push({ path: new Path(b.page[0] + e / 2, b.page[1] + e / 2, b.page[2] - e / 2, b.page[3] - e / 2, b.rad - e / 2), w: e / 2 + .3 }); }
      bands.push(b);
      [].forEach.call(el.querySelectorAll(".garden img"), function (img, k) {
        var hold = img.parentNode.tagName === "PICTURE" ? img.parentNode : img, w = hold.offsetWidth, h = w * img.getAttribute("height") / img.getAttribute("width"), set = small && hold !== img && hold.querySelector("source"), src = set ? set.getAttribute("srcset") : img.getAttribute("src");
        var nx = el.nextElementSibling, np = nx && nx.querySelector(".page"), n = np ? rectOf(np) : [-9e4, -9e4, -8e4, -8e4], rad = np ? parseFloat(getComputedStyle(np).borderTopLeftRadius) : 0, foot = r[3] + (np ? rad * 1.5 : 0);
        tall.push({ src: src, x: k ? W - w : 0, y: foot - h, w: w, h: h, dir: k ? -1 : 1, seed: tall.length * 1.7, page: n, rad: rad, clip: [r[1], foot, foot - rad * .8 - 1, np ? 1 : 0], grow: !small && hold.dataset.grow });
      });
    });
    [].forEach.call(document.querySelectorAll("h1, h2, h3, p, li, .review, .contents div, .questions div, nav a, .stores, button, .cartouche"), function (el) {
      if (!el.offsetParent || (el.parentNode.closest(".review, .questions div"))) return; var g = document.createRange(); g.selectNodeContents(el); var r = g.getBoundingClientRect(); if (r.width) words.push([r.left - 4, r.top + window.scrollY - 2, r.right + 4, r.bottom + window.scrollY + 2]);
    });
    if (root.dataset.vine !== "off") { var i = wide / 2; vines.push(vine(new Path(i, i, W - i, docH - i, Math.min(W * .16, small ? 44 : 84)), { scale: z, seed: 3, main: true, tip: old ? old.tip : 0 })); }
    [].forEach.call(document.querySelectorAll("[data-vine]"), function (el, k) {
      if (!el.offsetWidth) return; var r = rectOf(el), kind = el.dataset.vine, g = kind === "ring" ? 17 * z / 1.3 : 0, rad = (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) + g, R = (r[2] - r[0]) / 2, p = kind === "sky" ? new Path(r[0], r[1], r[2], r[3] + 2 * R, R) : new Path(r[0] - g, r[1] - g, r[2] + g, r[3] + g, Math.max(rad, 30));
      var v = vine(p, { scale: kind === "sky" ? z * 1.12 : z * .92, seed: 11 + k, end: kind === "ring" ? 0 : kind === "sky" ? p.b + Math.max(0, r[3] - r[1] - R) * .9 : Math.min(p.b + 120, p.c), taper: 70 }); vines.push(v); if (kind === "sky") arch = v;
    });
    glints.forEach(function (g) { fit(g); });
  }
  function fit(g) {
    var im = g.img, w = im.offsetWidth, h = im.offsetHeight; if (!w) { g.w = 0; return; }
    var k = Math.min(dpr, 1.5, cv.width / w, cv.height / h); g.w = w; g.h = h; g.c.width = Math.round(w * k); g.c.height = Math.round(h * k);
    g.c.style.cssText = "left:" + im.offsetLeft + "px;top:" + im.offsetTop + "px;width:" + w + "px;height:" + h + "px;border-radius:" + getComputedStyle(im).borderRadius;
  }
  // a picture whose gold is lit: put(img, map) makes the canvas over it, or gives it another map
  function light(img, map) {
    var g = glints.filter(function (x) { return x.img === img; })[0];
    if (!g) { g = { img: img, c: document.createElement("canvas") }; g.c.className = "glint"; g.c.setAttribute("aria-hidden", "true"); g.x = g.c.getContext("2d"); img.after(g.c); glints.push(g); }
    g.map = map; g.off = !map; if (W) fit(g); return g;
  }

  // starts in small steps, so that a phone can go on scrolling: the shaders are made beside the page where the browser can
  function start(done) {
    cv = document.createElement("canvas"); cv.id = "garden"; cv.setAttribute("aria-hidden", "true");
    try { gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" }); } catch (e) {}
    if (!gl) { done(false); return; }
    make("ground", GROUND_V, GROUND_F); make("vine", VINE_V, VINE_F); make("rim", VINE_V, RIM_F); make("tiny", TINY_V, TINY_F); make("tall", TALL_V, TALL_F); make("mat", MAT_V, MAT_F); make("sun", GROUND_V, SUN_F);
    var beside = gl.getExtension("KHR_parallel_shader_compile"), left = Object.keys(prog);
    (function next() {
      if (beside && !gl.getProgramParameter(prog[left[0]].p, beside.COMPLETION_STATUS_KHR)) { setTimeout(next, 30); return; }
      try { finish(left.shift()); } catch (e) { if (window.console) console.error(e); done(false); return; }
      if (left.length) setTimeout(next, 0); else { grow(); done(true); }
    })();
  }
  // the still garden comes back: the browser took the canvas away, or a flower could not be fetched
  function stop() { root.classList.remove("gl", "live"); cv.remove(); glints.forEach(function (g) { g.c.remove(); }); gl = null; }
  function grow() {
    if (!root.classList.contains("gl")) born = -9;                       // it came late, and the still flowers are there: they do not grow again
    // the cloth: 14 by 20 little squares
    var v = [], X = 14, Y = 20; for (var y = 0; y < Y; y++) for (var x = 0; x < X; x++) [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]].forEach(function (c) { v.push((x + c[0]) / X, (y + c[1]) / Y, 0, 0, 0, 0); });
    points("cloth", new Float32Array(v)); buf.cloth.n = v.length / 6;
    points("unit", new Float32Array([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0]));
    var A = Garden.base; load(A + "scroll.webp", { grey: true, wrap: "mirror" }); load(A + "leaf.webp", { wrap: "repeat" }); load(A + "tiny.webp", { alpha: true });
    cv.addEventListener("webglcontextlost", stop);
    document.body.prepend(cv); root.classList.add("live"); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  }

  // a flick of the vine where the mouse crosses it
  var was = null;
  function flick(x, y, dt) {
    var v = vines[0]; if (!v || !v.main) return; var p = v.path;
    if (was) [p.x1, 2 * p.cx - p.x1].forEach(function (X, k) { if ((was[0] - X) * (x - X) < 0 && y > p.y0 + p.r) { var f = clamp((x - was[0]) / Math.max(dt, .008) / 90, -9, 9) * (k ? 1 : -1); plucks[pl] = [p.b + y - p.y0 - p.r, f, 0, 0]; pl = 1 - pl; } });
    was = [x, y];
  }

  /* One picture of the garden. s: time in seconds, dt, light [x, y] on the screen, wind [x, y], look [-1..1] left to right,
     still (Reduce Motion), sun 0..1 from left to right with its colour. */
  function frame(s) {
    if (!gl) return; var t = s.time, sy = window.scrollY, S = tex[Garden.base + "scroll.webp"], G = tex[Garden.base + "leaf.webp"], F = tex[Garden.base + "tiny.webp"];
    top = clamp(sy - (CH - H) / 2, 0, Math.max(0, docH - CH)); var lo = top, hi = top + CH, Lx = s.light[0], Ly = s.light[1] + sy, view = [0, top, W, CH], P = [Lx, Ly];
    plucks.forEach(function (p) { p[2] += s.dt; });

    // the gold in the pictures first: each is drawn in a corner of the canvas and handed to its own
    var turn = s.n % 2, seen = 0;
    glints.forEach(function (g, k) {
      if (g.off || !g.w) return; var M = tex[g.map], r; r = g.img.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || r.right < 0 || r.left > W) return;
      if (!M) { load(g.map, { grey: true }); return; } if (!M.ready) return; seen++;
      var over = s.light[0] > r.left - 200 && s.light[0] < r.right + 200 && s.light[1] > r.top - 200 && s.light[1] < r.bottom + 200; if (!over && (k + s.n) % 3 && !s.still) return;
      var u = use("mat"); gl.viewport(0, 0, g.c.width, g.c.height); gl.disable(gl.BLEND); points("unit"); bind(u, { M: M });
      set1(u, { P: [(s.light[0] - r.left) / r.width * g.w, (s.light[1] - r.top) / r.height * g.h], size: [g.w, g.h], tilt: s.tilt, time: t }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
      g.x.clearRect(0, 0, g.c.width, g.c.height); g.x.drawImage(cv, 0, cv.height - g.c.height, g.c.width, g.c.height, 0, 0, g.c.width, g.c.height);
    });

    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); cv.style.transform = "translate3d(0," + top + "px,0)";
    var u, v;
    if (S.ready && G.ready) {
      u = use("ground"); bind(u, { S: S, G: G }); var R = W <= 720 ? 150 : 230;
      var T = []; words.forEach(function (w) { if (T.length < 96 && w[0] < Lx + R * 2.6 && w[2] > Lx - R * 2.6 && w[1] < Ly + R * 2.6 && w[3] > Ly - R * 2.6) T.push.apply(T, w); });
      set1(u, { view: view, P: P, time: t, R: R, tile: W <= 720 ? 300 : 420 }); gl.uniform1i(u.n, T.length / 4); if (T.length) gl.uniform4fv(u.T, T);
      bands.forEach(function (b) {
        if (b.y1 < lo || b.y0 > hi) return; var y0 = Math.max(b.y0, lo), y1 = Math.min(b.y1, hi);
        set1(u, { page: b.page || [-9e4, -9e4, -8e4, -8e4], rad: b.rad || 0, star: b.star, sweep: b.night ? b.page[1] + (b.page[3] - b.page[1]) * (s.night || 0) : -1e6, off: [s.look * -16, -b.y0 - (sy - b.y0) * .1] });
        points("quad", new Float32Array([0, y0, 0, 0, 0, 0, W, y0, 0, 0, 0, 0, 0, y1, 0, 0, 0, 0, W, y1, 0, 0, 0, 0]), true); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
    }
    // the light on the gold edges of the pages
    u = use("rim"); set1(u, { view: view, P: P, time: t });
    rims.forEach(function (r) { if (r.path.y1 < lo || r.path.y0 > hi) return; gl.uniform1f(u.w, r.w); [0, 1].forEach(function (f) { var d = strip(r.path, r.w + 1, lo, hi, r.path.L, f); if (d.length < 24) return; points("line", new Float32Array(d), true); gl.drawArrays(gl.TRIANGLE_STRIP, 0, d.length / 6); }); });
    // the tall flowers
    if (!born && tall.length) { var f = tall.filter(function (q) { return q.grow; }); if (!f.length || f.every(function (q) { return load(q.src, { alpha: true }).ready && load(q.grow, { grey: true }).ready; })) born = t || .001; }
    tall.forEach(function (q) {
      if (q.y > hi + H || q.y + q.h < lo - H) return; var tx = load(q.src, { alpha: true }); if (!tx.ready || q.y > hi || q.y + q.h < lo) return; if (q.grow && !born) return;
      u = use("tall"); var grown = q.grow && !s.still ? 1 - Math.pow(1 - clamp((t - born) / 3.2, 0, 1), 1.5) : 1; bind(u, { F: tx, T: q.grow && tex[q.grow] && tex[q.grow].ready ? tex[q.grow] : tx });
      set1(u, { view: view, P: P, time: t, rect: [q.x - q.dir * 6, q.y, q.w, q.h + 4], wind: s.wind, seed: q.seed, lean: s.look * 15, rise: 1 + clamp((q.y + q.h * .5 - sy - H / 2) / H, -1, 1) * .05, big: W <= 720 ? 4 : 8, grown: grown, clip: q.clip, page: q.page, rad: q.rad });
      points("cloth"); gl.drawArrays(gl.TRIANGLES, 0, buf.cloth.n);
    });
    // the vines, then what grows on them
    if (vines[0] && vines[0].main) { v = vines[0]; var want = v.path.b + clamp(sy + H * .93 - v.path.y0 - v.path.r, 0, 1e9); if (sy + H > docH - 160) want = v.path.L + 20; if (s.still) v.tip = 1e6; else if (want > v.tip) v.tip += Math.min((want - v.tip) * (1 - Math.exp(-s.dt * 2.6)) + 40 * s.dt, want - v.tip); }
    if (G.ready) vines.forEach(function (v) {
      if (v.path.y1 < lo || v.path.y0 > hi) return; u = use("vine"); bind(u, { G: G }); set1(u, { view: view, P: P, time: t, eye: v.eye, amp: v.amp, w: v.w, tip: v.tip, len: v.end, taper: v.taper }); gl.uniform4fv(u.pluck, v.main ? plucks[0].concat(plucks[1]) : [0, 0, 9, 0, 0, 0, 9, 0]);
      [0, 1].forEach(function (f) { var d = strip(v.path, v.amp + 9, lo, hi, v.end, f); if (d.length < 24) return; points("line", new Float32Array(d), true); gl.drawArrays(gl.TRIANGLE_STRIP, 0, d.length / 6); });
    });
    if (F.ready) {
      var d = []; vines.forEach(function (v) {
        var p = v.path; if (p.y1 < lo - 30 || p.y0 > hi + 30) return;
        for (var k = 0; k < v.items.length; k++) {
          var i = v.items[k]; if (i.s > v.tip) break; var q = p.at(i.s); if (q[1] < lo - 24 || q[1] > hi + 24) continue;
          var grow = clamp((v.tip - i.s) / 70, 0, 1); grow = 1 - Math.pow(1 - grow, 3); var fade = v.taper ? clamp((v.end - i.s) / v.taper * 1.5, 0, 1) : 1; if (fade < .3) continue;
          var off = i.d + bend(i.s, v.main ? t : t + 9) * (v.main ? 1 : .9), h = Math.atan2(-q[2], q[3]);
          for (var f = 0; f < (i.one ? 1 : 2); f++) {
            var X = q[0] + q[2] * off, Y = q[1] + q[3] * off; if (f) X = 2 * p.cx - X;
            var dx = X - Lx, dy = Y - Ly, near = Math.exp(-(dx * dx + dy * dy) / 16000), a = h + i.a + (i.flower ? .22 : .1) * Math.sin(t * .8 + i.w) + (i.flower ? near * 1.1 : 0), z = i.k * grow * fade * (1 + (i.flower ? .5 : .22) * near), c = Math.cos(a) * z, n = Math.sin(a) * z, m = f ? -1 : 1, b = i.b, li = 1 + near * .16;
            var ax = -b[7], ay = -b[8], bx = b[5] - b[7], by = b[6] - b[8], C = [[ax, ay, 0, 0], [bx, ay, 1, 0], [ax, by, 0, 1], [ax, by, 0, 1], [bx, ay, 1, 0], [bx, by, 1, 1]];
            for (var j = 0; j < 6; j++) { var e = C[j]; d.push(X + m * (e[0] * c - e[1] * n), Y + e[0] * n + e[1] * c, (b[3] + e[2] * b[5]) / 900, (b[4] + e[3] * b[6]) / 390, li, Math.min(1, grow * 1.6)); }
          }
        }
      });
      if (d.length) { u = use("tiny"); bind(u, { F: F }); set1(u, { view: view }); points("tinies", new Float32Array(d), true); gl.drawArrays(gl.TRIANGLES, 0, d.length / 6); }
    }
    if (arch && s.sun) {
      var p = arch.path, q = p.at(Math.abs(s.sun[0] - .5) * 2 * p.b), X = s.sun[0] < .5 ? 2 * p.cx - q[0] : q[0], Y = q[1], z = W <= 720 ? 10 : 17, B = z * 7;
      if (Y + B > lo && Y - B < hi) { u = use("sun"); set1(u, { view: view, time: t, sun: [X, Y, z, s.sun[1]], col: s.sun[2] }); points("quad", new Float32Array([X - B, Y - B, 0, 0, 0, 0, X + B, Y - B, 0, 0, 0, 0, X - B, Y + B, 0, 0, 0, 0, X + B, Y + B, 0, 0, 0, 0]), true); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
  }

  return { start: start, measure: measure, frame: frame, light: light, flick: flick, arch: function () { return arch; }, coarse: function (q) { quality = q === 1 ? 1 : quality * q; measure(); }, base: document.currentScript.src.replace(/garden\.js.*/, "art/") };
})();
