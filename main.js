/* Kaveri's portfolio: guide character + scroll animations (GSAP + ScrollTrigger + Lenis) */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const guide = $("#guide");
  const turn = $("#turn");          // wrapper used for the spin-in and bow
  const kavi = $("#kavi");          // the cut-out picture
  const bubblePos = $("#bubblePos");
  const bubble = $("#bubble");
  const bubbleText = $("#bubbleText");
  const pointerPath = $("#pointerPath");
  const RATIO = 929 / 214;          // height / width of the cut-out

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const target = $(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(target, { offset: -10 }) : target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    })
  );

  /* ---------------- geometry ---------------- */
  const isMobile = () => window.innerWidth <= 820;
  const cssNum = (name, d) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || d;
  const gw = () => cssNum("--guide-w", 84);
  const contentW = () => Math.min(cssNum("--content", 820), window.innerWidth - 40);

  function place(state) {
    const vw = window.innerWidth, vh = window.innerHeight, w = gw(), h = w * RATIO;
    if (state === "hero") {
      if (isMobile()) {
        const s = Math.min(1.6, (vh * 0.27) / h);
        return { x: vw / 2 - (w * s) / 2, y: 100, s };
      }
      const s = Math.min(1.9, (vh * 0.68) / h);
      return { x: Math.min(vw * 0.74 - (w * s) / 2, vw - w * s - 40), y: vh / 2 - (h * s) / 2 + 40, s };
    }
    if (state === "center") {
      const s = Math.min(1.45, (vh * 0.5) / h);
      return { x: vw / 2 - (w * s) / 2, y: Math.max(70, vh * 0.38 - (h * s) / 2), s };
    }
    const lx = isMobile() ? 6 : Math.max(10, (vw - contentW()) / 2 - w - 40);
    const y = vh - h - (isMobile() ? 10 : 24);
    return state === "left" ? { x: lx, y, s: 1 } : { x: vw - lx - w, y, s: 1 };
  }

  /* ---------------- character life ---------------- */
  gsap.set(kavi, { transformOrigin: "50% 100%" });
  gsap.set(turn, { transformOrigin: "50% 100%", transformPerspective: 600 });
  let state = "hero";
  let busy = false; // a scripted sequence (intro, jump, ending) is running
  if (!reduce) gsap.to(kavi, { scaleY: 1.012, duration: 1.8, yoyo: true, repeat: -1, ease: "sine.inOut" }); // breathing

  // a little bounce while she "talks"
  function talk(seconds) {
    if (reduce || busy) return;
    gsap.fromTo(turn, { y: 0 }, { y: -3, duration: 0.14, yoyo: true, repeat: Math.max(1, Math.round(seconds * 3)) * 2 - 1, ease: "sine.inOut", overwrite: "auto" });
  }

  /* ---------------- speech bubble ---------------- */
  let hideCall = null;
  function say(text, { hold = 4, big = false } = {}) {
    if (hideCall) hideCall.kill();
    bubble.classList.toggle("big", big);
    bubbleText.textContent = text;
    positionBubble();
    gsap.fromTo(bubble, { opacity: 0, scale: 0.6, y: 8 }, { opacity: 1, scale: 1, y: 0, duration: reduce ? 0 : 0.35, ease: "back.out(2)", overwrite: true });
    talk(Math.min(1.6, 0.4 + text.length / 80));
    if (hold !== Infinity) hideCall = gsap.delayedCall(hold, hideBubble);
  }
  function hideBubble() {
    gsap.to(bubble, { opacity: 0, scale: 0.8, duration: 0.25, ease: "power2.in", overwrite: true });
  }
  function positionBubble() {
    const r = kavi.getBoundingClientRect();
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight, vw = window.innerWidth;
    let x, cls;
    if (state === "hero" || state === "center") { x = r.left + r.width / 2 - bw / 2; cls = "tail-mid"; }
    else if (state === "right") { x = r.left + r.width * 0.5 - bw + 28; cls = "tail-right"; }
    else { x = r.left + r.width * 0.5 - 28; cls = "tail-left"; }
    x = Math.max(8, Math.min(vw - bw - 8, x));
    const y = Math.max(8, r.top - bh - 12);
    bubblePos.className = "bubble-pos " + cls;
    gsap.set(bubblePos, { x, y });
  }
  gsap.ticker.add(() => { if (+gsap.getProperty(bubble, "opacity") > 0) positionBubble(); });

  /* ---------------- moves a still picture can make ---------------- */
  // friendly sway from side to side (stands in for a wave)
  function sway(times = 2) {
    return gsap.timeline()
      .to(turn, { rotation: -5, duration: 0.22, ease: "sine.out" })
      .to(turn, { rotation: 5, duration: 0.36, ease: "sine.inOut", yoyo: true, repeat: times * 2 - 1 })
      .to(turn, { rotation: 0, duration: 0.3, ease: "back.out(2)" });
  }
  // little hop of joy
  function hop() {
    return gsap.timeline()
      .to(kavi, { scaleY: 0.93, duration: 0.1, ease: "power2.in" })
      .to(turn, { y: -26, duration: 0.22, ease: "power2.out" })
      .to(kavi, { scaleY: 1.03, duration: 0.18 }, "<")
      .to(turn, { y: 0, duration: 0.22, ease: "power2.in" })
      .to(kavi, { scaleY: 0.95, duration: 0.08 })
      .to(kavi, { scaleY: 1, duration: 0.35, ease: "elastic.out(1, .4)" });
  }
  // bow: lean forward towards the visitor
  function bow() {
    return gsap.timeline()
      .to(turn, { rotationX: 24, y: 6, duration: 0.55, ease: "power2.inOut" })
      .to({}, { duration: 0.6 })
      .to(turn, { rotationX: 0, y: 0, duration: 0.55, ease: "power2.inOut" });
  }

  /* ---------------- moving between spots ---------------- */
  let moveTl = null;
  function goTo(next, { instant = false } = {}) {
    const from = state;
    state = next;
    guide.className = "guide dock-" + next;
    const p = place(next);
    if (moveTl) moveTl.kill();
    if (next !== "hero") stopIntro();
    clearPoint(true);
    if (instant || reduce) {
      gsap.set(guide, { x: p.x, y: p.y, scale: p.s });
      return gsap.timeline();
    }
    const cx = +gsap.getProperty(guide, "x"), cy = +gsap.getProperty(guide, "y");
    const peak = Math.min(cy, p.y) - (from === "hero" ? 160 : 110);
    const dist = Math.hypot(p.x - cx, p.y - cy);
    const air = gsap.utils.clamp(0.55, 0.95, dist / 900);
    busy = true;
    moveTl = gsap.timeline({ onComplete: () => { busy = false; }, onInterrupt: () => { busy = false; } })
      .to(kavi, { scaleY: 0.88, duration: 0.12, ease: "power2.in" })
      .addLabel("up")
      .to(kavi, { scaleY: 1.05, duration: 0.15, ease: "power2.out" }, "up")
      .to(guide, { x: p.x, duration: air, ease: "power1.inOut" }, "up")
      .to(guide, { scale: p.s, duration: air, ease: "power1.inOut" }, "up")
      .to(guide, { y: peak, duration: air / 2, ease: "power2.out" }, "up")
      .to(guide, { y: p.y, duration: air / 2, ease: "power2.in" }, `up+=${air / 2}`)
      .to(turn, { rotation: p.x > cx ? 10 : -10, duration: air / 2, ease: "sine.inOut", yoyo: true, repeat: 1 }, "up")
      .to(kavi, { scaleY: 0.9, duration: 0.1, ease: "power2.out" })
      .to(kavi, { scaleY: 1, duration: 0.45, ease: "elastic.out(1, .45)" });
    return moveTl;
  }

  /* ---------------- pointing at things on hover ---------------- */
  // A still picture can't lift an arm, so she leans towards the item
  // and a glowing arrow draws from her to it.
  let pointed = null;
  let drawn = false;
  function pathTo(el) {
    const r = kavi.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    const tx = t.left + t.width / 2, ty = t.top + Math.min(t.height / 2, 70);
    const right = tx > r.left + r.width / 2;
    const sx = right ? r.right + 6 : r.left - 6;
    const sy = r.top + r.height * 0.26;
    // stop at the edge of the target
    const ex = right ? Math.max(t.left - 10, sx + 30) : Math.min(t.right + 10, sx - 30);
    const ey = gsap.utils.clamp(t.top + 16, t.bottom - 16, ty);
    const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 60;
    return { d: `M${sx},${sy} Q${mx},${my} ${ex},${ey}`, right };
  }
  function aim(el) {
    const { d, right } = pathTo(el);
    pointerPath.setAttribute("d", d);
    gsap.to(turn, { rotation: right ? 4 : -4, duration: 0.3, overwrite: "auto" });
    if (!drawn) {
      const len = pointerPath.getTotalLength();
      gsap.fromTo(pointerPath, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 }, { strokeDashoffset: 0, duration: reduce ? 0 : 0.45, ease: "power2.out", onComplete: () => gsap.set(pointerPath, { strokeDasharray: "6 7" }) });
      drawn = true;
    }
  }
  function point(el) {
    if (busy) return;
    if (pointed && pointed !== el) { pointed.classList.remove("pointed"); drawn = false; }
    pointed = el;
    el.classList.add("pointed");
    aim(el);
    say(el.dataset.say, { hold: Infinity });
  }
  function clearPoint(silent = false) {
    if (!pointed) return;
    pointed.classList.remove("pointed");
    pointed = null;
    drawn = false;
    gsap.to(pointerPath, { opacity: 0, duration: 0.2 });
    if (!busy) gsap.to(turn, { rotation: 0, duration: 0.4, ease: "power2.out" });
    if (!silent && hideCall) hideCall.kill();
    if (!silent) hideCall = gsap.delayedCall(0.5, hideBubble);
  }
  // keep the arrow on target while the page moves underneath
  gsap.ticker.add(() => { if (pointed && !busy) pointerPath.setAttribute("d", pathTo(pointed).d); });

  $$("[data-say]:not(section)").forEach((el) => {
    el.addEventListener("mouseenter", () => point(el));
    el.addEventListener("mouseleave", () => clearPoint());
    el.addEventListener("focus", () => point(el));
    el.addEventListener("blur", () => clearPoint());
    el.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") point(el); });
  });

  /* ---------------- intro on the homepage ---------------- */
  function heroLetters() {
    $$(".hero-title .split").forEach((span) => {
      const text = span.textContent;
      span.textContent = "";
      span.setAttribute("aria-label", text);
      [...text].forEach((c) => {
        const ch = document.createElement("span");
        ch.className = "ch";
        ch.setAttribute("aria-hidden", "true");
        ch.textContent = c === " " ? " " : c;
        span.appendChild(ch);
      });
    });
    gsap.from(".hero-title .ch", { yPercent: 110, opacity: 0, rotate: 8, duration: 0.7, stagger: 0.03, ease: "back.out(1.7)", delay: 0.2 });
    gsap.from([".eyebrow", ".hero-sub", ".chips", ".cta"], { y: 24, opacity: 0, duration: 0.7, stagger: 0.12, delay: 0.7, ease: "power3.out" });
  }

  let introTl = null;
  function stopIntro() {
    if (!introTl) return;
    introTl.kill(); introTl = null; busy = false;
    gsap.set(turn, { rotationY: 0, rotation: 0, y: 0 });
    gsap.set(kavi, { filter: "none", opacity: 1 });
  }
  function intro() {
    goTo("hero", { instant: true });
    if (reduce) { say("Hi!", { big: true, hold: 3 }); return; }
    busy = true;
    // she starts as a dark silhouette, spins round to face you, then sways hello
    gsap.set(turn, { rotationY: -90 });
    gsap.set(kavi, { filter: "brightness(0.15)" });
    introTl = gsap.timeline({ delay: 0.6, onComplete: () => { busy = false; } })
      .to(turn, { rotationY: 0, duration: 0.9, ease: "back.out(1.4)" })
      .to(kavi, { filter: "brightness(1)", duration: 0.7, ease: "power1.out" }, "<0.1")
      .set(kavi, { filter: "none" })
      .add(hop(), "-=0.1")
      .call(() => say("Hi!", { big: true, hold: 2.2 }))
      .add(sway(2), "<")
      .call(() => { if (state === "hero") say("I'm Kaveri. Scroll down and I'll show you around!", { hold: 4 }); }, null, "+=0.4");
  }

  /* ---------------- ending ---------------- */
  let endTl = null;
  function resetPose() { gsap.set(turn, { rotation: 0, rotationX: 0, y: 0 }); }
  function ending() {
    if (endTl) endTl.kill();
    const tl = goTo("center");
    busy = true;
    endTl = gsap.timeline({ onComplete: () => { busy = false; } })
      .add(() => {}, reduce ? 0 : tl.duration())
      .call(() => say("Thank you for visiting!", { big: true, hold: 2.4 }))
      .add(hop(), "+=0.2")
      .call(() => say("🙏", { big: true, hold: 2.2 }), null, "+=1.2")
      .add(bow(), "<")
      .call(() => say("JSK", { big: true, hold: 2.2 }), null, "+=0.1")
      .call(() => say("Bye! See you soon.", { big: true, hold: 3 }), null, "+=2")
      .add(sway(2), "<");
  }

  /* ---------------- scroll choreography ---------------- */
  // horizontal projects (desktop only)
  const mm = gsap.matchMedia();
  mm.add("(min-width: 821px) and (prefers-reduced-motion: no-preference)", () => {
    const track = $("#track");
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: "#projects", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
  });

  // experience line draws as you scroll
  gsap.to(".tl-fill", { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 60%", scrub: true } });

  // cards reveal
  if (!reduce) {
    ScrollTrigger.batch(".reveal", {
      start: "top 88%",
      onEnter: (els) => gsap.fromTo(els, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1, ease: "power3.out", overwrite: true }),
    });
    $$(".h2").forEach((h) => gsap.fromTo(h, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 88%" } }));
    $$(".ec-feature").forEach((f) => gsap.fromTo(f.children, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.12, ease: "power3.out", scrollTrigger: { trigger: f, start: "top 80%" } }));
  }

  // where the guide stands for each section
  let ready = false;
  function activate(section) {
    if (!ready) return;
    const side = section.dataset.side;
    if (side === "center") return ending();
    if (endTl) { endTl.kill(); endTl = null; busy = false; resetPose(); }
    const same = side === state;
    const tl = same ? null : goTo(side);
    if (section.dataset.say) {
      const delay = tl && !reduce ? tl.duration() : 0;
      gsap.delayedCall(delay, () => { if (state === side && !pointed) say(section.dataset.say, { hold: 5 }); });
    }
    $$(".nav nav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + section.id));
  }

  $$("section[data-side]").forEach((sec) => {
    const isHero = sec.id === "hero";
    ScrollTrigger.create({
      trigger: sec,
      start: isHero ? "top top" : "top 50%",
      end: isHero ? "45% top" : "bottom 50%",
      onEnter: () => !isHero && activate(sec),
      onEnterBack: () => activate(sec),
    });
  });

  window.addEventListener("resize", () => {
    const p = place(state);
    gsap.set(guide, { x: p.x, y: p.y, scale: p.s });
  });

  const start = () => {
    heroLetters();
    intro();
    gsap.delayedCall(reduce ? 0 : 0.2, () => {
      ready = true;
      if (window.scrollY > window.innerHeight * 0.35) {
        const active = $$("section[data-side]").filter((s) => s.getBoundingClientRect().top < window.innerHeight * 0.7).pop();
        if (active) { busy = false; activate(active); }
      }
    });
  };
  // wait for the picture so her size is known before placing her
  kavi.complete ? start() : kavi.addEventListener("load", start, { once: true });

  // CV picker
  const cvModal = $("#cvModal"), cvBtn = $("#cvBtn");
  const openCv = () => {
    cvModal.hidden = false;
    gsap.fromTo(".cv-box", { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: reduce ? 0 : 0.4, ease: "back.out(1.6)" });
    gsap.fromTo(".cv-grid a", { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: reduce ? 0 : 0.35, delay: 0.1 });
    $(".cv-grid a").focus();
    if (lenis) lenis.stop();
  };
  const closeCv = () => { cvModal.hidden = true; if (lenis) lenis.start(); cvBtn.focus(); };
  cvBtn.addEventListener("click", openCv);
  $(".cv-close").addEventListener("click", closeCv);
  cvModal.addEventListener("click", (e) => { if (e.target === cvModal) closeCv(); });
  $$(".cv-grid a").forEach((a) => a.addEventListener("click", () => setTimeout(closeCv, 300)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !cvModal.hidden) closeCv(); });

  // certificates open large
  const lb = $("#lightbox"), lbImg = $("#lightbox img");
  $$(".certs-stack img").forEach((img) => img.addEventListener("click", () => {
    lbImg.src = img.src; lbImg.alt = img.alt; lb.hidden = false;
    gsap.fromTo(lbImg, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: reduce ? 0 : 0.35, ease: "back.out(1.6)" });
  }));
  const closeLb = () => { lb.hidden = true; };
  lb.addEventListener("click", closeLb);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });
})();
