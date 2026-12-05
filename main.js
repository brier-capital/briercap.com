(function () {
  "use strict";
  var d = document, h = d.documentElement;
  if (!h.classList.contains("motion")) return;

  // Scroll reveal: sections rise in once as they enter the viewport.
  if ("IntersectionObserver" in window) {
    h.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    d.querySelectorAll(".row").forEach(function (el) { io.observe(el); });
  }

  if (!h.classList.contains("intro")) return;

  var curtain = d.querySelector(".curtain");
  var mono = d.querySelector(".hero .emblem");
  var pieces = [].slice.call(mono.querySelectorAll("path"));
  var copy = [].slice.call(d.querySelectorAll(".masthead .brand, .nav, .hero .copy"));
  var anims = [], timers = [], done = false;

  function end() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    h.classList.remove("intro", "intro-ink");
    anims.forEach(function (a) { a.cancel(); });
    if (curtain) curtain.remove();
    ["click", "keydown", "wheel", "touchstart"].forEach(function (t) {
      window.removeEventListener(t, end, true);
    });
  }

  function play(el, frames, opts) {
    if (!opts.fill) opts.fill = "both";
    var a = el.animate(frames, opts);
    anims.push(a);
    return a;
  }

  // Box that places `el` at (x, y) with width w, as a transform from where it sits in the page.
  function placed(r, x, y, w) {
    var s = w / r.width;
    return "translate(" + (x - r.left) + "px," + (y - r.top) + "px) scale(" + s + ")";
  }

  function run() {
    if (done) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    var mr = mono.getBoundingClientRect();

    // One entry per emblem path: bar, bar, chevron. Offsets are in the emblem's viewBox units.
    var from = [[-70, 36], [-70, 36], [70, -36]];
    if (pieces.length !== from.length) {
      console.error("intro: expected " + from.length + " emblem paths, found " + pieces.length);
      return end();
    }

    // On narrow screens the hero has no emblem: land on the header lockup's mark, matching its height,
    // and hand over to the lockup with a crossfade.
    var narrow = matchMedia("(max-width: 800px)").matches;
    var brand = d.querySelector(".masthead .brand");
    var mTo = "none";
    if (narrow) {
      var mark = d.querySelector(".masthead .l-mark");
      if (!mark || !brand) {
        console.error("intro: header lockup mark not found");
        return end();
      }
      var kr = mark.getBoundingClientRect(), s = kr.height / mr.height;
      var x = kr.left + (kr.width - mr.width * s) / 2;
      mTo = "translate(" + (x - mr.left) + "px," + (kr.top - mr.top) + "px) scale(" + s + ")";
    }
    var rise = narrow ? copy.filter(function (el) { return el !== brand; }) : copy;

    // Centered emblem, white on the navy curtain: the brand artwork itself.
    var mw = Math.min(vw * 0.42, vh * 0.34, 260), mh = mr.height * (mw / mr.width);
    var mFrom = placed(mr, (vw - mw) / 2, (vh - mh) / 2 - vh * 0.02, mw);

    var ease = "cubic-bezier(0.2, 0.7, 0.2, 1)";
    var fly = "cubic-bezier(0.75, 0, 0.2, 1)";
    var HOLD = 1300, FLY = 850, FADE = 300;

    // 1. Assemble: the two bars slide in along their slope from the lower left, the chevron from the
    // upper right, and they lock together.
    play(mono, [{ opacity: 1, transform: mFrom }, { opacity: 1, transform: mFrom }], { duration: HOLD });
    pieces.forEach(function (p, i) {
      var t = "translate(" + from[i][0] + "px," + from[i][1] + "px)";
      play(p, [{ opacity: 0, transform: t }, { opacity: 1, transform: "none" }],
        { duration: 750, delay: 100 + i * 110, easing: ease });
    });

    // 2. Fly: the emblem travels to its place, then the curtain and the ink swap quickly together as it
    // lands. A slow crossfade passes through a point where emblem and ground match.
    var SWAP = FLY * 0.7;
    timers.push(setTimeout(function () {
      if (done) return;
      play(mono, [{ opacity: 1, transform: mFrom }, { opacity: 1, transform: mTo }],
        { duration: FLY, easing: fly });
      play(curtain, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: SWAP, easing: "ease-out" });
      timers.push(setTimeout(function () { h.classList.remove("intro-ink"); }, SWAP));
      if (narrow) {
        // In place over the lockup's mark: fade the emblem out as the lockup fades in, without moving it.
        play(mono, [{ opacity: 1, transform: mTo }, { opacity: 0, transform: mTo }],
          { duration: FADE, delay: FLY, easing: "ease-out", fill: "forwards" });
        play(brand, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE, delay: FLY, easing: "ease-out" });
      }
      rise.forEach(function (el, i) {
        play(el, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
          { duration: 700, delay: SWAP + 150 + i * 110, easing: ease });
      });
      timers.push(setTimeout(end, Math.max(SWAP + 150 + rise.length * 110 + 750, FLY + FADE)));
    }, HOLD));
  }

  // Any interaction skips straight to the page.
  ["click", "keydown", "wheel", "touchstart"].forEach(function (t) {
    window.addEventListener(t, end, true);
  });

  // Wait briefly for the web font so the hero has its final layout before measuring.
  var fonts = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
  Promise.race([fonts, new Promise(function (r) { setTimeout(r, 500); })]).then(function () {
    requestAnimationFrame(run);
  });
})();
