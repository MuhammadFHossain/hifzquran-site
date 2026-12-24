/* What moves on the site, and what moves it.

   One light wanders over the page. It is the mouse; on a phone it drifts by itself and
   follows the tilt where the browser gives that freely. garden.js paints everything that
   catches it. Here are the light, the lean of the pictures, and each leaf's own movement:
   the book that turns, the ayah that repeats, the sun, the night, the thirty pieces.
   Words never move, and nothing enters on scroll.

   With Reduce Motion, or after "Keep still" at the foot of the page, everything is there,
   whole and at rest. ?theme=dark or ?theme=light is read in each page's head. */
"use strict";
(function () {
  var root = document.documentElement, calm = window.matchMedia("(prefers-reduced-motion: reduce)"), hush = false;
  function $(s, e) { return (e || document).querySelector(s); }
  function all(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function still() { return calm.matches || hush; }
  if (/Android/i.test(navigator.userAgent)) root.classList.add("android");

  // the mushaf's own face is large: it is fetched when words set in it come near
  (function () {
    var ar = all(".ar"); if (!ar.length) return;
    function show() { ar.forEach(function (a) { a.classList.add("ready"); }); measure(); }
    if (!window.IntersectionObserver || !document.fonts) { show(); return; }
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); document.fonts.load("40px UthmanicHafs", ar[0].textContent).then(show, show); } }, { rootMargin: "1200px 0px" });
    ar.forEach(function (a) { io.observe(a.parentNode); });
  })();

  // ---- the light ----
  var W = 1, H = 1, t0 = performance.now(), T = 0, last = 0, n = 0, moved = -99, hand = false;
  var aim = [0, 0], light = [0, 0], wind = [0, 0], look = 0, tilt = [0, 0], lean = [0, 0];
  function touch(x, y) { var now = performance.now(); if (hand && Garden.flick) Garden.flick(x, y + window.scrollY, Math.min(.1, (now - moved) / 1000)); if (hand && now - moved < 120) { wind[0] = clamp(wind[0] + (x - aim[0]) * .55, -34, 34); wind[1] = clamp(wind[1] + (y - aim[1]) * .3, -18, 18); } aim = [x, y]; moved = now; hand = true; wake(); }
  window.addEventListener("pointermove", function (e) { touch(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener("pointerdown", function (e) { touch(e.clientX, e.clientY); }, { passive: true });
  if (!window.matchMedia("(pointer: fine)").matches) window.addEventListener("deviceorientation", function (e) { if (e.gamma != null && e.beta != null) lean = [clamp(e.gamma / 40, -1, 1), clamp((e.beta - 48) / 40, -1, 1)]; }, { passive: true });

  // ---- pictures that lean, letters that light up ----
  var things = [], letters = [], leaves = {};
  function box(el) { var x = 0, y = 0, e = el; while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { el: el, x: x, y: y, w: el.offsetWidth, h: el.offsetHeight }; }
  var painted = false, queued = false;
  function measure() {
    W = root.clientWidth; H = window.innerHeight; if (painted) Garden.measure();
    things = all(".tilt").map(function (el, k) { var b = box(el); b.depth = +(el.dataset.depth || 1); b.k = k * 1.9; b.hot = 0; b.deep = el.id === "book" ? 4500 : 0; return b; }).filter(function (b) { return b.w; });
    letters = all("h1, h2, .cartouche, .lit").map(box).filter(function (b) { return b.w; });
    ["salah", "night", "ramadan", "pen"].forEach(function (id) { var el = document.getElementById(id); leaves[id] = el && el.offsetHeight ? box(el) : null; }); wake();
  }
  function later() { if (!queued) { queued = true; setTimeout(function () { queued = false; measure(); }, 120); } }
  // how far a leaf has passed up the screen: 0 when its top reaches the foot, 1 when its foot leaves the top
  function passed(b, y) { return clamp((y + H - b.y) / (b.h + H), 0, 1); }

  var hooks = [];                                          // the leaves' own movements: f(time, scroll, still)
  var state = { time: 0, dt: 0, light: light, wind: wind, look: 0, tilt: tilt, still: false, n: 0, sun: null, night: 0 }, slow = 0, drops = 0, felt = 0;

  function frame(now) {
    running = false; var rest = still(), dt = Math.min(.05, (now - last) / 1000 || .016); last = now; n++;
    var idle = now - moved > 2600 || !hand, y = window.scrollY; if (!rest) T += dt;
    var to = rest ? [W * .72, H * .3] : idle ? [W * (.5 + .37 * Math.sin(T * .37)) + lean[0] * W * .4, H * (.46 + .27 * Math.sin(T * .53 + 1)) + lean[1] * H * .3] : aim, f = rest ? 1 : 1 - Math.exp(-dt * (idle ? 1.5 : 9));
    light[0] += (to[0] - light[0]) * f; light[1] += (to[1] - light[1]) * f; wind[0] *= Math.exp(-dt * 2.2); wind[1] *= Math.exp(-dt * 2.2);
    look += ((light[0] / W * 2 - 1) - look) * (rest ? 1 : 1 - Math.exp(-dt * 3)); tilt[0] = rest ? 0 : .10 * Math.sin(T * .8) + lean[0] * .3; tilt[1] = rest ? 0 : .10 * Math.cos(T * .63) + lean[1] * .3;

    things.forEach(function (b) {
      if (b.y > y + H + 200 || b.y + b.h < y - 200) return; if (rest) { b.el.style.transform = ""; return; }
      var cx = b.x + b.w / 2, cy = b.y + b.h / 2 - y, dx = clamp((light[0] - cx) / (W * .5), -1, 1), dy = clamp((light[1] - cy) / (H * .6), -1, 1), on = !idle && Math.abs(light[0] - cx) < b.w / 2 && Math.abs(light[1] - cy) < b.h / 2;
      b.hot += ((on ? 1 : 0) - b.hot) * (1 - Math.exp(-dt * 5)); var a = (b.w > 700 ? 2.2 : 4) + b.hot * (b.w > 700 ? 2 : 5);
      b.el.style.transform = "perspective(" + (b.deep || 1500) + "px) translate3d(0," + ((cy - H / 2) / H * 30 * b.depth + Math.sin(T * .6 + b.k) * 2.5).toFixed(2) + "px,0) rotateX(" + (-dy * a * .8 + Math.sin(T * .5 + b.k) * .7).toFixed(3) + "deg) rotateY(" + (dx * a + Math.cos(T * .43 + b.k) * .9).toFixed(3) + "deg)";
    });
    letters.forEach(function (b) { if (b.y > y + H + 60 || b.y + b.h < y - 60) return; b.el.style.setProperty("--lx", (light[0] - b.x).toFixed(1) + "px"); b.el.style.setProperty("--ly", (light[1] + y - b.y).toFixed(1) + "px"); });
    hooks.forEach(function (h) { h(T, y, rest, dt); });
    if (painted) {
      state.time = T; state.dt = dt; state.look = rest ? 0 : look; state.still = rest; state.n = n; Garden.frame(state);
      // a machine that cannot keep up gets fewer points, unless that does not help (a phone saving power stays at 30)
      slow += ((now - (state.before || now)) - slow) * .04; state.before = now; if (n % 90 === 0 && n > 200 && drops < 3) { if (drops && slow > felt * .92) { drops = 3; Garden.coarse(1); } else if (slow > 27) { drops++; felt = slow; Garden.coarse(.8); } }
    }
    if (!rest) go(); }
  // after a long rest the page needs only every other picture
  var running = false;
  function go() { if (running || document.hidden) return; running = true; if (performance.now() - Math.max(moved, scrolled) > 15000) setTimeout(function () { requestAnimationFrame(frame); }, 17); else requestAnimationFrame(frame); }
  var scrolled = 0; function wake() { go(); }
  window.addEventListener("scroll", function () { scrolled = performance.now(); wake(); }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { last = performance.now(); running = false; go(); } });
  window.addEventListener("resize", later); window.addEventListener("load", later); calm.addEventListener("change", later);

  // ---- the book on the first leaf: a page turns, and the garden takes the colour of the print ----
  (function () {
    var el = $("#book[data-prints]"); if (!el) return;
    var prints = el.dataset.prints.split(" "), now = 0, busy = false, wish = null, pouring = [], next = 0, verso = $(".verso", el), recto = $(".recto", el), names = all(".prints button"), small = window.matchMedia("(max-width: 720px)"), N = 18, got = {};
    function src(p, k, bare) { return "assets/shots/51-" + p + k + (bare ? "-bare" : "") + ".webp"; }
    function ready(u) { if (!got[u]) { var i = new Image(); i.src = u; got[u] = i.decode().then(function () { return i; }); } return got[u]; }
    function wants(p) { return [1, 2].filter(function (k) { return !(small.matches && k === 2); }).reduce(function (a, k) { a.push(src(p, k)); if (p === "c") a.push(src(p, k, true)); return a; }, []); }
    function colour(p) { all(".print").forEach(function (e) { e.dataset.print = p; }); names.forEach(function (b, k) { b.setAttribute("aria-pressed", String(prints[k] === p)); }); }
    function gold(p) { if (!painted) return; Garden.light(recto, p && "assets/mat/51-" + p + "1.webp"); if (!small.matches) Garden.light(verso, p && "assets/mat/51-" + p + "2.webp"); }
    function show(p, bare) { recto.src = src(p, 1, bare); if (!small.matches) verso.src = src(p, 2, bare); }
    // a print picked while a page still turns or the colours are still poured comes straight after
    function free() { busy = false; next = Math.max(next, T + 6); if (wish !== null) { var k = wish; wish = null; turn(k); } }
    function turn(to) {
      if (busy) { wish = to; pouring.forEach(function (end) { end(); }); return; } if (to === now) return; busy = true; var a = prints[now], b = prints[to], bare = b === "c" && !still(), one = small.matches;
      Promise.all(wants(b).map(ready)).then(function () {
        if (still()) { show(b); colour(b); gold(b); now = to; free(); return; }
        var w = (one ? recto : verso).offsetWidth, h = recto.offsetHeight, s = w / N, leaf = document.createElement("div"), parts = [], at = leaf;
        // the shade is part of the paper's own picture, so that no line shows between the strips
        function face(u, x, way) { return "linear-gradient(" + way + "deg, rgba(40,26,6,var(--j,0)), rgba(40,26,6,var(--k,0))) 0 0 / 100% 100%, " + (u ? "url(" + u + ") " + x + "px 0 / " + w + "px " + h + "px, " : "") + "#F9F2E1"; }
        leaf.className = "turning"; leaf.style.left = one ? "100%" : "50%";
        for (var k = 0; k < N; k++) {
          var d = document.createElement("div"), f = document.createElement("i"), g = document.createElement("i"); d.style.cssText = "width:" + (s + 1) + "px;height:" + h + "px;left:" + (-s - (k ? 0 : 1)) + "px";
          f.style.background = face(src(a, one ? 1 : 2), -(w - (k + 1) * s - 1), 90); g.style.background = face(one ? "" : src(b, 1, bare), -(k * s), 270); d.append(f, g); at.append(d); at = d; parts.push(d);
        }
        gold(null); el.append(leaf); if (one) recto.src = src(b, 1, bare); else verso.src = src(b, 2, bare); colour(b);
        var t = 0, ease = function (x) { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, before = performance.now();
        (function step(time) {
          t += Math.min(.04, (time - before) / 1000 || .016) / 1.35; before = time; var base = 180 * ease((t - .16) / .84), far = 180 * ease(t / .84), add = (far - base) / (N - 1);
          parts.forEach(function (d, k) { d.style.transform = "rotateY(" + (k ? add : base).toFixed(2) + "deg)"; [k, k + 1].forEach(function (j) { d.style.setProperty(j === k ? "--k" : "--j", (.34 * Math.abs(Math.sin((base + add * j) * Math.PI / 180))).toFixed(3)); }); });
          el.style.setProperty("--shade", (.3 * Math.sin(Math.PI * clamp(t, 0, 1))).toFixed(3)); if (one) leaf.style.opacity = clamp((1 - t) * 4, 0, 1);
          if (t < 1) { requestAnimationFrame(step); return; }
          recto.src = src(b, 1, bare); recto.decode().catch(function () {}).then(function () { leaf.remove(); now = to; if (bare) pour(b); else { gold(b); free(); } });
        })(before);
      }).catch(function () { busy = false; wish = null; });
    }
    // Classic is marbled, as in the app: the colours are poured on the page, and the words are there all along
    function pour(p) {
      pouring = []; var left = 0, pages = small.matches ? [1] : [1, 2];
      pages.forEach(function (k) {
        var v = document.createElement("video"), img = k === 1 ? recto : verso, done = false; v.muted = true; v.playsInline = true; v.preload = "auto"; v.className = "pour"; v.setAttribute("aria-hidden", "true"); v.src = src(p, k).replace(".webp", "-pour.mp4");
        v.style.cssText = "left:" + (img.offsetLeft + img.offsetWidth * .02963) + "px;top:" + img.offsetHeight * .054 + "px;width:" + img.offsetWidth * .94074 + "px;height:" + img.offsetHeight * .8925 + "px"; left++;
        function end() { if (done) return; done = true; img.src = src(p, k); img.decode().catch(function () {}).then(function () { setTimeout(function () { v.remove(); }, 60); if (!--left) { gold(p); pouring = []; free(); } }); }
        v.addEventListener("ended", end); v.addEventListener("error", end); setTimeout(end, 6500); pouring.push(end); el.append(v); var q = v.play(); if (q) q.catch(end);
      });
    }
    names.forEach(function (b, k) { b.addEventListener("click", function () { next = T + 30; turn(k); }); });
    el.addEventListener("click", function () { next = T + 16; if (!busy) turn((now + 1) % prints.length); });
    window.addEventListener("load", function () { setTimeout(function () { wants(prints[1]).forEach(ready); next = T + 5; gold(prints[0]); hooks.push(function (t, y, rest) { if (!rest && !busy && next && t > next && y < el.offsetTop + el.offsetHeight + H * .1) turn((now + 1) % prints.length); }); }, 900); });
  })();

  // ---- the ayah that repeats: each three times, then together, as the app plays them ----
  (function () {
    var el = $("#again"); if (!el) return;
    // where ayat 1 to 5 of Al-Mulk stand on this screen of 1080 by 2400
    var AYAT = [[[238, 465, 1012, 594]], [[58, 465, 238, 594], [54, 594, 1012, 723]], [[58, 723, 1012, 852], [361, 852, 1012, 981]], [[58, 852, 361, 981], [367, 981, 1012, 1110]], [[58, 981, 367, 1110], [58, 1110, 1012, 1239], [828, 1239, 1012, 1368]]];
    var PLAN = [[0], [1], [0, 1], [2], [0, 1, 2]], TIMES = 3, plan = 0, play = 0, part = 0, since = 0, beads = all("i", $(".beads")), say = $(".beads span"), marks = AYAT.map(function (r) { return r.map(function (q) { var i = document.createElement("i"); i.style.cssText = "left:" + q[0] / 10.8 + "%;top:" + q[1] / 24 + "%;width:" + (q[2] - q[0]) / 10.8 + "%;height:" + (q[3] - q[1]) / 24 + "%"; el.append(i); return i; }); });
    function paint() { var set = PLAN[plan], on = set[part]; marks.forEach(function (m, k) { m.forEach(function (i) { i.classList.toggle("on", k === on); }); }); beads.forEach(function (b, k) { b.classList.toggle("on", k <= play); }); say.textContent = set.length > 1 ? "Ayat 1 to " + set.length + ", together" : "Ayah " + (set[0] + 1); }
    paint();
    el.addEventListener("click", function (e) { var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1080, y = (e.clientY - r.top) / r.height * 2400; AYAT.forEach(function (a, k) { if (a.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })) { PLAN = [[k]].concat(k ? [Array.from({ length: k + 1 }, function (_, j) { return j; })] : [[1], [0, 1]]); plan = play = part = 0; since = T; paint(); } }); });
    hooks.push(function (t, y, rest) { if (rest || t - since < 1.35 || !el.offsetParent) return; since = t; if (++part >= PLAN[plan].length) { part = 0; if (++play >= TIMES) { play = 0; plan = (plan + 1) % PLAN.length; } } paint(); });
  })();

  // ---- one ayah at a time ----
  (function () {
    var el = $("#one"); if (!el) return; var ayat = all(".ayah", el), num = $(".num", el), ref = $("#one-ref"), day = $("#day"), at = 0, back = $("#one-back"), next = $("#one-next");
    function go1(k) { k = clamp(k, 0, ayat.length); if (k === ayat.length) k = 0; at = k; ayat.forEach(function (a, j) { a.classList.toggle("on", j === k); a.setAttribute("aria-hidden", String(j !== k)); }); num.textContent = k + 1; ref.textContent = "Al-Qadr 97:" + (k + 1) + ", Saheeh International"; day.style.setProperty("--open", k + 1); back.disabled = !k; next.textContent = k === ayat.length - 1 ? "Again" : "Next"; }
    back.addEventListener("click", function () { go1(at - 1); }); next.addEventListener("click", function () { go1(at + 1); }); go1(0);
  })();

  // ---- Ramadan: thirty pieces, painted one after another as the leaf goes by, or by the mouse ----
  (function () {
    var el = $("#thirty"); if (!el) return; var bits = [];
    for (var k = 0; k < 30; k++) { var i = document.createElement("i"); i.style.backgroundPosition = k % 6 * 20 + "% " + Math.floor(k / 6) * 25 + "%"; i.style.setProperty("--ox", 20 + k * 37 % 60 + "%"); i.style.setProperty("--oy", 20 + k * 53 % 60 + "%"); el.append(i); bits.push(i); }
    var most = 0;
    el.addEventListener("pointerover", function (e) { var k = bits.indexOf(e.target); if (k >= 0) bits[k].classList.add("done"); });
    hooks.push(function (t, y, rest) { var b = leaves.ramadan; if (!b || y + H < b.y || y > b.y + b.h) return; var d = rest ? 30 : Math.round(clamp((passed(b, y) - .3) / .42, 0, 1) * 30); if (d > most) { for (; most < d; most++) bits[most].classList.add("done"); } });
  })();

  // ---- the sun on its arch, and the colour of the sky ----
  (function () {
    var el = document.getElementById("salah"); if (!el) return; var at = .06;
    var SKY = [[0, [70, 52, 104]], [.16, [66, 78, 138]], [.5, [38, 86, 146]], [.8, [92, 70, 118]], [1, [66, 40, 84]]], SUN = [[0, [1, .62, .34]], [.25, [1, .83, .48]], [.5, [1, .93, .66]], [.78, [1, .78, .42]], [1, [1, .52, .30]]];
    function mix(L, x) { var k = 1; while (k < L.length - 1 && L[k][0] < x) k++; var a = L[k - 1], b = L[k], f = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a[1].map(function (v, j) { return v + (b[1][j] - v) * f; }); }
    var shown = "";
    hooks.push(function (t, y, rest, dt) {
      var b = leaves.salah; if (!b || y + H * 1.4 < b.y || y > b.y + b.h + H * .4) return; var over = !rest && performance.now() - moved < 2600 && light[1] + y > b.y && light[1] + y < b.y + b.h;
      var to = rest ? .36 : over ? clamp((light[0] / W - .5) / .76 + .5, .02, .98) : clamp((passed(b, y) - .16) / .66 + .03 * Math.sin(t * .5), .02, .98); at += (to - at) * (rest ? 1 : 1 - Math.exp(-dt * 1.8)); state.sun = [at, 1, mix(SUN, at)];
      var dark = getComputedStyle(root).colorScheme === "dark" ? .74 : 1, c = "rgb(" + mix(SKY, at).map(function (v) { return Math.round(v * dark); }) + ")"; if (c !== shown) { shown = c; root.style.setProperty("--sky", c); }
    });
  })();

  // ---- night comes down over the page ----
  (function () {
    var el = $("#night[data-night]"); if (!el) return; var at = 0;
    hooks.push(function (t, y, rest, dt) { var b = leaves.night; if (!b || y + H < b.y || y > b.y + b.h) return; var to = rest ? .5 : clamp((y - b.y + H * .35) / Math.max(b.h - H * .7, H * .4), 0, 1); at += (to - at) * (rest ? 1 : 1 - Math.exp(-dt * 5)); state.night = at * 1.12 - .06; el.style.setProperty("--n", (state.night * 100).toFixed(2) + "%"); });
  })();

  // ---- the folding phone opens as it comes up the screen ----
  (function () {
    var el = $("#fold"); if (!el) return; var img = $("img", el), at = 0, half = ["l", "r"].map(function (s) { var d = document.createElement("div"), c = document.createElement("div"); d.className = "half " + s; c.style.backgroundImage = "url(" + img.getAttribute("src") + ")"; d.append(c); return d; });
    var io = window.IntersectionObserver && new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); el.append(half[0], half[1]); el.classList.add("on"); } }, { rootMargin: "900px" }); if (io) io.observe(el);
    hooks.push(function (t, y, rest, dt) { var r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > H + 100) return; var to = rest ? 1 : clamp((H * 1.02 - r.top) / (H * .62), 0, 1); to = to * to * (3 - 2 * to); at += (to - at) * (rest ? 1 : 1 - Math.exp(-dt * 6)); el.style.setProperty("--fold", ((1 - at) * 68 + (rest ? 0 : 1.6 * Math.sin(t * .7))).toFixed(2) + "deg"); });
  })();

  // ---- the film plays without sound while it is on the screen; its own buttons stop it ----
  all("video[controls]").forEach(function (v) {
    var own = false; if (!window.IntersectionObserver) return;
    new IntersectionObserver(function (e) { var on = e[e.length - 1].isIntersecting; if (on && !still() && !own) { var q = v.play(); if (q) q.catch(function () {}); } else if (!on) { v.pause(); } }, { threshold: .5 }).observe(v);
    v.addEventListener("pause", function () { var r = v.getBoundingClientRect(); if (r.top > -r.height / 2 && r.bottom < H + r.height / 2 && !v.ended) own = true; }); v.loop = true;
  });

  // ---- keep still ----
  all(".hush").forEach(function (b) { b.addEventListener("click", function () { hush = !hush; b.setAttribute("aria-pressed", String(hush)); b.textContent = hush ? "Let it move" : "Keep still"; if (hush) all("video").forEach(function (v) { v.pause(); }); measure(); }); });

  // ---- begin ----
  measure(); light = [W * .5, H * .2]; state.light = light; if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);
  // the garden comes when the words and the first picture are there
  function plant() { Garden.start(function (ok) { painted = ok; if (!ok) { root.classList.remove("gl"); return; } Garden.wake = wake; all("img[data-mat]").forEach(function (i) { var m = i.dataset.matS != null && window.matchMedia("(max-width: 720px)").matches ? i.dataset.matS : i.dataset.mat; if (m) Garden.light(i, "assets/mat/" + m + ".webp"); }); measure(); }); }
  function soon() { (window.requestIdleCallback || setTimeout)(plant, { timeout: 1200 }); }
  if (document.readyState === "complete") soon(); else window.addEventListener("load", soon);
})();
