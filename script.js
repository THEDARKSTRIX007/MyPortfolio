(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover)").matches;

  // Cursor glow (desktop only, disabled for reduced motion)
  var glow = document.getElementById("cursor-glow");
  if (glow && canHover && !reduceMotion) {
    var mx = 0, my = 0, gx = 0, gy = 0;
    document.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; glow.style.opacity = 1; });
    (function loop() {
      gx += (mx - gx) * 0.1;
      gy += (my - gy) * 0.1;
      glow.style.transform = "translate(" + (gx - 200) + "px," + (gy - 200) + "px)";
      requestAnimationFrame(loop);
    })();
  } else if (glow) {
    glow.style.display = "none";
  }

  // Mobile menu
  var toggle = document.getElementById("hamburger-toggle");
  var links = document.getElementById("nav-links");
  function setMenu(open) {
    toggle.classList.toggle("is-active", open);
    links.classList.toggle("is-active", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (toggle && links) {
    toggle.addEventListener("click", function () { setMenu(!links.classList.contains("is-active")); });
    links.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  // Copy email
  var btn = document.getElementById("copy-email-btn");
  var toast = document.getElementById("toast-notification");
  var msg = document.getElementById("toast-message");
  function show(text) {
    if (!toast) return;
    msg.textContent = text;
    toast.classList.add("is-visible");
    setTimeout(function () { toast.classList.remove("is-visible"); }, 2500);
  }
  if (btn) {
    btn.addEventListener("click", function () {
      var email = btn.getAttribute("data-email");
      var done = function () { show("Email copied to clipboard"); };
      var fail = function () { show("Copy failed: " + email); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, fail);
      } else {
        try {
          var t = document.createElement("textarea");
          t.value = email; document.body.appendChild(t); t.select();
          document.execCommand("copy"); document.body.removeChild(t); done();
        } catch (e) { fail(); }
      }
    });
  }

  // =====================================================================
  // MOTION (GSAP). Everything below is optional: if GSAP is missing or the
  // user prefers reduced motion, the page is already fully visible.
  // =====================================================================
  var root = document.documentElement;

  function bailOut() { root.classList.remove("js"); }

  if (!window.gsap || !window.ScrollTrigger || !root.classList.contains("js")) { bailOut(); return; }

  gsap.registerPlugin(ScrollTrigger);
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var mm = gsap.matchMedia();

  try {
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      var isSmall = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
      initCore(isSmall);
      window.__pfMotion = true;
      return function () { bailOut(); };
    });

    mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) and (min-width: 768px)", function () {
      return initDesktop();
    });
  } catch (err) {
    if (window.console) console.error(err);
    bailOut();
    gsap.set("*", { clearProps: "all" });
  }

  window.addEventListener("load", function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); });

  // ---------------------------------------------------------------------
  function splitWords(el) {
    var label = el.textContent.replace(/\s+/g, " ").trim();
    el.setAttribute("aria-label", label);
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
            var inn = document.createElement("span"); inn.className = "w-in"; inn.textContent = part;
            w.appendChild(inn); frag.appendChild(w); words.push(inn);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    })(el);
    return words;
  }

  function typeIn(el) {
    var full = el.textContent;
    var obj = { n: 0 };
    el.classList.add("is-typing");
    gsap.set(el, { opacity: 1 });
    el.innerHTML = '<span class="tp-done"></span><span class="tp-rest">' + full + "</span>";
    var done = el.firstChild, rest = el.lastChild;
    return gsap.to(obj, {
      n: full.length, duration: Math.min(0.12 + full.length * 0.035, 0.7), ease: "none", snap: { n: 1 },
      onUpdate: function () { done.textContent = full.slice(0, obj.n); rest.textContent = full.slice(obj.n); },
      onComplete: function () { el.textContent = full; el.classList.remove("is-typing"); }
    });
  }

  function countUp(el, delay) {
    var final = el.textContent;
    var m = final.match(/^(\d+)(.*)$/);
    if (!m) return;
    var obj = { v: 0 }, target = parseInt(m[1], 10), tail = m[2];
    el.textContent = "0" + tail;
    gsap.to(obj, {
      v: target, duration: 1.4, delay: delay || 0, ease: "power2.out", snap: { v: 1 },
      onUpdate: function () { el.textContent = obj.v + tail; },
      onComplete: function () { el.textContent = final; }
    });
  }

  // ---------------------------------------------------------------------
  function initCore(small) {
    var nav = $("#navbar"), title = $(".hero-title");
    var words = splitWords(title);
    gsap.set(words, { yPercent: 118 });
    gsap.set(title, { opacity: 1 });

    var introDone = false;
    var splashEl = root.classList.contains("splash-on") ? document.getElementById("splash") : null;
    var heroStarted = !splashEl, pendingCounts = [];
    var tl = gsap.timeline({
      paused: !!splashEl,
      defaults: { ease: "power3.out" },
      onComplete: function () { introDone = true; title.classList.add("is-split-done"); gsap.set(nav, { clearProps: "transform" }); }
    });
    tl.timeScale(small ? 1.25 : 1);
    tl.fromTo(nav, { yPercent: -100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5 }, 0)
      .fromTo(".hero-kicker", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45 }, 0.1)
      .to(words, { yPercent: 0, duration: 0.6, stagger: 0.028, ease: "power4.out" }, 0.18)
      .fromTo(".hero-description", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, 0.5)
      .fromTo(".hero-actions .btn", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06 }, 0.58)
      .fromTo(".metric-card", { y: 28, scale: 0.92, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.42, stagger: 0.055, ease: "back.out(1.5)" }, 0.62);

    // Counters (final text restored exactly on completion)
    $$(".metric-value").forEach(function (el) {
      var done = false;
      ScrollTrigger.create({
        trigger: el, start: "top 94%", once: true,
        onEnter: function () {
          if (done) return; done = true;
          var run = function () { countUp(el, introDone ? 0.1 : 0.85); };
          if (heroStarted) run(); else pendingCounts.push(run);
        }
      });
    });

    // Scroll progress
    var setP = gsap.quickSetter($(".scroll-progress span"), "scaleX");
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: function (self) { setP(self.progress); } });

    // Active nav link
    var links = $$(".nav-links a[href^='#']");
    ["experience", "projects", "stack", "about", "contact"].forEach(function (id) {
      var sec = document.getElementById(id);
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec, start: "top 55%", end: "bottom 55%",
        onToggle: function (self) {
          links.forEach(function (a) {
            if (a.getAttribute("href") === "#" + id) a.classList.toggle("is-active", self.isActive);
          });
        }
      });
    });

    // Section labels + headings
    $$(".section-subtitle").forEach(function (el) {
      ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: function () { typeIn(el); } });
    });
    $$(".section-title").forEach(function (el) {
      gsap.fromTo(el, { y: 38, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true }
      });
    });

    // Experience: timeline line (scrubbed), dots, card + bullets
    var list = $(".exp-list");
    if (list) {
      gsap.to(".exp-line span", {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: list, start: "top 65%", end: "bottom 65%", scrub: 0.4 }
      });
      $$(".exp-card", list).forEach(function (card) {
        ScrollTrigger.create({ trigger: card, start: "top 65%", toggleClass: { targets: card, className: "dot-on" } });
        var t = gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger: card, start: "top 85%", once: true } });
        t.fromTo(card, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 })
         .fromTo($$(".achievement-list li", card), { x: -18, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.1 }, 0.25)
         .fromTo($$(".tag", card), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.04 }, 0.5);
      });
    }

    // Projects + stack cards: batched stagger
    ["project-card", "stack-card"].forEach(function (cls) {
      ScrollTrigger.batch("." + cls, {
        start: "top 90%", once: true, interval: 0.1,
        onEnter: function (batch) {
          gsap.fromTo(batch, { y: 50, opacity: 0, scale: 0.97 },
            { y: 0, scale: 1, opacity: 1, duration: 0.7, stagger: 0.12, ease: "power3.out", overwrite: "auto" });
        }
      });
    });

    // Other plain reveals (education, contact)
    $$(".reveal").forEach(function (el) {
      if (el.matches(".exp-list .exp-card, .project-card, .stack-card")) return;
      gsap.fromTo(el, { y: 40, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true }
      });
    });

    // About photo: clip wipe + float
    var frame = $(".about-img-frame"), img = $(".about-img"), holder = $(".about-image-container");
    if (frame) {
      var wipe = gsap.timeline({ scrollTrigger: { trigger: frame, start: "top 85%", once: true } });
      wipe.fromTo(frame, { clipPath: "inset(0% 100% 0% 0% round 20px)" },
        { clipPath: "inset(0% 0% 0% 0% round 20px)", duration: 1.1, ease: "power4.inOut",
          onStart: function () { frame.classList.remove("is-in"); },
          onComplete: function () { frame.classList.add("is-in"); gsap.set(frame, { clearProps: "clipPath" }); } })
        .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: "power3.out" }, 0);
      if (!small) {
        var floatT = gsap.to(holder, { y: -9, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true });
        ScrollTrigger.create({ trigger: holder, start: "top bottom", end: "bottom top", onToggle: function (s) { floatT.paused(!s.isActive); } });
      }
    }

    // Stack icon bounce
    $$(".stack-card").forEach(function (card) {
      var icon = $(".stack-icon", card);
      card.addEventListener("mouseenter", function () {
        gsap.fromTo(icon, { y: 0 }, { keyframes: [
          { y: -10, rotation: -8, duration: 0.18, ease: "power2.out" },
          { y: 0, rotation: 0, duration: 0.55, ease: "bounce.out" }], overwrite: true });
      });
    });

    // Marquee
    var track = $(".marquee-track");
    if (track) {
      var group = $(".marquee-group", track);
      for (var i = 0; i < 3; i++) { var c = group.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); }
      var loop = gsap.to(track, { xPercent: -50, ease: "none", duration: small ? 24 : 38, repeat: -1 });
      var proxy = { v: 1 };
      var apply = function () { loop.timeScale(proxy.v); };
      var marq = $(".marquee");
      ScrollTrigger.create({
        trigger: marq, start: "top bottom", end: "bottom top",
        onToggle: function (s) { loop.paused(!s.isActive); },
        onUpdate: function (self) {
          var boost = 1 + Math.min(Math.abs(self.getVelocity()) / 350, 2.5);
          if (boost > proxy.v) {
            gsap.to(proxy, { v: boost, duration: 0.2, overwrite: true, onUpdate: apply,
              onComplete: function () { gsap.to(proxy, { v: 1, duration: 1.2, ease: "power2.out", onUpdate: apply }); } });
          }
        }
      });
    }

    // Ambient: starfield + drifting orbs (paused when off-screen or tab hidden)
    initAmbient(small);

    // Splash intro (first visit per session): hero timeline is held until the reveal.
    function startHero(fast) {
      if (heroStarted) return;
      heroStarted = true;
      if (fast) tl.timeScale(1.6);
      tl.play(0);
      pendingCounts.splice(0).forEach(function (f) { f(); });
    }
    if (splashEl) runSplash(splashEl, startHero, small);
  }

  function runSplash(splash, startHero, small) {
    var name = $(".splash-name", splash), sub = $(".splash-sub", splash);
    var count = $(".splash-count", splash), bar = $(".splash-bar i", splash);
    var top = $(".splash-panel--top", splash), bottom = $(".splash-panel--bottom", splash);
    var subText = sub.textContent, finished = false, cnt = { v: 0 };

    // Split name into masked letters
    $$(".splash-line", name).forEach(function (line) {
      var txt = line.textContent; line.textContent = "";
      txt.split("").forEach(function (ch) {
        var m = document.createElement("span"); m.className = "splash-char";
        var i = document.createElement("i"); i.textContent = ch; m.appendChild(i); line.appendChild(m);
      });
    });
    var chars = $$(".splash-char i", name);
    var typed = { n: 0 };
    sub.textContent = "";
    gsap.set(chars, { yPercent: 115 });

    function finish() {
      if (finished) return; finished = true;
      clearTimeout(safety);
      ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (ev) { window.removeEventListener(ev, skip, true); });
      root.classList.remove("splash-on");
      if (splash.parentNode) splash.parentNode.removeChild(splash);
      ScrollTrigger.refresh();
    }
    var master = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: finish
    });
    master
      .to(chars, { yPercent: 0, duration: 0.7, stagger: 0.035, ease: "power4.out" }, 0.05)
      .to(cnt, { v: 100, duration: 1.2, ease: "power2.inOut", snap: { v: 1 },
        onUpdate: function () { count.textContent = ("00" + cnt.v).slice(-3); } }, 0)
      .to(bar, { scaleX: 1, duration: 1.2, ease: "power2.inOut" }, 0)
      .to(typed, { n: subText.length, duration: 0.55, ease: "none", snap: { n: 1 },
        onUpdate: function () { sub.textContent = subText.slice(0, typed.n); } }, 0.4)
      .addLabel("out", 1.2)
      // name punches through the camera
      .to(name, { scale: small ? 9 : 7, opacity: 0, duration: 0.65, ease: "power4.in", transformOrigin: "50% 50%" }, "out")
      .to([sub, ".splash-loader"], { opacity: 0, duration: 0.25, ease: "power1.in" }, "out")
      // orange panels split apart
      .to(top, { yPercent: -101, duration: 0.7, ease: "power4.inOut" }, "out+=0.2")
      .to(bottom, { yPercent: 101, duration: 0.7, ease: "power4.inOut" }, "out+=0.2")
      .add(function () { startHero(false); }, "out+=0.3");

    function skip() {
      if (finished) return;
      startHero(true);
      master.progress(1);
      finish();
    }
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (ev) {
      window.addEventListener(ev, skip, { capture: true, passive: true });
    });
    var safety = setTimeout(function () { startHero(true); finish(); }, 4000);
  }

  // ---------------------------------------------------------------------
  function initAmbient(small) {
    var hero = $("#hero"), canvas = $("#starfield");
    if (!hero || !canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var w = 0, h = 0, dpr = 1, stars = [], running = false, inView = true, raf = 0, last = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(w * h / (small ? 14000 : 9000), small ? 45 : 110));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w, y: Math.random() * h, r: 0.4 + Math.random() * 1.3,
          vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 6,
          a: 0.25 + Math.random() * 0.6, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 1.2,
          orange: Math.random() < 0.55
        });
      }
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min((t - last) / 1000, 0.05); last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y < -4) { s.y = h + 4; s.x = Math.random() * w; }
        if (s.x < -4) s.x = w + 4; else if (s.x > w + 4) s.x = -4;
        ctx.globalAlpha = s.a * (0.55 + 0.45 * Math.sin(t / 1000 * s.sp + s.ph));
        ctx.fillStyle = s.orange ? "#ff8a63" : "#ffffff";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      var should = inView && !document.hidden;
      if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
      orbTweens.forEach(function (t) { t.paused(!should); });
    }

    var orbTweens = [
      gsap.to(".orb-1", { x: 70, y: 40, duration: 9, ease: "sine.inOut", yoyo: true, repeat: -1 }),
      gsap.to(".orb-2", { x: -60, y: -50, duration: 11, ease: "sine.inOut", yoyo: true, repeat: -1 })
    ];

    resize();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 200); });
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; sync(); }).observe(hero);
    document.addEventListener("visibilitychange", sync);
    sync();
    return function () { running = false; cancelAnimationFrame(raf); };
  }

  // ---------------------------------------------------------------------
  // Desktop-only: cursor, magnetic buttons, tilt, spotlight, parallax
  // ---------------------------------------------------------------------
  function initDesktop() {
    var cleanups = [];
    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleanups.push(function () { t.removeEventListener(ev, fn, o); }); }

    // Cursor
    var dot = $(".cursor-dot"), ring = $(".cursor-ring");
    root.classList.add("has-cursor");
    gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
    var dx = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3" }), dy = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3" });
    var rx = gsap.quickTo(ring, "x", { duration: 0.4, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.4, ease: "power3" });
    var shown = false;
    on(window, "mousemove", function (e) {
      if (!shown) { shown = true; gsap.set([dot, ring], { x: e.clientX, y: e.clientY }); gsap.to([dot, ring], { opacity: 1, duration: 0.3 }); }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    });
    on(document.documentElement, "mouseleave", function () { gsap.to([dot, ring], { opacity: 0, duration: 0.2 }); shown = false; });
    on(document, "mouseover", function (e) {
      var link = e.target.closest && e.target.closest("a, button, .btn");
      ring.classList.toggle("is-link", !!link);
      gsap.to(ring, { scale: link ? 1.7 : 1, duration: 0.35, ease: "power3.out", overwrite: "auto" });
      gsap.to(dot, { scale: link ? 0.5 : 1, duration: 0.25, overwrite: "auto" });
    });

    // Magnetic buttons
    $$(".hero-actions .btn, .nav-cta .btn, .contact-cards-grid .btn").forEach(function (b) {
      var bx = gsap.quickTo(b, "x", { duration: 0.5, ease: "elastic.out(1, 0.45)" });
      var by = gsap.quickTo(b, "y", { duration: 0.5, ease: "elastic.out(1, 0.45)" });
      on(b, "mousemove", function (e) {
        var r = b.getBoundingClientRect();
        bx((e.clientX - (r.left + r.width / 2)) * 0.32);
        by((e.clientY - (r.top + r.height / 2)) * 0.4);
      });
      on(b, "mouseleave", function () { bx(0); by(0); });
    });

    // Spotlight glow + lift on every card; tilt on project cards
    $$(".spotlight-card").forEach(function (card) {
      var tilt = card.classList.contains("project-card");
      var rX, rY;
      if (tilt) {
        gsap.set(card, { transformPerspective: 900 });
        rX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3" });
        rY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });
      }
      on(card, "mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var px = e.clientX - r.left, py = e.clientY - r.top;
        card.style.setProperty("--mx", px + "px");
        card.style.setProperty("--my", py + "px");
        if (tilt) { rY((px / r.width - 0.5) * 9); rX((0.5 - py / r.height) * 7); }
      });
      on(card, "mouseenter", function () { gsap.to(card, { y: -5, duration: 0.35, ease: "power3.out", overwrite: "auto" }); });
      on(card, "mouseleave", function () {
        card.style.removeProperty("--mx"); card.style.removeProperty("--my");
        gsap.to(card, { y: 0, duration: 0.5, ease: "power3.out", overwrite: "auto" });
        if (tilt) { rX(0); rY(0); }
      });
    });

    // Background parallax
    var layers = [[$(".ambient-orbs"), 34], [$(".ambient-stars"), 14]].filter(function (l) { return l[0]; }).map(function (l) {
      return { qx: gsap.quickTo(l[0], "x", { duration: 1.2, ease: "power3" }), qy: gsap.quickTo(l[0], "y", { duration: 1.2, ease: "power3" }), k: l[1] };
    });
    on(window, "mousemove", function (e) {
      var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      layers.forEach(function (l) { l.qx(-nx * l.k); l.qy(-ny * l.k); });
    });

    return function () {
      root.classList.remove("has-cursor");
      cleanups.forEach(function (f) { f(); });
    };
  }
})();
