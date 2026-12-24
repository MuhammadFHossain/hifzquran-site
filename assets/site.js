/* The site's one script. It does three things.

   1. An Android visitor sees Google Play only.
   2. The footer ayah is set in the mushaf's own face, which is large, so the
      face is fetched when the footer comes near.
   3. The flowers on the first leaf grow once, as one plant, and their gold
      catches the light. Nothing else on the site moves.

   ?theme=dark or ?theme=light is read in each page's head. */
"use strict";
if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("android");

(function () {
  var ayah = document.querySelector(".foot-ayah .ar");
  if (!ayah) return;
  function show() { ayah.classList.add("ready"); }
  function face() { document.fonts.load("40px UthmanicHafs", ayah.textContent).then(show, show); }
  if (!window.IntersectionObserver || !document.fonts) { show(); return; }
  var io = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); face(); }
  }, { rootMargin: "1200px 0px" });
  io.observe(ayah);
})();

/* The flowers. tools/paint_garden.py paints them with two maps: when each pixel appears
   (-time.png, grey: a stem from its root, a flower from its middle) and where
   there is gold (-mat.png, red). The light on the gold is the app's
   (Illumination.metal) in GLSL. A mouse moves it, or the phone's tilt where the
   browser gives that freely. With Reduce Motion, no WebGL or no script, the
   finished painting is on the page from the start. */
(function () {
  var root = document.documentElement, els = [].slice.call(document.querySelectorAll(".illum"));
  if (!els.length) return;
  window.__illum = true;                      // tells the head's timer that the script has come
  function still() { root.classList.remove("gl"); els.forEach(function (el) { var c = el.querySelector("canvas"); if (c) c.remove(); }); }
  if (!root.classList.contains("gl")) return;

  var VS = "attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*0.5+0.5, 0.5-p.y*0.5); gl_Position = vec4(p,0.,1.); }";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH", "precision highp float;", "#else", "precision mediump float;", "#endif",
    "varying vec2 v; uniform sampler2D F, T, M; uniform float prog; uniform vec3 L; uniform vec2 size;",
    "float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }",
    "float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);",
    "  return mix(mix(hash(i), hash(i+vec2(1.,0.)), u.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), u.x), u.y) * 2.0 - 1.0; }",
    // where the window's reflection lies, and the single facets that face it
    "float sheen(vec2 q){ vec2 d = q - L.xy*0.95; vec2 al = normalize(vec2(L.y, -L.x) + 1e-4); float a = dot(d, al), b = dot(d, vec2(al.y, -al.x)); return exp(-(a*a)/0.16 - (b*b)/0.07); }",
    "float glints(vec2 p, vec3 H, float cell, float density){ vec2 id = floor(p/cell); if (hash(id+0.37) < 1.0 - density) return 0.0;",
    "  vec3 n = normalize(vec3((vec2(hash(id+7.1), hash(id+13.7)) - 0.5)*1.3, 1.0)); vec2 f = fract(p/cell) - 0.5;",
    "  return smoothstep(0.5, 0.1, length(f)) * pow(max(dot(n,H),0.0), 60.0); }",
    "void main(){",
    "  vec4 col = texture2D(F, v); float t = texture2D(T, v).r; vec2 pos = v * size;",
    "  float show = smoothstep(t - 0.05, t, prog * 1.05); if (prog >= 1.0) show = 1.0;",
    "  float g = texture2D(M, v).r; vec3 lit = col.rgb;",
    "  if (g > 0.02) {",
    "    vec3 H = normalize(L + vec3(0.,0.,1.)); float sh = sheen((pos - size*0.5) / max(size.x, size.y)); float grain = noise(pos/0.7);",
    "    lit *= 1.0 + 0.10*grain*g; lit += g * 0.34 * sh * vec3(1.0, 0.86, 0.52) * (0.7 + 0.3*grain);",
    "    lit += g * 1.5 * (glints(pos, H, 1.0, 0.05) + 0.6*glints(pos+0.5, H, 0.6, 0.08)) * (0.3+sh) * vec3(1.0, 0.95, 0.8);",
    "  }",
    "  gl_FragColor = vec4(min(lit, vec3(1.0)), col.a * show);",
    "}"].join("\n");

  var board = document.createElement("canvas"), gl;
  try { gl = board.getContext("webgl", { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false }); } catch (e) {}
  if (!gl) { still(); return; }
  var prog = gl.createProgram();
  [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(prog, o); });
  gl.bindAttribLocation(prog, 0, "p"); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { still(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  function U(n) { return gl.getUniformLocation(prog, n); }
  var u = { prog: U("prog"), L: U("L"), size: U("size") };
  ["F", "T", "M"].forEach(function (n, k) { gl.uniform1i(U(n), k); });

  function texture(img) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return t;
  }
  // decoded away from the page's own thread where the browser can, so the page never stops
  function load(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }).then(function (i) {
      return window.createImageBitmap ? createImageBitmap(i, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(function () { return i; }) : i;
    });
  }

  var GROW = 3000, start = 0, grown = 0, near = true, running = false, plants = [];
  var light = [0, -0.62, 0.78], aim = light.slice();
  function point(x, y) {
    x = Math.max(-1, Math.min(1, x)) * 0.85; y = Math.max(-1, Math.min(1, y)) * 0.55 - 0.62;
    var l = Math.hypot(x, y, 0.78); aim = [x / l, y / l, 0.78 / l]; kick();
  }
  function fit() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    plants.forEach(function (p) { p.w = p.el.clientWidth; p.h = p.el.clientHeight; p.canvas.width = Math.round(p.w * dpr); p.canvas.height = Math.round(p.h * dpr); });
    board.width = Math.max.apply(null, plants.map(function (p) { return p.canvas.width; })); board.height = Math.max.apply(null, plants.map(function (p) { return p.canvas.height; }));
  }
  function draw() {
    if (!board.width || !board.height) return;
    plants.forEach(function (p) {
      var w = p.canvas.width, h = p.canvas.height;
      gl.viewport(0, 0, w, h);
      p.tex.forEach(function (t, k) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform1f(u.prog, grown); gl.uniform3fv(u.L, light); gl.uniform2f(u.size, p.w, p.h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      p.ctx.clearRect(0, 0, w, h); p.ctx.drawImage(board, 0, board.height - h, w, h, 0, 0, w, h);
    });
  }
  function kick() { if (!running && start && near) { running = true; requestAnimationFrame(frame); } }
  function frame(now) {
    var far = 0;
    light = light.map(function (l, k) { var s = (aim[k] - l) * 0.14; far += Math.abs(s); return l + s; });
    var t = Math.min(1, (now - start) / GROW); grown = 1 - Math.pow(1 - Math.max(0, t), 1.5);
    draw();
    running = near && (t < 1 || far > 0.0004);
    if (running) requestAnimationFrame(frame);
  }

  Promise.all(els.map(function (el) {
    var img = el.querySelector("img");
    return Promise.all([load(img.currentSrc || img.src), load(el.dataset.art + "-time.png"), load(el.dataset.art + "-mat.png")]).then(function (maps) {
      var c = document.createElement("canvas");
      return { el: el, canvas: c, ctx: c.getContext("2d"), tex: maps.map(texture) };
    });
  })).then(function (ps) {
    plants = ps;
    plants.forEach(function (p) { p.el.appendChild(p.canvas); });
    fit(); start = performance.now();
    // below the first screen, as on a phone, they are already grown: nothing enters on scroll
    if (els[0].getBoundingClientRect().top > innerHeight) { start -= GROW; grown = 1; draw(); }
    kick();
    window.addEventListener("resize", function () { fit(); draw(); });
    new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; kick(); }, { rootMargin: "200px" }).observe(els[0]);
    if (window.matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", function (e) { point(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    else window.addEventListener("deviceorientation", function (e) { if (e.gamma != null && e.beta != null) point(e.gamma / 35, (e.beta - 50) / 35); }, { passive: true });
  }).catch(still);
})();
