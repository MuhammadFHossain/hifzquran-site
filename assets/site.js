/* What moves on the site, and what moves it (DESIGN.md, Movement).

   The flowers sway. A picture moves a few pixels with the scroll, and leans a little under
   the mouse. The gold in it shines a little nearer the mouse, or with the tilt of a phone.
   Then a few parts have one movement that shows what the app does: the opening pages are
   painted, an ayah is repeated step by step, the pieces of the Ramadan picture are painted, the
   folding phone opens, and the ayah at the foot is written out. Words never move, and nothing else enters on scroll. Whatever a click changes takes
   0.25, 0.4 or 0.6 seconds, and the old goes before the new comes.

   With Reduce Motion everything is there, whole and at rest. ?theme=dark or ?theme=light is read in each page's head. */
"use strict";
(function () {
  var HERE = document.currentScript.src.replace(/site\.js.*/, "");      // assets/, from whichever folder the page is in
  var root = document.documentElement, calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  function $(s, e) { return (e || document).querySelector(s); }
  function all(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function still() { return calm.matches; }
  document.addEventListener("touchstart", function () {}, { passive: true });      // without it an iPhone never draws :active
  // new words in the same place: the old ones go first
  function say(el, words) { clearTimeout(el.say); if (calm.matches) { el.textContent = words; return; } if (el.textContent === words) { el.classList.remove("gone"); return; } el.classList.add("gone"); el.say = setTimeout(function () { el.textContent = words; el.classList.remove("gone"); }, 160); }
  if (/Android/i.test(navigator.userAgent)) root.classList.add("android");

  // What is further down waits until the first screen is there, and people who save data get no film and no pages ahead of time.
  var saving = !!(navigator.connection && navigator.connection.saveData); function loaded(f) { if (document.readyState === "complete") f(); else window.addEventListener("load", f); }

  // ---- the light: at the mouse; on a phone it drifts slowly and goes with the tilt ----
  var W = 1, H = 1, T = 0, last = 0, n = 0, moved = -99, fine = window.matchMedia("(pointer: fine)").matches, aim = null, light = [0, 0], tilt = [0, 0], lean = [0, 0];
  window.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { aim = [e.clientX, e.clientY]; moved = performance.now(); go(); } }, { passive: true });
  if (!fine) window.addEventListener("deviceorientation", function (e) { if (e.gamma != null && e.beta != null) lean = [clamp(e.gamma / 40, -1, 1), clamp((e.beta - 48) / 40, -1, 1)]; }, { passive: true });

  // ---- the pictures ----
  var things = [];
  function box(el) { var x = 0, y = 0, e = el; while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { el: el, x: x, y: y, w: el.offsetWidth, h: el.offsetHeight }; }
  var painted = false, queued = false;
  function measure() {
    W = root.clientWidth; H = window.innerHeight; if (painted) Garden.measure();
    things = all(".tilt").map(function (el, k) { var b = box(el), was = things[k] && things[k].el === el ? things[k] : { rx: 0, ry: 0 }; b.depth = +(el.dataset.depth || 1); b.rx = was.rx; b.ry = was.ry; return b; }); go();
  }
  function later() { if (!queued) { queued = true; setTimeout(function () { queued = false; measure(); }, 120); } }

  var hooks = [];                                          // the leaves' own movements: f(time, scroll, still)
  var pace = 1, until = 0;                                 // pace: movement starts in 0.6 seconds. until: the page is changing its height
  var state = { time: 0, dt: 0, light: light, tilt: tilt, still: false, n: 0 }, slow = 0, drops = 0, felt = 0;

  function frame(now) {
    running = false; var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; n++; if (now < until) measure();
    var rest = still(); pace = rest ? 0 : Math.min(1, pace + dt / .6); var y = window.scrollY, f = rest ? 1 : 1 - Math.exp(-dt * 6); T += dt * pace;
    var to = fine || rest ? aim || [W * .7, H * .35] : [W * (.5 + .34 * Math.sin(T * .3) + lean[0] * .4), H * (.46 + .2 * Math.sin(T * .43 + 1) + lean[1] * .3)];
    light[0] += (to[0] - light[0]) * f; light[1] += (to[1] - light[1]) * f; tilt[0] = pace * (.08 * Math.sin(T * .8) + lean[0] * .3); tilt[1] = pace * (.08 * Math.cos(T * .63) + lean[1] * .3);

    things.forEach(function (b) {
      if (!b.w || b.y > y + H + 200 || b.y + b.h < y - 200) return; if (rest) { b.el.style.transform = ""; return; }
      var dx = aim ? (aim[0] - b.x) / b.w * 2 - 1 : 9, dy = aim ? (aim[1] + y - b.y) / b.h * 2 - 1 : 9, on = Math.abs(dx) < 1 && Math.abs(dy) < 1, a = b.w > 700 ? .7 : 1.6;
      b.rx += ((on ? -dy * a : 0) - b.rx) * f; b.ry += ((on ? dx * a : 0) - b.ry) * f;
      b.el.style.transform = "perspective(1500px) translate3d(0," + ((b.y + b.h / 2 - y - H / 2) / H * 20 * b.depth * pace).toFixed(2) + "px,0) rotateX(" + (b.rx * pace).toFixed(3) + "deg) rotateY(" + (b.ry * pace).toFixed(3) + "deg)";
    });
    hooks.forEach(function (h) { h(T, y, rest, dt); });
    if (painted) {
      state.time = T; state.dt = dt; state.still = rest; state.n = n; Garden.frame(state);
      // a machine that cannot keep up gets fewer points, unless that does not help (a phone saving power stays at 30)
      slow += ((now - (state.before || now)) - slow) * .04; state.before = now; if (n % 90 === 0 && n > 200 && drops < 3) { if (drops && slow > felt * .92) { drops = 3; Garden.coarse(1); } else if (slow > 27) { drops++; felt = slow; Garden.coarse(.8); } }
    }
    if (!rest) go(); }
  // after a long rest the page needs only every other picture
  var running = false;
  function go() { if (running || document.hidden) return; running = true; if (performance.now() - Math.max(moved, scrolled, until) > 15000) setTimeout(function () { requestAnimationFrame(frame); }, 17); else requestAnimationFrame(frame); }
  var scrolled = 0;
  window.addEventListener("scroll", function () { scrolled = performance.now(); go(); }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { last = performance.now(); running = false; go(); } });
  window.addEventListener("resize", later); window.addEventListener("load", later); calm.addEventListener("change", later);

  // ---- the opening pages, painted stem by stem as in the app. The words are there all along ----
  var bare = $(".bare"), PAINT = 2.2;
  function onPhone() { return window.matchMedia("(max-width: 560px)").matches; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function draw(list) { return Promise.all(list.map(function (i) { return new Promise(function (ok) { Garden.paint(i, i.currentSrc || i.src, HERE + "shots/" + (onPhone() && i.dataset.paintS || i.dataset.paint) + "-time.webp", PAINT, ok); }); })); }
  function pages() { return all("img[data-paint]").filter(function (i) { return i.offsetWidth; }); }
  // the first time: as soon as the garden can paint
  function first() { if (!bare || bare.hidden || bare.classList.contains("gone")) return; if (still() || !painted) { bare.hidden = true; return; } var b = bare; draw(pages()).then(function () { b.hidden = true; }); }
  // somebody does not wait for it: the finished page is under the bare one, so the bare one goes
  function uncover() { var b = bare; if (!b || b.hidden) return Promise.resolve(); b.classList.add("gone"); return wait(calm.matches ? 0 : 160).then(function () { b.hidden = true; }); }
  // Another print: a page turns over, and the new pages are on its back and under it. As in every mushaf the left page turns to
  // the right to go on. For a name further back the right page turns to the left again.
  // The page is drawn on a canvas as narrow slices of one curve. Its edge goes first and its fold last, so it bends like paper.
  // A phone shows one page. It turns the same way, about its right edge, and goes on out of the window; back, it comes from there.
  (function () {
    var el = $("#book[data-prints]"); if (!el) return; var prints = el.dataset.prints.split(" "), names = all(".prints button"), left = $(".verso", el), right = $(".recto", el), shown = prints[0], want = shown, busy = false;
    function sides() { return left.offsetWidth ? [1, 2] : [1]; }      // the pages that are seen
    function src(p, k, more) { return HERE + "shots/51-" + p + k + (more || "") + ".webp"; }
    function put(i, p, k) { i.dataset.paint = i.dataset.mat = "51-" + p + k; i.src = src(p, k); return i.offsetWidth && i.decode().catch(function () {}); }
    // each page is fetched once and kept, so that a press never waits for the internet a second time
    var kept = {}; function have(u) { return kept[u] = kept[u] || new Promise(function (ok) { var i = new Image(); i.onload = function () { i.decode().then(function () { ok(i); }, function () { ok(i); }); }; i.onerror = function () { delete kept[u]; ok(null); }; i.src = u; }); }
    var reels = {}; function reel(k) { var v = reels[k]; if (!v) { v = reels[k] = document.createElement("video"); v.muted = v.playsInline = true; v.preload = "auto"; v.src = HERE + "shots/51-c" + k + "-pour.mp4"; } return v; }
    function ahead() { prints.forEach(function (p) { sides().forEach(function (k) { have(src(p, k)); if (done[p] || still()) return; have(src(p, k, "-bare")); if (p === "c") reel(k); else have(src(p, k, "-time")); }); }); }
    function mark() { names.forEach(function (b, k) { b.setAttribute("aria-pressed", String(prints[k] === want)); }); }
    function gold(p) { if (painted) [[right, 1], [left, 2]].forEach(function (q) { Garden.light(q[0], p && HERE + "mat/51-" + p + q[1] + ".webp"); }); }
    // The first time a print is chosen it is painted while its page turns, as in the app: Indopak stem by stem, Classic poured round
    // its words (AROUND leaves them out, and is made with tools/export_assets.py). Gives page 1 and page 2 as canvases: the bare page,
    // where the words are from the start, and on it what is painted by now. Gives nothing when they are not here in time
    var done = {}, AROUND = window.Path2D && new Path2D("M94 108H986Q1048 108 1048 170V1831Q1048 1893 986 1893H94Q32 1893 32 1831V170Q32 108 94 108ZM196 448H884L914 478V1382L884 1412H196L166 1382V478ZM305 278L375 227H715L785 278L715 329H375Z"); done[prints[0]] = true;
    function fresh(p) {
      var pour = p === "c", of = sides(); if (done[p] || !painted) return Promise.resolve();
      return Promise.race([Promise.all(of.map(function (k) { return have(src(p, k, "-bare")); }).concat(of.map(function (k) { if (!pour) return have(src(p, k, "-time")); var v = reel(k); v.currentTime = 0; v.playbackRate = 1.3; return v.play().then(function () { return v; }); }))), wait(700)]).catch(function () {}).then(function (got) {
        if (!got || !got.every(Boolean) || want !== p) return;
        var box = document.createElement("span"), wait = of.length; box.className = "bare fresh"; box.setAttribute("aria-hidden", "true"); if (bare) bare.remove(); bare = box; el.append(box);
        var two = of.map(function (k) {
          var c = document.createElement("canvas"), y = c.getContext("2d"), d = Math.min(window.devicePixelRatio || 1, 2), over = got[k - 1 + of.length]; c.className = k === 1 ? "recto" : "verso"; c.width = Math.round(right.offsetWidth * d); c.height = Math.round(el.offsetHeight * d); box.append(c);
          y.imageSmoothingQuality = "high"; y.scale(c.width / 1080, c.height / 2000); y.drawImage(got[k - 1], 0, 0, 1080, 2000);
          if (pour) { y.clip(AROUND, "evenodd"); over.onended = function () { wait--; }; } else { Garden.paint(c, src(p, k), src(p, k, "-time"), PAINT, function () { wait--; }); over = c.nextElementSibling; }
          c.more = function () { if (pour) y.drawImage(over, 32, 108, 1016, 1785); else y.drawImage(over, 0, 0, 1080, 2000); }; return c;
        }), t0 = performance.now();
        requestAnimationFrame(function step(now) { if (box.hidden) return; two.forEach(function (c) { c.more(); }); if (wait > 0 && now - t0 < 5000) return requestAnimationFrame(step); done[p] = true; if (bare === box) uncover(); });
        return two;
      });
    }
    function shownNow() { return new Promise(function (ok) { requestAnimationFrame(function () { requestAnimationFrame(ok); }); }); }
    function sheet(onLeft, onRight, back) {
      var d = Math.min(window.devicePixelRatio || 1, 2), w = right.offsetWidth, one = !left.offsetWidth, out1 = one ? window.innerWidth - el.getBoundingClientRect().right + 8 : 0, h = el.offsetHeight, m = Math.round(h * .08), N = 56, FAR = w * 10, c = document.createElement("canvas"), x = c.getContext("2d");
      c.className = "leafing"; c.setAttribute("aria-hidden", "true"); c.width = (2 * w + 2 * m) * d; c.height = (h + 2 * m) * d; c.style.cssText = "left:" + -m + "px;top:" + -m + "px;width:" + (2 * w + 2 * m) + "px;height:" + (h + 2 * m) + "px";
      // each side at the size it is seen, with the round corners of its outer edge and the gold as it shines now
      function side(img, right, over) {
        var q = document.createElement("canvas"), y = q.getContext("2d"), r = 16, a = right ? 0 : w, b = right ? w : 0, s = right ? -1 : 1; q.width = Math.round(w * d); q.height = Math.round(h * d); y.scale(d, d); y.imageSmoothingQuality = "high";
        y.beginPath(); if (one && y.roundRect) y.roundRect(0, 0, w, h, r); else { y.moveTo(a, 0); y.lineTo(b + s * r, 0); y.quadraticCurveTo(b, 0, b, r); y.lineTo(b, h - r); y.quadraticCurveTo(b, h, b + s * r, h); y.lineTo(a, h); } y.clip();
        var f = y.createLinearGradient(a, 0, a + (b - a) * .12, 0); f.addColorStop(0, "rgba(60,40,10,.26)"); f.addColorStop(.1, "rgba(60,40,10,.16)"); f.addColorStop(1, "rgba(60,40,10,0)"); y.fillStyle = f;
        q.again = function () { if (img) y.drawImage(img, 0, 0, w, h); else { y.fillStyle = "#F9F2E1"; y.fillRect(0, 0, w, h); y.fillStyle = f; } if (over && over.width) y.drawImage(over, 0, 0, w, h); if (!one) y.fillRect(0, 0, w, h); }; q.again(); return q;
      }
      var old = (back || one ? right : left).nextElementSibling, shine = old && old.className === "glint" ? old : null, A = side(onLeft, false, !back && shine), B = side(onRight, true, back && !one && shine), way = back ? -1 : 1, wet = onLeft.more ? A : onRight && onRight.more ? B : null;      // wet: its painting goes on while it turns
      return { el: c, bend: function (t) {
        if (wet) wet.again(); if (one) { var away = clamp(((back ? 1 - t : t) - .4) / .6, 0, 1); c.style.transform = "translateX(" + (away * away * (3 - 2 * away) * out1).toFixed(1) + "px)"; }
        var step = w / N, X = 0, Z = 0, at = [[0, 0, 0]], k; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, 2 * w + 2 * m, h + 2 * m); x.translate(m + w, m + h * .45);
        for (k = 0; k < N; k++) { var u = clamp(t * 1.3 - .3 * Math.pow(1 - (k + .5) / N, 1.4), 0, 1), a = Math.PI * u * u * (3 - 2 * u); X -= way * Math.cos(a) * step; Z += Math.sin(a) * step; at.push([X, Math.max(0, Z), a]); }
        // the shadow on the page it is over
        var out = at[N][0] * FAR / (FAR - at[N][1]), up = at[N][1] / w; if (up > .02 && !(one && out > 0)) { var end = (out < 0 ? -1 : 1) * Math.min(w, Math.abs(out) + w * .5 * up), g = x.createLinearGradient(0, 0, end, 0); g.addColorStop(0, "rgba(42,28,8," + .34 * Math.min(1, up * 1.6) + ")"); g.addColorStop(1, "rgba(42,28,8,0)"); x.fillStyle = g; x.fillRect(Math.min(0, end), -h * .45, Math.abs(end), h); }
        // every slice ends on a whole pixel, so that no seam shows
        for (k = 0; k < N; k++) {
          var f0 = FAR / (FAR - at[k][1]), f1 = FAR / (FAR - at[k + 1][1]), x0 = at[k][0] * f0, x1 = at[k + 1][0] * f1, f = (f0 + f1) / 2, r0 = Math.round((x0 + w + m) * d) / d - w - m, r1 = Math.round((x1 + w + m) * d) / d - w - m; if (r0 === r1) continue;
          var L = x1 < x0, S = L ? A : B, sw = S.width / N, a = clamp(k + (r0 - x0) / (x1 - x0), 0, N), b = clamp(k + (r1 - x0) / (x1 - x0), 0, N), at0 = [Math.min(r0, r1), -h * .45 * f, Math.abs(r1 - r0), h * f], dim = Math.sin(at[k + 1][2]) * (L !== back ? .34 : .2); if (b <= a) continue;
          x.drawImage(S, L ? S.width - b * sw : a * sw, 0, (b - a) * sw, S.height, at0[0], at0[1], at0[2], at0[3]);
          if (dim > .01) { x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(42,28,8," + dim.toFixed(3) + ")"; x.fillRect(at0[0], at0[1], at0[2], at0[3]); x.globalCompositeOperation = "source-over"; }
        }
      } };
    }
    function next() {
      if (busy || want === shown) return; busy = true; var from = shown, p = want, back = prints.indexOf(p) < prints.indexOf(from), one = !left.offsetWidth;
      Promise.all([have(src(from, back || one ? 1 : 2)), have(src(p, 1)), have(src(p, one ? 1 : 2)), uncover()]).then(function (got) {
        if (!got[0] || !got[1] || !got[2]) { want = from; mark(); return; }      // no internet: the print stays
        shown = p; if (still()) return fade(p, got);
        return fresh(p).then(function (two) {
          var leaf = one ? sheet(!back ? got[0] : two ? two[0] : got[1], null, back) : back ? sheet(two ? two[1] : got[2], got[0], true) : sheet(got[0], two ? two[0] : got[1], false); leaf.bend(0); el.append(leaf.el);
          function page(k) { if (two && two[k - 1]) two[k - 1].classList.add("on"); return k === 1 ? put(right, p, 1) : put(left, p, 2); }
          return shownNow().then(function () { el.classList.toggle("back", back); el.classList.add("turning"); gold(null); return page(back !== one ? 1 : 2); }).then(shownNow).then(function () {
            document.body.dataset.print = p;
            // 0.6 seconds, and faster when the next print is already chosen
            return new Promise(function (ok) { var last = 0, t = 0; requestAnimationFrame(function step(now) { t = Math.min(1, t + (last ? now - last : 0) / (want === shown ? 600 : 260)); last = now; leaf.bend(t); if (t < 1) requestAnimationFrame(step); else ok(); }); });
          }).then(function () { return page(back !== one ? 2 : 1); }).then(shownNow).then(function () { leaf.el.remove(); gold(p); });
        });
      }).then(function () { el.classList.remove("turning"); busy = false; next(); });
    }
    // with Reduce Motion the new pages come over the old ones
    function fade(p, got) {
      var over = document.createElement("span"); over.className = "over"; [got[2], got[1]].forEach(function (i, k) { i = i.cloneNode(); i.className = k ? "recto" : "verso"; over.append(i); }); el.append(over);
      return shownNow().then(function () { document.body.dataset.print = p; el.classList.add("turning"); over.classList.add("on"); gold(null); return wait(0); }).then(function () { return Promise.all([put(right, p, 1), put(left, p, 2)]); }).then(shownNow).then(function () { over.remove(); gold(p); });
    }
    names.forEach(function (b, k) { b.addEventListener("click", function () { want = prints[k]; mark(); next(); }); ["pointerenter", "pointerdown", "focus"].forEach(function (n) { b.addEventListener(n, ahead); }); });
    // the other prints are fetched once the page itself is there
    if (!saving) loaded(ahead);
  })();

  // ---- everything under the first screen. It begins again when the page comes in another language ----
  function furnish() {
    hooks.length = 0;

    // the mushaf's own face is large: it is fetched when words set in it come near
    (function () {
      var ar = all(".ar"); if (!ar.length) return;
      function show() { ar.forEach(function (a) { a.classList.add("ready"); }); measure(); }
      if (!window.IntersectionObserver || !document.fonts) { show(); return; }
      var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); document.fonts.load("40px UthmanicHafs", ar[0].textContent).then(show, show); } }, { rootMargin: "1200px 0px" });
      ar.forEach(function (a) { io.observe(a.parentNode); });
    })();

    // ---- repeating, step by step on the app's own screens: an ayah is tapped, then another, the number beside Repeat opens the panel, 5 times is chosen, and each plays 5 times. The beads beside it count ----
    (function () {
      var el = $("#again"); if (!el || !window.IntersectionObserver) return;
      // where ayat 1 to 5 of Al-Mulk stand on this screen of 1320 by 2868, and the signs that end the first two. The Urdu one is the Indopak page
      var ur = root.lang === "ur", AYAT = ur ? [[[89, 563, 1231, 716], [1037, 716, 1231, 869]], [[89, 716, 1052, 869], [690, 869, 1231, 1022]], [[89, 869, 704, 1022], [89, 1022, 1231, 1175], [950, 1175, 1231, 1327]], [[89, 1175, 964, 1327], [769, 1327, 1231, 1480]], [[89, 1327, 773, 1480], [89, 1480, 1231, 1633]]]
        : [[[290, 563, 1246, 716]], [[73, 563, 304, 716], [73, 716, 1246, 869]], [[73, 869, 1246, 1022], [453, 1022, 1246, 1175]], [[73, 1022, 466, 1175], [450, 1175, 1246, 1327]], [[73, 1175, 463, 1327], [73, 1327, 1246, 1480], [1010, 1480, 1246, 1633]]];
      var ENDS = ur ? [[1078, 819], [737, 959]] : [[333, 640], [118, 794]], turned = root.dir === "rtl", NAME = { ar: "الآية", ur: "آیت", fr: "Verset", id: "Ayat", es: "Aleya" }[root.lang] || "Ayah";
      function make(tag, cls, to) { var e = document.createElement(tag); e.className = cls; return to.appendChild(e); }
      // the wash over a few ayat, in one piece with round corners as in the app: down its right side and up its left
      function wash(list) {
        var rows = []; list.forEach(function (k) { AYAT[k].forEach(function (q) { var r = rows[rows.length - 1]; if (r && r[1] === q[1]) { r[0] = Math.min(r[0], q[0]); r[2] = Math.max(r[2], q[2]); } else rows.push(q.slice()); }); });
        var parts = [[]]; rows.forEach(function (r) { var was = parts[parts.length - 1], up = was[was.length - 1]; if (up && (r[0] >= up[2] || r[2] <= up[0])) parts.push([r]); else was.push(r); });
        return parts.map(function (rs) {
          var p = []; rs.forEach(function (r) { p.push([r[2], r[1]], [r[2], r[3]]); }); rs.slice().reverse().forEach(function (r) { p.push([r[0], r[3]], [r[0], r[1]]); });
          p = p.filter(function (c, i) { var a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return !(a[0] === c[0] && c[0] === b[0]) && !(c[0] === b[0] && c[1] === b[1]); });
          return p.map(function (c, i) { function near(q) { var x = q[0] - c[0], y = q[1] - c[1], l = Math.hypot(x, y), m = Math.min(34, l / 2) / l; return (c[0] + x * m).toFixed() + " " + (c[1] + y * m).toFixed(); } return (i ? "L" : "M") + near(p[(i + p.length - 1) % p.length]) + "Q" + c.join(" ") + " " + near(p[(i + 1) % p.length]); }).join("") + "Z";
        }).join("");
      }
      var NS = "http://www.w3.org/2000/svg", svg = el.appendChild(document.createElementNS(NS, "svg")); svg.setAttribute("viewBox", "0 0 1320 2868"); svg.setAttribute("aria-hidden", "true");
      function shape(list, cls) { var p = svg.appendChild(document.createElementNS(NS, "path")); p.setAttribute("d", wash(list)); p.setAttribute("class", cls); return p; }
      var one = AYAT.map(function (a, k) { return shape([k], ""); }), both = shape([0, 1], ""), played = AYAT.map(function (a, k) { return shape([k], "plays"); });
      var glass = make("span", "glass", el), keys = [make("i", "bar", glass), make("i", "bar two", glass), make("i", "bar three", glass)], bars = [make("i", "bar name", glass), make("i", "bar name", glass)], panel = make("i", "over", glass), five = make("i", "five", panel), finger = make("i", "finger", glass), top = 0, z = 1;
      var row = make("p", "count", $("#repeat .duet > div")), name = make("span", "", row), beads = [0, 1, 2, 3, 4].map(function () { return make("i", "", row); }); row.setAttribute("aria-hidden", "true"); name.textContent = NAME + " 1"; count(0, 3, 0);
      // the picture of the bars: the whole bar with an ayah picked for 3 times, for 5, the whole bar while it plays, and under them the 32 names two by two (tools/export_assets.py steps):
      // 1 and 2 for 3 times, then each ayah for 5 times and its five plays
      function bar(k) {
        if (k === top) return; var b = bars[++z % 2]; top = k; keys[0].classList.toggle("on", !!k); keys[1].classList.toggle("on", k > 2); keys[2].classList.toggle("on", k > 2 && (k - 3) % 6 > 0); if (!k) { bars.forEach(function (e) { e.classList.remove("on"); }); return; }
        b.style.backgroundPosition = (k % 2 ? 0 : COL) + "% " + (3 + (k - 1 >> 1)) / 18 * 100 + "%"; bars[(z + 1) % 2].style.zIndex = 1; b.style.zIndex = 2; b.classList.add("on"); if (!still()) b.animate({ opacity: [0, 1] }, 400);
      }
      function mark(e) { one.concat(both, played).forEach(function (p) { p.classList.toggle("on", p === e); }); }
      function count(k, of, n) { say(name, NAME + " " + (k + 1)); beads.forEach(function (b, j) { b.className = (j < of ? "is" : "") + (j < n ? " full" : ""); }); }
      function pick(k) { mark(one[k]); bar(3 + k * 6); count(k, 5, 0); }
      function play(k, n) { mark(played[k]); bar(3 + k * 6 + n); count(k, 5, n); }
      function point(x, y) { finger.style.left = x * 100 + "%"; finger.style.top = y * 100 + "%"; finger.classList.add("on"); }
      function press() { finger.animate({ scale: [1, .74, 1] }, 450); }
      // the rings are empty for a moment when an ayah begins, then one fills for each play
      function plays(k) { return [[function () { play(k, 1); count(k, 5, 0); }, .8]].concat([1, 2, 3, 4, 5].map(function (n) { return [function () { play(k, n); }, 2.3]; })); }
      function open(on) { panel.classList.toggle("on", on); }
      function clear() { mark(); bar(0); open(false); five.classList.remove("on"); finger.classList.remove("on"); count(0, 3, 0); }
      function at(k) { return [ENDS[k][0] / 1320, ENDS[k][1] / 2868]; }
      function side(x) { return turned ? 1 - x : x; }
      // each step, and the seconds until the next, divided by PACE
      function show() {
        function tap(place, then, wait) { return [[function () { point(place[0], place[1]); }, 1.3], [function () { press(); then(); }, wait]]; }
        return [[clear, 1.6]].concat(tap(at(0), function () { mark(one[0]); bar(1); count(0, 3, 0); }, 1.8), tap(at(1), function () { mark(both); bar(2); count(1, 3, 0); }, 2), tap([side(.76), .948], function () { open(true); finger.classList.remove("on"); }, 2.2),
          tap([side(FIVE), ROW], function () { five.classList.add("on"); count(1, 5, 0); }, 1.8), tap([side(.638), .948], function () { open(false); finger.classList.remove("on"); }, .1), plays(0), plays(1), [[function () {}, 1.6]]);
      }
      var PACE = 1.5, FIVE = .5, ROW = .706, COL = 100, steps = show(), i = 0, next = 0, seen = false, here = false;
      el.addEventListener("click", function (e) {
        var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1320, y = (e.clientY - r.top) / r.height * 2868; if (!here || panel.classList.contains("on")) return;
        AYAT.forEach(function (a, k) { if (a.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })) { if (still()) { play(k, 5); return; } finger.classList.remove("on"); steps = [[function () { pick(k); }, 1.4]].concat(plays(k), [[function () {}, 1.6]]); i = 0; next = T; } });
      });
      // the app's bars and panel come when the phone is near, and it starts when most of the phone is in the window
      new IntersectionObserver(function (es, io) {
        if (!es[es.length - 1].isIntersecting) return; io.disconnect();
        Promise.all([["bars", keys.concat(bars)], ["panel", [panel, five]]].map(function (p) { var img = new Image(); img.src = el.dataset[p[0]]; return img.decode().then(function () { p[1].forEach(function (e) { e.style.backgroundImage = "url(" + img.src + ")"; }); }); })).then(function () { here = true; next = T; go(); }, function () {});
      }, { rootMargin: "700px" }).observe(el);
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; }, { threshold: .5 }).observe(el);
      hooks.push(function (t, y, rest) {
        if (!here) return; if (rest) { if (!top) play(0, 5); return; } if (!seen || t < next) return;
        if (i >= steps.length) { steps = show(); i = 0; } next = t + steps[i][1] / PACE; steps[i++][0]();
      });
    })();

    // ---- one ayah at a time ----
    (function () {
      var el = $("#one"); if (!el) return; var ayat = all(".ayah", el), ref = $("#one-ref"), number = $("#one-number"), at = 0, back = $("#one-back"), next = $("#one-next"), more = next.textContent;
      function digit(k) { return root.lang === "ar" ? String.fromCharCode(0x660 + k) : String(k); }
      function go1(k) { k = clamp(k, 0, ayat.length); if (k === ayat.length) k = 0; at = k; ayat.forEach(function (a, j) { a.classList.toggle("on", j === k); a.setAttribute("aria-hidden", String(j !== k)); }); say(ref, el.dataset.ref.replace("{n}", digit(k + 1))); say(number, digit(k + 1)); back.disabled = !k; say(next.firstElementChild, k === ayat.length - 1 ? el.dataset.again : more); }
      back.addEventListener("click", function () { go1(at - 1); }); next.addEventListener("click", function () { go1(at + 1); }); go1(0);
    })();

    // ---- Ramadan: the pieces of 17 days, painted one after another once the screen is there ----
    (function () {
      var el = $("#thirty"), DAYS = 17; if (!el) return; var bits = [], done = 0, next = 0;
      loaded(function () { for (var k = 0; k < DAYS; k++) { var i = document.createElement("i"); i.style.backgroundPosition = (root.dir === "rtl" ? 5 - k % 6 : k % 6) * 20 + "% " + Math.floor(k / 6) * 25 + "%"; i.style.setProperty("--ox", 20 + k * 37 % 60 + "%"); i.style.setProperty("--oy", 20 + k * 53 % 60 + "%"); el.append(i); bits.push(i); } go(); });
      hooks.push(function (t, y, rest) { if (done === DAYS || !bits.length) return; if (rest) { for (; done < DAYS; done++) bits[done].classList.add("done"); return; } var r = el.getBoundingClientRect(); if (t > next && r.top < H * .8 && r.bottom > 0) { bits[done++].classList.add("done"); next = t + .16; } });
    })();

    // ---- the folding phone opens once, in 1.4 seconds, when most of it is on the screen ----
    (function () {
      var el = $("#fold"); if (!el) return; var img = $("img", el), at = 0, begun = false, half = ["l", "r"].map(function (s) { var d = document.createElement("div"), c = document.createElement("div"); d.className = "half " + s; c.style.backgroundImage = "url(" + img.getAttribute("src") + ")"; d.append(c); return d; });
      var io = window.IntersectionObserver && new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); el.append(half[0], half[1]); el.classList.add("on"); } }, { rootMargin: "900px" }); if (io) io.observe(el);
      hooks.push(function (t, y, rest, dt) { if (at === 1) return; begun = begun || rest || (function (r) { return r.top + r.height * .7 < H; })(el.getBoundingClientRect()); if (!begun) return; at = rest ? 1 : Math.min(1, at + dt / 1.4); el.style.setProperty("--fold", ((1 - at * at * (3 - 2 * at)) * 68).toFixed(2) + "deg"); });
    })();

    // ---- the ayah at the foot is written out once, when it is on the screen: the pen's way is in its map (tools/export_assets.py, pen_order).
    // The picture itself is not touched. It is hidden until the last letter is there, or shown at once when anything is missing ----
    (function () {
      var el = $(".foot-ayah"), img = el && $("picture > img", el), SECONDS = 2, SOFT = 9; if (!el || still() || !window.IntersectionObserver) return; var c = document.createElement("canvas"), x, dots, bits, w, at = 0, ready = false, over = false;
      el.classList.add("blank"); c.setAttribute("aria-hidden", "true");
      function whole() { over = true; el.classList.remove("blank", "told"); c.remove(); }
      function begin(map) {
        var d = window.devicePixelRatio || 1, q, a, t; w = img.offsetWidth; c.width = Math.round(w * d); c.height = Math.round(img.offsetHeight * d); c.style.cssText = "left:" + img.offsetLeft + "px;top:" + img.offsetTop + "px;width:" + w + "px;height:" + img.offsetHeight + "px";
        x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(map, 0, 0, c.width, c.height); t = x.getImageData(0, 0, c.width, c.height).data; x.clearRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); bits = x.getImageData(0, 0, c.width, c.height); a = bits.data; x.clearRect(0, 0, c.width, c.height);
        dots = []; for (q = 3; q < a.length; q += 4) if (a[q]) { dots.push(q, a[q], t[q - 1]); a[q] = 0; } img.after(c); ready = true;
      }
      var io = new IntersectionObserver(function (es) {
        if (!es[es.length - 1].isIntersecting) return; io.disconnect(); img.loading = "eager"; var map = new Image();
        img.decode().then(function () { map.src = img.currentSrc.replace(".svg", "-time.webp"); return map.decode(); }).then(function () { if (!over) begin(map); }).catch(whole);
      }, { rootMargin: "900px" }); io.observe(el);
      hooks.push(function (t, y, rest, dt) {
        if (over) return; if (rest) { whole(); return; } if (!ready) return; if (img.offsetWidth !== w) { whole(); return; }
        if (!at) { var r = img.getBoundingClientRect(); if (r.bottom > H * .96 || r.bottom < 0) return; }
        at += dt; var pen = at / SECONDS * (255 + SOFT), a = bits.data, k, on; for (k = 0; k < dots.length; k += 3) { on = (pen - dots[k + 2]) / SOFT; a[dots[k]] = on <= 0 ? 0 : on >= 1 ? dots[k + 1] : dots[k + 1] * on; } x.putImageData(bits, 0, 0);
        if (at > SECONDS / 3) el.classList.add("told"); if (at >= SECONDS) whole();
      });
    })();

    // ---- the film plays without sound while it is on the screen; its own buttons stop it ----
    all("video[controls]").forEach(function (v) {
      var own = false, still0 = function () { v.poster = onPhone() && v.dataset.posterS || v.dataset.poster; }; if (!window.IntersectionObserver) { still0(); return; }
      var near = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { near.disconnect(); still0(); } }, { rootMargin: "500px" }); loaded(function () { near.observe(v); });
      new IntersectionObserver(function (e) { var on = e[e.length - 1].isIntersecting; if (on && !still() && !own && !saving) { var q = v.play(); if (q) q.catch(function () {}); } else if (!on) { v.pause(); } }, { threshold: .5 }).observe(v);
      v.addEventListener("pause", function () { var r = v.getBoundingClientRect(); if (r.top > -r.height / 2 && r.bottom < H + r.height / 2 && !v.ended) own = true; }); v.loop = true;
    });

    // ---- a question: the space opens and the words come into it. Closing, the words go first ----
    all("details:not(.lang)").forEach(function (d) {
      var top = $("summary", d), open = d.open; d.classList.toggle("shut", !open);
      top.addEventListener("click", function (e) {
        e.preventDefault(); open = !open;
        if (still()) { d.open = open; d.classList.toggle("shut", !open); d.style.height = ""; return; }
        var from = d.getBoundingClientRect().height, to; d.open = true; d.style.height = "auto"; to = open ? d.getBoundingClientRect().height : top.offsetHeight + d.offsetHeight - d.clientHeight;
        d.style.height = from + "px"; d.offsetHeight; d.classList.toggle("shut", !open); d.style.height = to + "px"; until = performance.now() + 900; go();
      });
      d.addEventListener("transitionend", function (e) { if (e.target === d && e.propertyName === "height") { d.style.height = ""; d.open = open; } });
    });
  }

  // ---- the menu: another place on the page comes like another page, or ten screens would fly past ----
  // The words that go have names of their own (styles.css), so that they are gone before the new ones are there.
  function going(on) { root.classList.toggle("going", on); }
  window.addEventListener("pageswap", function (e) { if (e.viewTransition) going(true); }); window.addEventListener("pagehide", function () { going(false); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1)); if (!to || e.metaKey || e.ctrlKey || e.shiftKey || still() || !document.startViewTransition) return;
    e.preventDefault(); going(true); document.startViewTransition(function () { going(false); location.hash = a.hash; to.scrollIntoView(); });
  });

  // ---- the languages. The menu is a paper that unrolls under the globe, and its names come one after another. A new language changes the words
  // and nothing else: the old ones go, the new ones come, and the book, the vine and the flowers stay where they are ----
  (function () {
    var d = $(".lang"), top = d && $("summary", d), menu = d && $(".menu", d), moves = [], pages = {}, asked = 0, at = location.pathname; if (!d) return;
    function play(el, frames, o) { var a = el.animate(frames, Object.assign({ fill: "both", easing: "ease-in-out" }, o)); moves.push(a); return a; }
    function open(on) {
      if (on === (d.open && !d.classList.contains("shut"))) return Promise.resolve();
      var low = 80, tall = d.open ? menu.offsetHeight : low, seen = d.open ? +getComputedStyle(menu).opacity : 0, rows = all("li", menu), calmly = still(); d.open = true; d.classList.toggle("shut", !on);
      moves.forEach(function (a) { a.cancel(); }); moves = []; var full = menu.offsetHeight; if (calmly) low = tall = full;
      if (!calmly) rows.forEach(function (r, k) { if (on) play(r, { opacity: [seen, 1] }, { duration: 250, delay: 70 + k * 40 }); else play(r, { opacity: [1, 0] }, { duration: 80, delay: (rows.length - 1 - k) * 20 }); });
      play(menu, { opacity: [seen, on ? 1 : 0] }, on ? { duration: 120 } : { duration: 110, delay: calmly ? 0 : 150 });
      return play(menu, { height: [tall + "px", (on ? full : low) + "px"] }, on ? { duration: 400, easing: "cubic-bezier(.3, 0, .1, 1)" } : { duration: 260 }).finished.then(function () { if (!on) d.open = false; moves.forEach(function (a) { a.cancel(); }); moves = []; }, function () {});
    }
    top.addEventListener("click", function (e) { e.preventDefault(); open(!d.open || d.classList.contains("shut")); all("a", d).forEach(function (a) { if (!saving) page(a.href); }); });
    document.addEventListener("pointerdown", function (e) { if (d.open && !d.contains(e.target)) open(false); }); d.addEventListener("focusout", function (e) { if (e.relatedTarget && !d.contains(e.relatedTarget)) open(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && d.open) { open(false); top.focus(); } });
    loaded(function () { if (document.fonts) { document.fonts.load("1em AmiriName", "ع"); document.fonts.load("1em NastaliqName", "و"); } });      // or the names change their letters as the menu opens

    // the same page in another language, with its letters and its store buttons
    function page(url) { return pages[url] = pages[url] || fetch(url).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { return new DOMParser().parseFromString(t, "text/html"); }).catch(function (e) { delete pages[url]; throw e; }); }
    function ready(doc, url) {
      var face = { ar: "Amiri", ur: "Nastaliq" }[doc.documentElement.lang], wants = all(".stores img", doc).map(function (i) { var n = new Image(); n.src = new URL(i.getAttribute("src"), url).href; return n.decode().catch(function () {}); });
      if (face && document.fonts) wants.push(document.fonts.load("1em " + face, "ع")); return Promise.race([Promise.all(wants), wait(2500)]);
    }
    // the words that are seen: all of them but the name of the site and the globe, which only move when the page is read from the other side
    function words(turned) { return all((turned ? ".wordmark, .lang, " : "") + "header nav > a, .words > *, .prints, footer > .wrap, " + ($(".hero") ? "main > .leaf:not(.hero)" : "main > *")); }
    function fade(els, on, late) { return Promise.all(els.map(function (e) { var o = getComputedStyle(e).opacity; return e.animate({ opacity: on ? [0, o] : [o, 0] }, { duration: on ? 300 : 200, delay: late || 0, easing: on ? "ease-out" : "ease-in", fill: "both" }).finished; })); }
    function free(a) { a.cancel(); }
    function whole(el, name, url) { return new URL(el.getAttribute(name), url).href; }
    // one part of the page takes the words of another that is built the same way
    function take(old, now, url) {
      if (old.nodeType === 3) { if (old.data !== now.data) old.data = now.data; return; } if (old.nodeType !== 1) return;
      [].slice.call(old.attributes).concat([].slice.call(now.attributes)).forEach(function (q) {
        var n = q.name, v = now.getAttribute(n); if (/^(class|style|open|aria-pressed)$/.test(n)) return; if (v === null) { old.removeAttribute(n); return; }
        if (n === "src" || n === "href" && v[0] !== "#") v = whole(now, n, url); if (old.getAttribute(n) !== v) old.setAttribute(n, v);
      });
      if (old.childNodes.length !== now.childNodes.length) throw new Error("built another way"); [].slice.call(old.childNodes).forEach(function (c, k) { take(c, now.childNodes[k], url); });
    }
    function change(doc, url, push) {
      var hero = $(".hero"), book = $("#book"), was = book && box(book), main = $("main"), next = $("main", doc), foot = $("footer"), other = $("footer", doc), gardens = all(".garden", other);
      // what stays has its addresses from the root, because the folder of the page changes
      all(".garden [srcset], .garden [src], .garden [data-grow], .wordmark img, #book > img").forEach(function (e) { ["srcset", "src", "data-grow"].forEach(function (n) { if (e.hasAttribute(n)) e.setAttribute(n, whole(e, n, document.baseURI)); }); });
      all("head > link[rel*=icon]").forEach(function (e) { e.href = whole(e, "href", document.baseURI); });
      if (push) history.pushState(null, "", url); at = location.pathname;
      [".skip", ".top, .slim", ".words", ".prints"].forEach(function (q) { var e = $(q), n = $(q, doc); if (e && n) take(e, n, url); }); if (book) all("#book > img", doc).forEach(function (n) { $("#book > img." + n.className).alt = n.alt; });
      all("head > meta[name], head > meta[property], head > link[rel=canonical]", doc).forEach(function (n) { var k = n.name ? "name" : n.getAttribute("property") ? "property" : "rel", e = $("head > [" + k + "='" + n.getAttribute(k) + "']"); if (e) take(e, n, url); });
      document.title = doc.title; root.lang = doc.documentElement.lang; root.dir = doc.documentElement.dir;
      while (hero ? hero.nextSibling : main.firstChild) (hero ? hero.nextSibling : main.firstChild).remove();
      if (hero) while ($(".hero", next)) next.firstChild.remove(); main.append.apply(main, [].slice.call(next.childNodes));
      all(".garden", foot).forEach(function (g, k) { gardens[k].replaceWith(g); }); foot.replaceWith(other);
      if (painted) Garden.same(); furnish(); lit(); measure();
      if (!book || still()) return 0;
      // the book goes to its new place. When it stands on the other side now, the words wait until it has passed them
      var is = box(book), x = was.x + was.w / 2 - is.x - is.w / 2, far = Math.abs(x) > is.w * .2; book.animate({ transform: ["translate(" + x + "px," + (was.y + was.h / 2 - is.y - is.h / 2) + "px) scale(" + was.w / is.w + ")", "none"] }, { duration: far ? 600 : 400, easing: far ? "cubic-bezier(.4, 0, .2, 1)" : "cubic-bezier(.3, 0, .1, 1)" }); return far ? 300 : 0;
    }
    function star(lang) { all("a", d).forEach(function (a) { if (a.lang === lang) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }
    function tell(url, push) {
      var mine = ++asked; return page(url).then(function (doc) { return Promise.all([doc, ready(doc, url), wait(push ? 250 : 0)]); }).then(function (got) {
        if (mine !== asked) return; var doc = got[0], turned = doc.documentElement.dir !== root.dir;
        return uncover().then(function quiet() { return $(".turning") && wait(60).then(quiet); }).then(function () { return Promise.all([fade(words(turned), false), open(false)]); }).then(function (both) {
          var gone = both[0];
          delete pages[url]; var late = change(doc, url, push); gone.forEach(free); return fade(words(turned), true, late);
        }).then(function (come) { come.forEach(free); });
      }).catch(function () { if (navigator.onLine) location.href = url; else { star(root.lang); open(false); } });      // no internet: the language stays
    }
    d.addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; try { localStorage.setItem("lang", a.lang); } catch (x) {}
      if (!a.animate || !window.fetch) return; e.preventDefault(); if (a.hasAttribute("aria-current")) { open(false); return; }
      star(a.lang); top.focus({ preventScroll: true }); tell(a.href, true);
    });
    window.addEventListener("popstate", function () { if (location.pathname !== at) tell(location.href.replace(/#.*/, ""), false); });
  })();

  // ---- begin ----
  furnish(); measure(); light = [W * .7, H * .35]; state.light = light; if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);
  // the garden comes when the words and the first picture are there
  function lit() { if (painted) all("img[data-mat]").forEach(function (i) { var m = i.dataset.matS != null && onPhone() ? i.dataset.matS : i.dataset.mat; if (m) Garden.light(i, HERE + "mat/" + m + ".webp"); }); }
  function plant() { Garden.start(function (ok) { painted = ok; if (!ok) { root.classList.remove("gl"); return; } Garden.wake = go; lit(); measure(); first(); }); }
  function soon() { (window.requestIdleCallback || setTimeout)(plant, { timeout: 1200 }); }
  loaded(soon);
})();
