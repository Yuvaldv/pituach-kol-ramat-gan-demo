/* Tal Sar Voice · interactions (Motion + Lenis, vanilla). Visual only, no audio. */
(() => {
  const M = window.Motion;
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const ease = [0.22, 1, 0.36, 1];
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const NOTES = ["--n1", "--n2", "--n3", "--n4", "--n5", "--n6", "--n7"].map((v) => getComputedStyle(root).getPropertyValue(v).trim());
  window.__siteReady = true;

  const ready = () => { root.classList.add("is-ready"); const l = $(".loader"); l && l.remove(); };
  if (!M || reduced) ready();

  /* ---------- Lenis ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const scrollToEl = (el, offset = 0) => (lenis ? lenis.scrollTo(el, { offset, duration: 1.4 }) : el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }));
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const el = id.length > 1 ? $(id) : document.body;
    if (!el) return;
    e.preventDefault(); closeMenu(); scrollToEl(el);
  }));

  /* ---------- nav ---------- */
  const nav = $("[data-nav]");
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle("is-scrolled", y > 20);
    if (y > innerHeight * 0.8 && y > lastY + 4 && !document.body.classList.contains("menu-open")) nav.classList.add("is-hidden");
    else if (y < lastY - 4 || y <= innerHeight * 0.8) nav.classList.remove("is-hidden");
    lastY = y;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- menu ---------- */
  const toggle = $("[data-menu-toggle]"), menu = $("[data-menu]");
  function openMenu() {
    menu.hidden = false; requestAnimationFrame(() => menu.classList.add("is-open"));
    toggle.setAttribute("aria-expanded", "true"); document.body.classList.add("menu-open"); lenis && lenis.stop();
    if (M && !reduced) M.animate($$("nav a", menu), { opacity: [0, 1], transform: ["translateY(40px)", "translateY(0px)"] }, { delay: M.stagger(0.07, { startDelay: 0.25 }), duration: 0.7, ease });
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); document.body.classList.remove("menu-open"); lenis && lenis.start();
    setTimeout(() => { if (!menu.classList.contains("is-open")) menu.hidden = true; }, 800);
  }
  toggle.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { closeMenu(); toggle.focus(); } });

  /* ---------- scale: active note drives colour + piano ---------- */
  (() => {
    const sec = $("[data-scale]"), panels = $$(".notep", sec), keys = $$(".key", sec);
    let active = -1;
    function setActive(i) {
      if (i === active) return; active = i;
      const p = panels[i];
      sec.style.setProperty("--bg", getComputedStyle(p).getPropertyValue("--c"));
      sec.style.setProperty("--fg", getComputedStyle(p).getPropertyValue("--fg"));
      keys.forEach((k, n) => k.classList.toggle("is-active", n === i));
      if (M && !reduced) M.animate($(".notep__syl", p), { transform: ["scale(.85)", "scale(1)"] }, { type: "spring", stiffness: 260, damping: 14 });
    }
    function update() {
      const mid = innerHeight * 0.55;
      let best = 0, bd = Infinity;
      panels.forEach((p, n) => { const r = p.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = n; } });
      setActive(best);
    }
    addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    addEventListener("resize", update); update();
    keys.forEach((k, n) => k.addEventListener("click", () => scrollToEl(panels[n], -innerHeight * 0.2)));
  })();

  /* ---------- custom cursor ---------- */
  if (fine && !reduced) {
    const cur = $(".cursor");
    root.classList.add("has-cursor");
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, ci = 0;
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(loop); };
    loop();
    setInterval(() => { ci = (ci + 1) % 7; cur.style.backgroundColor = NOTES[ci]; }, 900);
    document.addEventListener("pointerover", (e) => {
      cur.classList.toggle("is-big", !!e.target.closest("a, button, .key"));
      cur.classList.toggle("on-dark", !!e.target.closest(".hero, .moments, .contact, .footer, .menu, .nav, .piano"));
    });
  }

  /* ---------- magnetic ---------- */
  if (fine && !reduced && M) {
    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); M.animate(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4 }, { duration: 0.4, ease }); });
      el.addEventListener("pointerleave", () => M.animate(el, { x: 0, y: 0 }, { type: "spring", stiffness: 300, damping: 15 }));
    });
  }

  /* ---------- equalizer (contact) ---------- */
  (() => {
    const eq = $("[data-eq]");
    if (!eq) return;
    const n = innerWidth < 720 ? 28 : 56;
    eq.innerHTML = Array.from({ length: n }, (_, i) => `<i style="background:${NOTES[Math.min(6, Math.floor((i / n) * 7))]}"></i>`).join("");
    const bars = $$("i", eq);
    if (reduced) { bars.forEach((b, i) => (b.style.transform = `scaleY(${0.3 + 0.6 * Math.abs(Math.sin(i * 0.4))})`)); return; }
    let on = false, px = -1;
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(tick); }).observe(eq);
    eq.parentElement.addEventListener("pointermove", (e) => { const r = eq.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; });
    eq.parentElement.addEventListener("pointerleave", () => (px = -1));
    const ph = bars.map(() => Math.random() * 6), fr = bars.map(() => 1.5 + Math.random() * 2.5);
    function tick(t) {
      if (!on) return;
      const s = t / 1000;
      bars.forEach((b, i) => {
        const pos = i / (bars.length - 1);
        const env = 0.55 + 0.45 * Math.sin(pos * Math.PI);
        const boost = px >= 0 ? Math.max(0, 1 - Math.abs(pos - px) * 6) * 0.5 : 0;
        const v = Math.min(1, 0.12 + env * (0.35 + 0.5 * Math.abs(Math.sin(s * fr[i] + ph[i]))) * 0.85 + boost);
        b.style.transform = `scaleY(${v})`;
      });
      requestAnimationFrame(tick);
    }
  })();

  if (!M || reduced) return;
  /* ================= Motion-only below ================= */

  const rise = (els, delay = 0, stagger = 0.1) => M.animate(els, { transform: ["translateY(105%)", "translateY(0%)"] }, { duration: 1.1, ease, delay: M.stagger(stagger, { startDelay: delay }) });

  /* ---------- HERO: stage lights up on the singer, camera glare drifts with scroll ---------- */
  const stage = $("[data-stage]");
  const img = $("[data-stage-img]");
  const flare = $("[data-flare]", stage);
  const FOCUS = { x: 0.505, y: 0.56 }; // singer position within the photo
  const S = { fo: 0, sweep: 1, lum: 0.1, zoom: 1.2, sr: 0, wash: 0 };
  let pointer = { x: 0, y: 0 }, heroOn = true, scrollP = 0;
  const L = { x: 96, y: 8 }; // smoothed light-source position (0-100 of the frame)

  function measure() {
    const W = stage.clientWidth, H = stage.clientHeight;
    const iw = img.naturalWidth || 2200, ih = img.naturalHeight || 1469;
    const sc = Math.max(W / iw, H / ih);
    const fx = (W - iw * sc) / 2 + FOCUS.x * iw * sc;
    const fy = (H - ih * sc) / 2 + FOCUS.y * ih * sc;
    stage.style.setProperty("--fx", (fx / W) * 100 + "%");
    stage.style.setProperty("--fy", (fy / H) * 100 + "%");
  }
  measure();
  img.complete ? measure() : img.addEventListener("load", measure);
  addEventListener("resize", measure);
  if (fine) $("[data-hero]").addEventListener("pointermove", (e) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; });
  new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; if (heroOn) requestAnimationFrame(render); }).observe(stage);

  function render(t) {
    if (!heroOn) return;
    const s = t / 1000;
    // scroll drives the source across the lens: top-right → down-left, ghosts swing through the centre
    const q = Math.min(1, scrollP * 1.5);
    const e = q * q * (3 - 2 * q);
    const tx = 78 - e * 62 + Math.sin(s * 0.23) * 3.5 + pointer.x * 10 + S.sweep * 30;
    const ty = 17 + e * 30 + Math.sin(s * 0.31 + 1) * 2.5 + pointer.y * 6 - S.sweep * 14;
    L.x += (tx - L.x) * 0.08; L.y += (ty - L.y) * 0.08;
    const near = Math.max(0, 1 - Math.hypot(L.x - 50, (L.y - 50) * 1.2) / 55); // brighter when looking into the light
    const flicker = 0.94 + 0.06 * Math.sin(s * 6.1) * Math.sin(s * 2.7);
    flare.style.setProperty("--lx", L.x.toFixed(2));
    flare.style.setProperty("--ly", L.y.toFixed(2));
    flare.style.setProperty("--fo", (S.fo * flicker * (0.85 + near * 0.3)).toFixed(3));
    flare.style.setProperty("--gi", (0.55 + near * 0.6).toFixed(3));
    img.style.setProperty("--lum", S.lum.toFixed(3));
    img.style.setProperty("--zoom", S.zoom.toFixed(4));
    img.style.translate = `${(-pointer.x * 14).toFixed(1)}px ${(-pointer.y * 10).toFixed(1)}px`;
    stage.style.setProperty("--sr", S.sr.toFixed(2) + "%");
    $(".hero__wash", stage).style.setProperty("--wash", S.wash.toFixed(3));
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
  const tween = (key, to, opts) => M.animate(S[key], to, { ...opts, onUpdate: (v) => (S[key] = v) });

  /* ---------- preloader → stage lights ---------- */
  const loader = $(".loader");
  setTimeout(async () => {
    await M.animate(loader, { opacity: [1, 0] }, { duration: 0.6, ease });
    loader.remove();
    // 1. the glare blooms in and slides into frame
    tween("fo", 1, { duration: 1.6, ease });
    tween("sweep", 0, { duration: 2.6, ease: [0.16, 1, 0.3, 1] });
    // 2. focus: spotlight opens on the singer, stage brightens
    tween("sr", 70, { duration: 2.4, delay: 1.0, ease: [0.65, 0, 0.35, 1] });
    tween("lum", 0.92, { duration: 2.6, delay: 1.0, ease });
    tween("zoom", 1, { duration: 3.2, delay: 0.6, ease });
    tween("wash", 0.28, { duration: 2, delay: 1.8, ease });
    // 3. headline
    rise($$(".hero__title .line > span"), 1.6, 0.14);
    M.animate($$("[data-hero-in]"), { opacity: [0, 1], transform: ["translateY(20px)", "translateY(0px)"] }, { duration: 1, ease, delay: M.stagger(0.12, { startDelay: 2.0 }) });
  }, 1100);

  // scroll: glare sweeps across the lens, stage dims and drifts as you leave the hero
  M.scroll((p) => { scrollP = p; stage.style.opacity = 1 - p * 0.6; stage.style.transform = `translateY(${p * 18}%)`; }, { target: $("[data-hero]"), offset: ["start start", "end start"] });

  /* ---------- reveals ---------- */
  $$("[data-reveal]").forEach((el) => {
    el.style.opacity = 0; el.style.transform = "translateY(30px)";
    M.inView(el, () => { M.animate(el, { opacity: 1, transform: "translateY(0px)" }, { duration: 1, ease }); }, { amount: 0.3 });
  });
  $$("[data-reveal-img]").forEach((el) => {
    el.style.clipPath = "inset(100% 0 0 0 round 24px)";
    M.inView(el.parentElement, () => { M.animate(el, { clipPath: "inset(0% 0 0 0 round 24px)" }, { duration: 1.4, ease: [0.76, 0, 0.24, 1] }); }, { amount: 0.2 });
  });
  $$("[data-parallax]").forEach((im) => {
    const v = +im.dataset.parallax;
    M.scroll(M.animate(im, { transform: [`translateY(${-v}%)`, `translateY(${v}%)`] }, { ease: "linear" }), { target: im.parentElement, offset: ["start end", "end start"] });
  });
  $$(".scale__head > *, .reviews__head > *, .ccol, .contact__map, .contact .btn").forEach((el, i) => {
    el.style.opacity = 0; el.style.transform = "translateY(30px)";
    M.inView(el, () => { M.animate(el, { opacity: 1, transform: "translateY(0px)" }, { duration: 1, ease, delay: (i % 4) * 0.08 }); }, { amount: 0.2 });
  });
  $$(".notep").forEach((p) => {
    const t = $$("h3, p", p);
    t.forEach((el) => { el.style.opacity = 0; el.style.transform = "translateY(24px)"; });
    M.inView(p, () => { M.animate(t, { opacity: 1, transform: "translateY(0px)" }, { duration: 0.9, ease, delay: M.stagger(0.1) }); }, { amount: 0.4 });
  });
  M.inView(".contact__title", (el) => { rise($$(".line > span", el), 0, 0.12); }, { amount: 0.4 });

  /* ---------- moments strip moves with scroll ---------- */
  (() => {
    const track = $("[data-moments]");
    let dist = 0;
    const m = () => (dist = Math.max(0, track.scrollWidth - innerWidth));
    m(); addEventListener("resize", m);
    M.scroll((p) => (track.style.transform = `translateX(${(p * dist).toFixed(1)}px)`), { target: track.parentElement, offset: ["start end", "end start"] });
  })();
})();
