/* What moves on the site, and what moves it (DESIGN.md, Movement).

   The flowers sway. A picture moves a few pixels with the scroll, and leans a little under
   the mouse. The gold in it shines a little nearer the mouse, or with the tilt of a phone.
   Then a few parts have one movement that shows what the app does: the opening pages are
   painted, the ayah that plays is marked, the thirty pieces are filled, the folding phone
   opens. Words never move, and nothing enters on scroll. Whatever a click changes takes
   0.25, 0.4 or 0.6 seconds, and the old goes before the new comes.

   With Reduce Motion, or after "Stop animations" at the foot of the page, everything is
   there, whole and at rest. ?theme=dark or ?theme=light is read in each page's head. */
"use strict";
(function () {
  var root = document.documentElement, calm = window.matchMedia("(prefers-reduced-motion: reduce)"), hush = false;
  function $(s, e) { return (e || document).querySelector(s); }
  function all(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function still() { return calm.matches || hush; }
  // new words in the same place: the old ones go first
  function say(el, words) { clearTimeout(el.say); if (calm.matches) { el.textContent = words; return; } if (el.textContent === words) { el.classList.remove("gone"); return; } el.classList.add("gone"); el.say = setTimeout(function () { el.textContent = words; el.classList.remove("gone"); }, 160); }
  if (/Android/i.test(navigator.userAgent)) root.classList.add("android");

  // the mushaf's own face is large: it is fetched when words set in it come near
  (function () {
    var ar = all(".ar"); if (!ar.length) return;
    function show() { ar.forEach(function (a) { a.classList.add("ready"); }); measure(); }
    if (!window.IntersectionObserver || !document.fonts) { show(); return; }
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); document.fonts.load("40px UthmanicHafs", ar[0].textContent).then(show, show); } }, { rootMargin: "1200px 0px" });
    ar.forEach(function (a) { io.observe(a.parentNode); });
  })();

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
  var pace = 1, until = 0;                                 // pace: movement stops and starts in 0.6 seconds. until: the page is changing its height
  var state = { time: 0, dt: 0, light: light, tilt: tilt, still: false, n: 0 }, slow = 0, drops = 0, felt = 0;

  function frame(now) {
    running = false; var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; n++; if (now < until) measure();
    pace = calm.matches ? 0 : clamp(pace + (hush ? -dt : dt) / .6, 0, 1); var rest = !pace && still() && !(hush && state.growing), y = window.scrollY, f = rest ? 1 : 1 - Math.exp(-dt * 6); T += dt * pace;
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
      state.time = T; state.dt = dt; state.still = rest; state.n = n; state.growing = Garden.frame(state);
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

  // ---- the opening pages, painted as in the app: Madina and Indopak stem by stem, Classic poured. The words are there all along ----
  var bare = $(".bare"), PAINT = 2.2, turn = 0;
  function onPhone() { return window.matchMedia("(max-width: 560px)").matches; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function draw(list) { return Promise.all(list.map(function (i) { return new Promise(function (ok) { Garden.paint(i, i.currentSrc || i.src, "assets/shots/" + i.dataset.paint + "-time.webp", PAINT, ok); }); })); }
  function pages() { return all("img[data-paint]").filter(function (i) { return i.offsetWidth; }); }
  // the first time: as soon as the garden can paint
  function first() { if (!bare) return; if (still() || !painted) { bare.hidden = true; return; } var me = turn; draw(pages()).then(function () { if (me === turn) bare.hidden = true; }); }
  (function () {
    var el = $("#book[data-prints]"); if (!el) return; var prints = el.dataset.prints.split(" "), names = all(".prints button");
    function src(p, k, more) { return "assets/shots/51-" + p + k + (more || "") + ".webp"; }
    function have(u) { var i = new Image(); i.src = u; return i.decode().catch(function () {}); }
    function gold(p) { if (painted) all("img[data-paint]", el).forEach(function (i) { Garden.light(i, p && "assets/mat/" + i.dataset.paint + ".webp"); }); }
    function clean() { all(".pour", el).forEach(function (v) { v.remove(); }); }
    function pick(p) {
      var me = ++turn, two = [1, 2], bares = two.map(function (k) { return src(p, k, "-bare"); }); names.forEach(function (b, k) { b.setAttribute("aria-pressed", String(prints[k] === p)); });
      Promise.all(bares.concat(two.map(function (k) { return src(p, k); })).map(have)).then(function () {
        if (me !== turn) return; document.body.dataset.print = p; el.classList.add("out");      // the old pages go first
        return wait(still() ? 0 : 200).then(function () {
          if (me !== turn) return; clean();
          all("img[data-paint]", el).forEach(function (i) { var k = i.classList.contains("recto") ? 1 : 2; i.dataset.paint = "51-" + p + k; i.src = src(p, k); }); gold(null);
          bare.hidden = still() || (p !== "c" && !painted); bare.style.backgroundImage = "url(" + src(p, 2, "-bare") + "),url(" + src(p, 1, "-bare") + ")"; el.classList.remove("out"); if (bare.hidden) { gold(p); return; }
          return wait(260).then(function () { if (me !== turn) return; return p === "c" ? pour(two) : draw(pages()); }).then(function () { if (me === turn) { bare.hidden = true; clean(); gold(p); } });
        });
      });
    }
    function pour(two) {
      return Promise.all(two.map(function (k) { return new Promise(function (ok) {
        var v = document.createElement("video"), i = $(k === 1 ? ".recto" : ".verso", el); v.muted = v.playsInline = true; v.className = "pour"; v.setAttribute("aria-hidden", "true"); v.src = src("c", k).replace(".webp", "-pour.mp4");
        v.style.cssText = "left:" + (i.offsetLeft + i.offsetWidth * .02963) + "px;top:" + i.offsetHeight * .054 + "px;width:" + i.offsetWidth * .94074 + "px;height:" + i.offsetHeight * .8925 + "px";
        v.addEventListener("ended", ok); v.addEventListener("error", ok); setTimeout(ok, 6000); el.append(v); var q = v.play(); if (q) q.catch(ok);
      }); }));
    }
    names.forEach(function (b, k) { b.addEventListener("click", function () { pick(prints[k]); }); });
  })();

  // ---- the ayah that repeats: each three times, then together, as the app plays them ----
  (function () {
    var el = $("#again"); if (!el) return;
    // where ayat 1 to 5 of Al-Mulk stand on this screen of 1080 by 2400
    var AYAT = [[[238, 465, 1012, 594]], [[58, 465, 238, 594], [54, 594, 1012, 723]], [[58, 723, 1012, 852], [361, 852, 1012, 981]], [[58, 852, 361, 981], [367, 981, 1012, 1110]], [[58, 981, 367, 1110], [58, 1110, 1012, 1239], [828, 1239, 1012, 1368]]];
    var PLAN = [[0], [1], [0, 1], [2], [0, 1, 2]], TIMES = 3, plan = 0, play = 0, part = 0, since = 0, page = el.appendChild(document.createElement("span")), marks = AYAT.map(function (r) { return r.map(function (q) { var i = document.createElement("i"); i.style.cssText = "left:" + q[0] / 10.8 + "%;top:" + q[1] / 24 + "%;width:" + (q[2] - q[0]) / 10.8 + "%;height:" + (q[3] - q[1]) / 24 + "%"; page.append(i); return i; }); });
    function paint() { var set = PLAN[plan], on = set[part]; marks.forEach(function (m, k) { m.forEach(function (i) { i.classList.toggle("on", k === on); }); }); }
    paint();
    el.addEventListener("click", function (e) { var r = page.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1080, y = (e.clientY - r.top) / r.height * 2400; AYAT.forEach(function (a, k) { if (a.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; })) { PLAN = [[k]].concat(k ? [Array.from({ length: k + 1 }, function (_, j) { return j; })] : [[1], [0, 1]]); plan = play = part = 0; since = T; paint(); } }); });
    hooks.push(function (t, y, rest) { if (rest || t - since < 1.35 || !el.offsetParent) return; since = t; if (++part >= PLAN[plan].length) { part = 0; if (++play >= TIMES) { play = 0; plan = (plan + 1) % PLAN.length; } } paint(); });
  })();

  // ---- one ayah at a time ----
  (function () {
    var el = $("#one"); if (!el) return; var ayat = all(".ayah", el), ref = $("#one-ref"), day = $("#day"), at = 0, back = $("#one-back"), next = $("#one-next");
    function go1(k) { k = clamp(k, 0, ayat.length); if (k === ayat.length) k = 0; at = k; ayat.forEach(function (a, j) { a.classList.toggle("on", j === k); a.setAttribute("aria-hidden", String(j !== k)); }); say(ref, "Al-Qadr 97:" + (k + 1) + ", Saheeh International"); day.style.setProperty("--open", k + 1); back.disabled = !k; say(next.firstElementChild, k === ayat.length - 1 ? "Again" : "Next"); }
    back.addEventListener("click", function () { go1(at - 1); }); next.addEventListener("click", function () { go1(at + 1); }); go1(0);
  })();

  // ---- Ramadan: thirty pieces, painted one after another once the picture is on the screen ----
  (function () {
    var el = $("#thirty"); if (!el) return; var bits = [], done = 0, next = 0;
    for (var k = 0; k < 30; k++) { var i = document.createElement("i"); i.style.backgroundPosition = k % 6 * 20 + "% " + Math.floor(k / 6) * 25 + "%"; i.style.setProperty("--ox", 20 + k * 37 % 60 + "%"); i.style.setProperty("--oy", 20 + k * 53 % 60 + "%"); el.append(i); bits.push(i); }
    hooks.push(function (t, y, rest) { if (done === 30) return; if (rest) { for (; done < 30; done++) bits[done].classList.add("done"); return; } var r = el.getBoundingClientRect(); if (t > next && r.top < H * .72 && r.bottom > 0) { bits[done++].classList.add("done"); next = t + .13; } });
  })();

  // ---- the folding phone opens once, in 1.4 seconds, when most of it is on the screen ----
  (function () {
    var el = $("#fold"); if (!el) return; var img = $("img", el), at = 0, begun = false, half = ["l", "r"].map(function (s) { var d = document.createElement("div"), c = document.createElement("div"); d.className = "half " + s; c.style.backgroundImage = "url(" + img.getAttribute("src") + ")"; d.append(c); return d; });
    var io = window.IntersectionObserver && new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); el.append(half[0], half[1]); el.classList.add("on"); } }, { rootMargin: "900px" }); if (io) io.observe(el);
    hooks.push(function (t, y, rest, dt) { if (at === 1) return; begun = begun || rest || (function (r) { return r.top + r.height * .7 < H; })(el.getBoundingClientRect()); if (!begun) return; at = rest ? 1 : Math.min(1, at + dt / 1.4); el.style.setProperty("--fold", ((1 - at * at * (3 - 2 * at)) * 68).toFixed(2) + "deg"); });
  })();

  // ---- the film plays without sound while it is on the screen; its own buttons stop it ----
  all("video[controls]").forEach(function (v) {
    var own = false, still0 = function () { v.poster = onPhone() && v.dataset.posterS || v.dataset.poster; }; if (!window.IntersectionObserver) { still0(); return; }
    var near = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { near.disconnect(); still0(); } }, { rootMargin: "500px" }); near.observe(v);
    new IntersectionObserver(function (e) { var on = e[e.length - 1].isIntersecting; if (on && !still() && !own) { var q = v.play(); if (q) q.catch(function () {}); } else if (!on) { v.pause(); } }, { threshold: .5 }).observe(v);
    v.addEventListener("pause", function () { var r = v.getBoundingClientRect(); if (r.top > -r.height / 2 && r.bottom < H + r.height / 2 && !v.ended) own = true; }); v.loop = true;
  });

  // ---- the menu: another place on the page comes like another page, or ten screens would fly past ----
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1)); if (!to || e.metaKey || e.ctrlKey || e.shiftKey || still() || !document.startViewTransition) return;
    e.preventDefault(); document.startViewTransition(function () { location.hash = a.hash; to.scrollIntoView(); });
  });

  // ---- a question, or the other reviews: the space opens and the words come into it. Closing, the words go first ----
  all("details").forEach(function (d) {
    var top = $("summary", d), open = d.open, name = d.dataset.less && top.firstElementChild, more = name && name.textContent; d.classList.toggle("shut", !open);
    top.addEventListener("click", function (e) {
      e.preventDefault(); open = !open; if (name) say(name, open ? d.dataset.less : more);
      if (still()) { d.open = open; d.classList.toggle("shut", !open); d.style.height = ""; return; }
      var from = d.getBoundingClientRect().height, to; d.open = true; d.style.height = "auto"; to = open ? d.getBoundingClientRect().height : top.offsetHeight + d.offsetHeight - d.clientHeight;
      d.style.height = from + "px"; d.offsetHeight; d.classList.toggle("shut", !open); d.style.height = to + "px"; until = performance.now() + 900; go();
    });
    d.addEventListener("transitionend", function (e) { if (e.target === d && e.propertyName === "height") { d.style.height = ""; d.open = open; } });
  });

  // ---- stop animations ----
  all(".hush").forEach(function (b) { b.addEventListener("click", function () { hush = !hush; b.setAttribute("aria-pressed", String(hush)); say(b, hush ? "Start animations" : "Stop animations"); if (hush) all("video").forEach(function (v) { v.pause(); }); measure(); }); });

  // ---- begin ----
  measure(); light = [W * .7, H * .35]; state.light = light; if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);
  // the garden comes when the words and the first picture are there
  function plant() { Garden.start(function (ok) { painted = ok; if (!ok) { root.classList.remove("gl"); return; } Garden.wake = go; all("img[data-mat]").forEach(function (i) { var m = i.dataset.matS != null && onPhone() ? i.dataset.matS : i.dataset.mat; if (m) Garden.light(i, "assets/mat/" + m + ".webp"); }); measure(); first(); }); }
  function soon() { (window.requestIdleCallback || setTimeout)(plant, { timeout: 1200 }); }
  if (document.readyState === "complete") soon(); else window.addEventListener("load", soon);
})();
