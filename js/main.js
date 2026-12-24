(() => {
  "use strict";

  const C = window.LONI;
  const EN = window.I18N.en;
  const DYN = window.I18N.dyn;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const store = {
    get(k) { try { return localStorage.getItem("loni." + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem("loni." + k, v); } catch { /* storage unavailable */ } }
  };

  let lang = store.get("lang") === "en" ? "en" : "sq";
  const t = (k) => DYN[lang][k];
  const local = (o) => (o && typeof o === "object" ? o[lang] ?? o.sq : o);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  const phones = (C.phones || []).filter(Boolean);
  const tel = (p) => "tel:" + p.replace(/[^\d+]/g, "");
  const nb = (p) => p.replace(/ /g, "\u00a0");   // keep phone numbers on one line
  const waNumber = (C.whatsapp || "").replace(/\D/g, "");
  const viberNumber = (C.viber || "").replace(/\D/g, "");
  const place = [C.address, C.city].filter(Boolean).join(", ");
  const mapsQuery = C.mapsQuery || (place ? `${C.name}, ${place}` : "");
  const withPhotos = C.products.filter((p) => (p.photos || []).length);
  const isRender = (src) => !/\/(bioklimatike|mbuloje-xhami|mbuloje-xhami-render|gijotine-\d|slide-\d|zip-\d|mbyllje-[a-z]+|3d-[a-z0-9-]+)\.webp$/.test(src);
  const isVisual = (src) => /\/3d-/.test(src);   // our own 3D pictures say so
  // Every image has a 960 px sibling: name-960.webp.
  const small = (src) => src.replace(/\.webp$/, "-960.webp");
  // width/height from js/image-sizes.js, so the browser keeps the right space before a photo loads
  const dims = (src) => { const d = (window.IMG_SIZES || {})[src]; return d ? ` width="${d[0]}" height="${d[1]}"` : ""; };
  const srcset = (src) => `${small(src)} 960w, ${src} 1800w`;
  const img = (src, alt, sizes, extra = "") =>
    `<img src="${esc(small(src))}" srcset="${esc(srcset(src))}" sizes="${sizes}" alt="${esc(alt)}" loading="lazy" decoding="async"${dims(src)} ${extra}/>`;
  const fit = (src) => (innerWidth * (devicePixelRatio || 1) <= 960 ? small(src) : src);

  const ICON = {
    phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    mail: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    wa: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/></svg>',
    pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    clock: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    copy: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    arrow: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    diag: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    photos: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>',
    social: {
      instagram: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
      facebook: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8z"/></svg>',
      youtube: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>',
      linkedin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>'
    }
  };

  // Horizontal swipe on touch screens: calls back with +1 (next) or -1 (previous).
  function swipe(el, fn) {
    let x = null, y = 0;
    el.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", (e) => {
      if (x === null) return;
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) fn(dx < 0 ? 1 : -1);
    });
  }

  // Background photos load only once they come near the screen.
  const bgQueue = new Map();
  const bgIO = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.style.backgroundImage = `url("${bgQueue.get(e.target)}")`;
      bgIO.unobserve(e.target);
    });
  }, { rootMargin: "600px 0px" }) : null;
  function lazyBg(el, src) {
    if (!bgIO) { el.style.backgroundImage = `url("${src}")`; return; }
    if (el.style.backgroundImage) { el.style.backgroundImage = `url("${src}")`; return; }
    bgQueue.set(el, src);
    bgIO.observe(el);
  }

  /* ======================================================================
     Language
     ====================================================================== */
  // soon: when the visitor switches language, rebuild the drawn sections just after the next paint,
  // so the tap answers at once (Interaction to Next Paint) and the page follows a frame later.
  function applyLang(next, soon = false) {
    lang = next;
    store.set("lang", lang);
    document.documentElement.lang = lang;

    $$("[data-i18n]").forEach((el) => {
      if (el.dataset.sq === undefined) el.dataset.sq = el.textContent;
      const text = lang === "sq" ? el.dataset.sq : EN[el.dataset.i18n] ?? el.dataset.sq;
      if (el.textContent !== text) el.textContent = text;   // untouched text keeps its first paint (LCP)
    });
    $$("[data-i18n-html]").forEach((el) => {
      if (el.dataset.sq === undefined) el.dataset.sq = el.innerHTML;
      const html = lang === "sq" ? el.dataset.sq : EN[el.dataset.i18nHtml] ?? el.dataset.sq;
      if (el.innerHTML !== html) el.innerHTML = html;
    });
    $$("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        const k = "sq" + attr.replace(/\W/g, "");
        if (el.dataset[k] === undefined) el.dataset[k] = el.getAttribute(attr) || "";
        el.setAttribute(attr, lang === "sq" ? el.dataset[k] : EN[key] ?? el.dataset[k]);
      });
    });
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    $$(".hero__title .line").forEach((l) => (l.innerHTML = `<span>${l.innerHTML}</span>`));
    $$(".js-years").forEach((el) => (el.textContent = C.years));
    $$(".js-yplus").forEach((el) => (el.textContent = lang === "sq" ? `+${C.years}` : `${C.years}+`));
    document.title = t("title");
    $('meta[name="description"]').setAttribute("content", t("desc"));
    const rest = () => {
      splitManifesto();
      renderAll();
      const err = $("#formError");
      if (!err.hidden && err.dataset.key) err.textContent = t(err.dataset.key);
    };
    if (!soon) return rest();
    renderHeroNav();
    requestAnimationFrame(() => setTimeout(rest, 0));
  }

  function renderAll() {
    renderHeroNav();
    renderMaterials();
    renderFeature();
    renderCatalog();
    renderClosures();
    renderCerts();
    renderStory();
    renderOffer();
    renderContact();
  }

  /* ======================================================================
     Header, menu, progress, dock
     ====================================================================== */
  const header = $("#header");
  const burger = $("#burger");
  const behindMenu = () => [$("main"), $(".footer"), $("#dock")];
  function setMenu(open, { returnFocus = false } = {}) {
    const was = document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    behindMenu().forEach((el) => el && el.toggleAttribute("inert", open));
    if (open && !was) $("#nav a").focus({ preventScroll: true });
    if (!open && was && returnFocus) burger.focus({ preventScroll: true });
  }
  burger.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    setMenu(open, { returnFocus: !open });
  });
  $$("#nav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false, { returnFocus: true }); });
  matchMedia("(max-width: 960px)").addEventListener("change", (e) => { if (!e.matches) setMenu(false); });
  if (phones[0]) {
    $("#headerPhone").href = tel(phones[0]);
    $("#headerPhone span").textContent = nb(phones[0]);
  } else $("#headerPhone").hidden = true;

  const progressFill = $("#progressFill");
  const dock = $("#dock");
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      // Everything is read before anything is written, so the browser lays the page out once.
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      const offer = $("#offer").getBoundingClientRect();
      lightManifesto();
      parallax();
      header.classList.toggle("is-scrolled", y > 30);
      progressFill.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
      dock.classList.toggle("is-on", y > innerHeight * 0.7 && !(offer.top < innerHeight && offer.bottom > innerHeight * 0.4));
    });
  }
  addEventListener("scroll", onScroll, { passive: true });

  /* ======================================================================
     Reveal on scroll
     ====================================================================== */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  const observe = (root = document) => $$(".reveal:not(.is-in)", root).forEach((el) => (io ? io.observe(el) : el.classList.add("is-in")));
  // Lists are rebuilt when the language changes; after the first build their items are already revealed.
  const shown = (el) => { const was = el.dataset.built === "1"; el.dataset.built = "1"; return was ? " is-in" : ""; };

  /* ======================================================================
     Manifesto: words light up as you read
     ====================================================================== */
  const manifesto = $("#manifesto");
  function splitManifesto() {
    if (manifesto.dataset.sq === undefined) manifesto.dataset.sq = manifesto.textContent;
    const text = lang === "sq" ? manifesto.dataset.sq : EN["intro.text"];
    manifesto.lit = -1;
    manifesto.innerHTML = text.split(/\s+/).map((w) => `<span>${esc(w)}</span>`).join(" ");
    lightManifesto();
  }
  function lightManifesto() {
    const words = manifesto.children;
    if (!words.length) return;
    const r = manifesto.getBoundingClientRect();
    const p = reduceMotion ? 1 : clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3), 0, 1);
    const n = Math.round(p * words.length);
    if (n === manifesto.lit) return;
    manifesto.lit = n;
    for (let i = 0; i < words.length; i++) words[i].classList.toggle("on", i < n);
  }

  /* ======================================================================
     Hero: each photo opens through louvres
     ====================================================================== */
  const slides = (C.hero || []).filter((s) => s.src);
  const heroMedia = $("#heroMedia"), heroImg = $("#heroImg"), heroSlats = $("#heroSlats");
  const sizes = {};
  let current = 0, busy = false, timer = 0, paused = false;
  const held = new Set();         // why it is paused: keyboard focus, hidden tab, scrolled past
  const SLIDE_MS = 4500;          // time each photo stays; the progress bar and zoom follow it
  const SLAT_MS = 700, SLAT_STAGGER = 35;

  function loadSize(src) {
    if (sizes[src]) return Promise.resolve(sizes[src]);
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => res((sizes[src] = { w: im.naturalWidth, h: im.naturalHeight }));
      im.onerror = () => res((sizes[src] = { w: 16, h: 9 }));
      im.src = src;
    });
  }

  function renderHeroNav() {
    const nav = $("#heroNav");
    if (!slides.length) { $(".hero__foot").hidden = true; return; }
    if (nav.children.length) {
      $$(".slides__item", nav).forEach((b, i) => { b.setAttribute("aria-label", local(slides[i])); $("span", b).textContent = local(slides[i]); });
      return;
    }
    nav.innerHTML = slides.map((s, i) =>
      `<button type="button" class="slides__item" data-slide="${i}" aria-pressed="${i === current}" aria-label="${esc(local(s))}"><i><b></b></i><span aria-hidden="true">${esc(local(s))}</span></button>`).join("");
    restartBar();
  }
  function restartBar() {
    $$("#heroNav .slides__item").forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === current));
      b.classList.remove("is-run");
      if (i === current && !reduceMotion && !paused) { void b.offsetWidth; b.classList.add("is-run"); }
    });
  }

  let queued = null, pendingSrc = null;
  // The slats are cut for the current window size; if it changes mid-transition, finish at once.
  addEventListener("resize", () => {
    if (!pendingSrc) return;
    heroImg.style.backgroundImage = `url("${pendingSrc}")`;
    heroSlats.classList.remove("is-on");
    heroSlats.innerHTML = "";
  });
  async function show(next) {
    if (!slides.length) return;
    if (busy) { queued = next; return; }
    clearTimeout(timer);
    next = (next + slides.length) % slides.length;
    if (next === current && heroImg.style.backgroundImage) { schedule(); return; }
    busy = true;
    const src = fit(slides[next].src);
    const { w, h } = await loadSize(src);
    const W = heroMedia.clientWidth, H = heroMedia.clientHeight;
    const first = !heroImg.style.backgroundImage;

    if (first || reduceMotion) {
      heroImg.style.backgroundImage = `url("${src}")`;
      heroImg.classList.remove("is-zoom"); void heroImg.offsetWidth; heroImg.classList.add("is-zoom");
    } else {
      // Slice the next photo into horizontal louvres, sized exactly like background-size: cover.
      const n = W < 700 ? 7 : 11;
      const s = Math.max(W / w, H / h), bw = w * s, bh = h * s, ox = (W - bw) / 2, oy = (H - bh) / 2;
      heroSlats.innerHTML = Array.from({ length: n }, (_, i) => {
        const top = Math.floor((H / n) * i), hh = Math.ceil(H / n) + 1;
        return `<i style="top:${top}px;height:${hh}px;background-image:url('${src}');background-size:${bw}px ${bh}px;background-position:${ox}px ${oy - top}px;animation-delay:${i * SLAT_STAGGER}ms"></i>`;
      }).join("");
      heroSlats.classList.add("is-on");
      pendingSrc = src;
      await new Promise((r) => setTimeout(r, SLAT_MS + n * SLAT_STAGGER));
      pendingSrc = null;
      heroImg.style.backgroundImage = `url("${src}")`;
      heroImg.classList.remove("is-zoom"); void heroImg.offsetWidth; heroImg.classList.add("is-zoom");
      heroSlats.classList.remove("is-on");
      heroSlats.innerHTML = "";
    }
    current = next;
    restartBar();
    // preload the following photo
    if (slides.length > 1) loadSize(fit(slides[(current + 1) % slides.length].src));
    busy = false;
    if (queued !== null) { const q = queued; queued = null; return show(q); }
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!paused && !reduceMotion && slides.length > 1) timer = setTimeout(() => show(current + 1), SLIDE_MS);
  }
  function pause(why, on) {
    if (on) held.add(why); else held.delete(why);
    if (paused === held.size > 0) return;
    paused = held.size > 0; restartBar(); schedule();
  }

  if (slides.length) {
    $(".hero").style.setProperty("--slide", `${SLIDE_MS}ms`);
    $(".hero").style.setProperty("--slat", `${SLAT_MS}ms`);
    // With one or two photos the tabs are enough; the arrows would only repeat them.
    $(".hero__ctrl").hidden = slides.length < 3;
    $("#heroNav").addEventListener("click", (e) => { const b = e.target.closest("[data-slide]"); if (b) show(+b.dataset.slide); });
    $("#heroPrev").addEventListener("click", () => show(current - 1));
    $("#heroNext").addEventListener("click", () => show(current + 1));
    const hero = $(".hero");
    hero.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) pause("focus", true); });
    hero.addEventListener("focusout", () => pause("focus", false));
    document.addEventListener("visibilitychange", () => pause("tab", document.hidden));
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => pause("away", !es[es.length - 1].isIntersecting)).observe(hero);
    swipe(hero, (dir) => show(current + dir));
  } else $(".hero").classList.add("is-empty");

  /* ======================================================================
     Materials, feature
     ====================================================================== */
  const MATERIAL_ICON = {
    alu: '<path d="M8 8h32v8H26v24h-4V16H8z"/><path d="M14 8v8M34 8v8"/>',
    glass: '<path d="M12 6h18l6 6v30H18l-6-6z"/><path d="M18 12v30M12 6l6 6h18"/>',
    fabric: '<circle cx="12" cy="14" r="5"/><path d="M12 9h26v24c0 3-2 5-5 5s-4-3-7-3-4 3-7 3-4-3-7-3V19"/>',
    motor: '<rect x="15" y="5" width="18" height="38" rx="8"/><path d="m20 17 4-4 4 4M20 31l4 4 4-4"/><circle cx="24" cy="24" r="2.2"/>'
  };
  function renderMaterials() {
    const list = C.materials || [];
    const rv = shown($("#materials"));
    $("#materials").hidden = !list.length;
    $("#materials").innerHTML = list.map((m, i) => `
      <li class="material reveal${rv}" style="transition-delay:${i * 70}ms">
        <svg class="material__i" viewBox="0 0 48 48" aria-hidden="true">${MATERIAL_ICON[m.icon] || ""}</svg>
        <p class="material__t">${esc(local(m))}</p>
        <p class="material__d">${esc(local(m.d))}</p>
      </li>`).join("");
    observe($("#materials"));
  }

  let configIndex = 0;
  const specList = (specs) => (specs || []).map(([k, v]) => `<div><dt>${esc(local(k))}</dt><dd>${esc(local(v))}</dd></div>`).join("");
  function renderFeature() {
    const f = C.featured;
    const p = f && C.products.find((x) => x.id === f.product);
    if (!p) { $("#feature").hidden = true; return; }
    $("#featureKicker").textContent = f.name || local(p);
    $("#featureSpecs").innerHTML = specList(p.specs);
    const configs = f.configs;
    const tabs = $("#configTabs");
    if (tabs.children.length !== configs.length) {
      tabs.innerHTML = configs.map((_, i) => `<button type="button" data-config="${i}"></button>`).join("");
    }
    $$("button", tabs).forEach((b, i) => {
      b.textContent = local(configs[i]);
      b.setAttribute("aria-pressed", String(i === configIndex));
    });
    $("#turnStill").alt = `${local(p)} · ${local(configs[configIndex])}`;
    $("#configLabel").textContent = `${String(configIndex + 1).padStart(2, "0")} / ${String(configs.length).padStart(2, "0")} · ${local(configs[configIndex])}`;
    turnSay();
  }
  function showConfig(i) {
    const n = (C.featured.configs || []).length;
    if (!n) return;
    configIndex = (i + n) % n;
    renderFeature();
    loadTurn();
    // keep the pressed tab in view when the row scrolls sideways (phones)
    const tabs = $("#configTabs"), b = tabs.children[configIndex];
    if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" });
  }
  $("#configTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-config]");
    if (b) showConfig(+b.dataset.config);
  });
  $("#configPrev").addEventListener("click", () => showConfig(configIndex - 1));
  $("#configNext").addEventListener("click", () => showConfig(configIndex + 1));

  // Turning the louvres: 16 pictures from closed (0) to open (60 degrees), drawn on a canvas and
  // blended while they move. Without them the still picture simply stays.
  const TURN = { step: 4, last: 60 };
  const turn = { pos: 40, goal: 40, tau: 90, frames: [], old: null, fade: 1, run: 0, raf: 0, time: 0, near: false, touched: false };
  const turnRange = $("#turnRange"), turnCanvas = $("#turnCanvas"), turnStage = $(".configs__stage");
  const turnCtx = turnCanvas.getContext("2d", { alpha: false });
  const turnFile = (scene, i) => `assets/3d/${scene}-${String(i * TURN.step).padStart(2, "0")}.webp`;

  function turnSay() {
    const text = t(turn.goal < 6 ? "turnShut" : turn.goal < 26 ? "turnHalf" : "turnOpen");
    if ($("#turnSay").textContent !== text) $("#turnSay").textContent = text;
    turnRange.setAttribute("aria-valuetext", text);
  }
  // The nearest picture that has arrived.
  function turnNear(x) {
    let best = null, far = 1e9;
    turn.frames.forEach((f, i) => { if (f && Math.abs(i - x) < far) { far = Math.abs(i - x); best = f; } });
    return best;
  }
  function drawTurn() {
    const x = turn.pos / TURN.step, i = Math.floor(x), k = x - i, W = turnCanvas.width, H = turnCanvas.height;
    const put = (im, alpha) => { turnCtx.globalAlpha = alpha; turnCtx.drawImage(im, 0, 0, W, H); };
    const a = turn.frames[i], b = turn.frames[i + 1], near = turnNear(x);
    if (!near) return;
    if (turn.old && turn.fade < 1) put(turn.old, 1);
    const f = turn.old ? turn.fade : 1;
    if (a && b && k > 0.02) { put(a, f); put(b, k * f); } else put(near, f);
    turnCanvas.classList.add("is-on");
  }
  function tickTurn(now) {
    const dt = Math.min(60, now - turn.time);
    turn.time = now;
    turn.pos += (turn.goal - turn.pos) * (reduceMotion ? 1 : 1 - Math.exp(-dt / turn.tau));
    // it comes to rest on a real picture, never on a blend
    if (Math.abs(turn.goal - turn.pos) < 0.3) turn.pos = turn.goal;
    turn.fade = reduceMotion ? 1 : Math.min(1, turn.fade + dt / 320);
    if (turn.fade === 1 && turn.old) { turn.old.close?.(); turn.old = null; }
    drawTurn();
    if (!turn.touched) turnRange.value = turn.pos;
    turn.raf = turn.pos !== turn.goal || turn.fade < 1 ? requestAnimationFrame(tickTurn) : 0;
  }
  function moveTurn() {
    if (turn.raf) return;
    turn.time = performance.now();
    turn.raf = requestAnimationFrame(tickTurn);
  }
  function turnTo(deg, tau = 90) {
    turn.goal = Math.round(clamp(deg, 0, TURN.last) / TURN.step) * TURN.step;
    turn.tau = tau;
    turnSay();
    moveTurn();
  }
  async function loadTurn() {
    const conf = C.featured.configs[configIndex], run = ++turn.run;
    if (!turn.near || !conf) return;
    const w = Math.min(1120, Math.round(turnStage.clientWidth * Math.min(2, devicePixelRatio || 1))), h = Math.round(w * 0.75);
    const first = Math.round(turn.pos / TURN.step);
    const got = async (i) => {
      const src = turnFile(conf.scene, i);
      if (!window.createImageBitmap) {
        const im = new Image();
        im.src = src;
        await im.decode();
        return im;
      }
      // from the file, not from an <img>: that way it is decoded beside the page, and scrolling stays smooth
      const r = await fetch(src);
      if (!r.ok) throw new Error(src);
      return createImageBitmap(await r.blob());
    };
    let head;
    try { head = await got(first); } catch { return; }      // no picture: the last one stays
    if (run !== turn.run) { head.close?.(); return; }
    // the new pergola fades in over the old one
    const last = turnNear(turn.pos / TURN.step);
    turn.old?.close?.();
    turn.old = last;
    turn.frames.forEach((f) => { if (f && f !== last) f.close?.(); });
    turn.frames = [];
    turn.frames[first] = head;
    turn.fade = last ? 0 : 1;
    if (turnCanvas.width !== w) { turnCanvas.width = w; turnCanvas.height = h; turnCtx.imageSmoothingQuality = "high"; }
    $("#turn").hidden = false;
    turnStage.classList.add("is-live");
    moveTurn();
    // every fourth picture first, then the ones in between, so it can be turned at once
    const n = TURN.last / TURN.step, order = [];
    [5, 1].forEach((s) => { for (let i = 0; i <= n; i += s) if (i !== first && !order.includes(i)) order.push(i); });
    await Promise.all([0, 1].map(async (lane) => {
      for (let q = lane; q < order.length; q += 2) {
        if (run !== turn.run) return;
        try {
          const f = await got(order[q]);
          if (run !== turn.run) { f.close?.(); return; }
          turn.frames[order[q]] = f;
        } catch { /* one missing picture: its neighbours fill in */ }
      }
    }));
    if (run === turn.run) { moveTurn(); turn.full = true; showTurn(); }
  }
  // Once, when it is first in view, the louvres close and open by themselves.
  function showTurn() {
    if (!turn.full || !turn.seen || turn.touched || turn.shown || reduceMotion) return;
    turn.shown = true;
    turnTo(0, 380);
    setTimeout(() => { if (!turn.touched) turnTo(48, 520); }, 2300);
  }
  turnRange.addEventListener("input", () => { turn.touched = true; turnTo(+turnRange.value); });
  turnRange.addEventListener("change", () => { turnRange.value = turn.goal; });
  // arrow keys go one picture further each time
  turnRange.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    turn.touched = true;
    turnTo(turn.goal + d * TURN.step);
    turnRange.value = turn.goal;
  });
  let turnGrab = null;
  turnStage.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest("button") || !turnStage.classList.contains("is-live")) return;
    turnGrab = { x: e.clientX, from: turn.goal };
    turnStage.setPointerCapture(e.pointerId);
  });
  turnStage.addEventListener("pointermove", (e) => {
    if (!turnGrab) return;
    const dx = e.clientX - turnGrab.x;
    if (!turnGrab.on && Math.abs(dx) < 5) return;
    turnGrab.on = turn.touched = true;
    turnTo(turnGrab.from + dx / turnStage.clientWidth * 90);
    turnRange.value = turn.goal;
  });
  ["pointerup", "pointercancel"].forEach((k) => turnStage.addEventListener(k, () => (turnGrab = null)));
  if ("IntersectionObserver" in window) {
    const near = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect(); turn.near = true; loadTurn();
    }, { rootMargin: "700px 0px" });
    near.observe(turnStage);
    const seen = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      seen.disconnect(); setTimeout(() => { turn.seen = true; showTurn(); }, 400);
    }, { threshold: 0.6 });
    seen.observe(turnStage);
  } else { turn.near = true; addEventListener("load", loadTurn); }

  /* ======================================================================
     Products
     ====================================================================== */
  function renderCatalog() {
    const rv = shown($("#catalog"));
    const main = withPhotos.filter((p) => !p.small);
    const cards = main.map((p, i) => {
      const src = p.photos[0];
      const n = p.photos.length;
      // the wide first card has room for every spec; the others show the two most telling ones
      const keys = (p.specs || []).slice(0, i === 0 ? 5 : 2).map(([k, v]) => `<li><span>${esc(local(k))}</span><b>${esc(local(v))}</b></li>`).join("");
      return `
      <li class="card reveal${rv}${i === 0 ? " card--wide" : ""}" id="p-${p.id}">
        <button type="button" class="card__media${isRender(src) ? " card__media--render" : ""}" data-gallery="${p.id}" aria-label="${esc(t("seePhotos"))}: ${esc(local(p))} (${n} ${esc(t(n === 1 ? "photo" : "photos"))})">
          ${img(src, "", i === 0 ? "(max-width: 960px) 100vw, 50vw" : "(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 33vw")}
          ${n > 1 ? `<span class="card__count">${ICON.photos}${n}</span>` : ""}
        </button>
        <div class="card__body">
          <p class="card__cat">${esc(local(C.categories[p.cat]))}</p>
          <h3 class="card__title">${esc(local(p))}</h3>
          <p class="card__text">${esc(local(p.d))}</p>
          <ul class="card__keys">${keys}</ul>
          <div class="card__actions">
            <button type="button" class="card__cta" data-quote="${p.id}">${esc(t("request"))}${ICON.arrow}</button>
            <button type="button" class="card__more" data-gallery="${p.id}">${esc(t("details"))}${ICON.plus}</button>
          </div>
        </div>
      </li>`;
    }).join("");
    // In two columns the first card stays wide only if that leaves no gap.
    $("#catalog").classList.toggle("catalog--pairs", main.length % 2 === 0);
    $("#catalog").innerHTML = cards;
    observe($("#catalog"));

    // Awnings and parasols: smaller cards, a row to swipe on phones.
    const list = $("#shadeList"), rs = shown(list);
    const rest = C.products.filter((p) => !main.includes(p));
    $("#shade").hidden = !rest.length;
    list.innerHTML = rest.map((p, i) => {
      const src = (p.photos || [])[0];
      return `
      <li class="card card--small reveal${rs}" id="p-${p.id}" style="transition-delay:${(i % 3) * 70}ms">
        ${src ? `<button type="button" class="card__media" data-gallery="${p.id}" aria-label="${esc(t("seePhotos"))}: ${esc(local(p))}">
          ${img(src, "", "(max-width: 640px) 80vw, (max-width: 1080px) 50vw, 33vw")}
          ${isVisual(src) ? `<span class="card__count">${esc(t("visual"))}</span>` : ""}
        </button>` : ""}
        <div class="card__body">
          <h4 class="card__title">${esc(local(p))}</h4>
          <p class="card__text">${esc(local(p.d))}</p>
          <div class="card__actions">
            <button type="button" class="card__cta" data-quote="${p.id}" aria-label="${esc(t("request"))}: ${esc(local(p))}">${esc(t("request"))}${ICON.arrow}</button>
            ${src ? `<button type="button" class="card__more" data-gallery="${p.id}" aria-label="${esc(t("details"))}: ${esc(local(p))}">${esc(t("details"))}${ICON.plus}</button>` : ""}
          </div>
        </div>
      </li>`;
    }).join("");
    observe(list);
  }

  function quote(id) {
    selectProduct(id);
    $("#offer").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    $("#offerTitle").focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const q = e.target.closest("[data-quote]");
    if (q) { if (viewer.open) viewer.close(); quote(q.dataset.quote); return; }
    const g = e.target.closest("[data-gallery]");
    if (g) openViewer(g.dataset.gallery, Number(g.dataset.index) || 0);
  });

  /* ======================================================================
     Product viewer
     ====================================================================== */
  const viewer = $("#viewer");
  let vProduct = null, vIndex = 0;
  function openViewer(id, index = 0) {
    const p = C.products.find((x) => x.id === id);
    if (!p || !(p.photos || []).length) return;
    vProduct = p;
    $("#viewerCat").textContent = local(C.categories[p.cat]);
    $("#viewerTitle").textContent = local(p);
    $("#viewerText").textContent = local(p.d);
    $("#viewerSpecs").innerHTML = specList(p.specs);
    $("#viewerQuote").dataset.quote = p.id;
    $("#viewerThumbs").innerHTML = p.photos.map((src, i) =>
      `<button type="button" data-thumb="${i}" class="${isRender(src) ? "is-render" : ""}" aria-label="${i + 1} / ${p.photos.length}"><img src="${esc(small(src))}" alt="" loading="lazy"${dims(src)} /></button>`).join("");
    const multi = p.photos.length > 1;
    $("#viewerPrev").hidden = $("#viewerNext").hidden = $("#viewerThumbs").hidden = !multi;
    showPhoto(index);
    if (typeof viewer.showModal === "function") viewer.showModal(); else viewer.setAttribute("open", "");
    document.body.classList.add("viewer-open");
  }
  function showPhoto(i) {
    const photos = vProduct.photos;
    vIndex = (i + photos.length) % photos.length;
    const src = photos[vIndex];
    const box = $("#viewerImg");
    box.classList.toggle("is-render", isRender(src));
    box.innerHTML = `<img src="${esc(small(src))}" srcset="${esc(srcset(src))}" sizes="(max-width: 1080px) 100vw, 60vw" alt="${esc(local(vProduct))} · ${vIndex + 1}/${photos.length}" decoding="async"${dims(src)} />${isVisual(src) ? `<span class="card__count">${esc(t("visual"))}</span>` : ""}`;
    $$("#viewerThumbs button").forEach((b, j) => b.setAttribute("aria-current", String(j === vIndex)));
  }
  swipe($("#viewerImg"), (dir) => showPhoto(vIndex + dir));
  $("#viewerPrev").addEventListener("click", () => showPhoto(vIndex - 1));
  $("#viewerNext").addEventListener("click", () => showPhoto(vIndex + 1));
  $("#viewerThumbs").addEventListener("click", (e) => { const b = e.target.closest("[data-thumb]"); if (b) showPhoto(+b.dataset.thumb); });
  $("#viewerClose").addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => document.body.classList.remove("viewer-open"));
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showPhoto(vIndex - 1);
    if (e.key === "ArrowRight") showPhoto(vIndex + 1);
  });

  /* ======================================================================
     Closures, certificates, story
     ====================================================================== */
  function renderClosures() {
    const list = (C.closures || []).filter((c) => c.img);
    $("#closures").hidden = !list.length;
    const rv = shown($("#closureGrid"));
    $("#closureGrid").innerHTML = list.map((c, i) => `
      <li class="tile reveal${rv}" style="transition-delay:${i * 70}ms">
        ${img(c.img, `${local(c)} · Loni Tenda`, i === 0 ? "(max-width: 640px) 100vw, 40vw" : "(max-width: 640px) 100vw, 33vw")}
        <div class="tile__cap"><h3>${esc(local(c))}</h3>
          ${c.product ? `<button type="button" class="tile__link" data-gallery="${c.product}">${esc(t("details"))}${ICON.arrow}</button>` : ""}</div>
      </li>`).join("");
    observe($("#closureGrid"));
  }

  function renderCerts() {
    const rv = shown($("#certs"));
    $("#certs").innerHTML = (C.certificates || []).map((c, i) => `
      <li class="cert reveal${rv}" style="transition-delay:${i * 60}ms">
        <b class="cert__code">${esc(c.code)}</b>
        <span class="cert__label">${esc(local(c))}</span>
        <span class="cert__issuer">${esc(c.issuer)}</span>
      </li>`).join("");
    $("#certHolder").textContent = fill(t("holder"), { name: C.legalName, address: C.address, city: C.city });
    observe($("#certs"));
  }

  function renderStory() {
    const s = C.story || {};
    // A photo with a product opens that product's gallery at the same photo.
    const photo = (w, sizes) => {
      const p = C.products.find((x) => x.id === w.product);
      const pic = img(w.img, local(w), sizes, w.pos ? `style="object-position:${esc(w.pos)}"` : "");
      return p ? `<button type="button" data-gallery="${p.id}" data-index="${Math.max(0, p.photos.indexOf(w.img))}">${pic}</button>` : pic;
    };
    $("#storyLead").innerHTML = s.lead ? photo(s.lead, "(max-width: 1080px) 100vw, 62vw") : "";
    $("#work").hidden = !(s.work || []).length;
    $("#work").innerHTML = (s.work || []).map((w) =>
      `<li>${photo(w, "(max-width: 760px) 82vw, 50vw")}<span>${esc(local(w))}</span></li>`).join("");
  }

  /* ======================================================================
     Inside the pergola: scrolling moves a 3D film. Frames and the position of
     each part come from tools/pergola-3d.py (js/pergola-3d.js).
     ====================================================================== */
  function initInside() {
    const root = $("#inside"), stage = $("#insideStage"), film = window.PERGOLA3D;
    if (!film || reduceMotion || !("IntersectionObserver" in window) || !window.createImageBitmap) return;   // the page starts with the still version
    root.classList.remove("inside--still");
    addEventListener("beforeprint", () => root.classList.add("inside--still"));
    addEventListener("afterprint", () => { root.classList.remove("inside--still"); if (near) pick(); });
    const canvas = $("#insideCanvas"), ctx = canvas.getContext("2d", { alpha: false }), lines = $("#insideLines");
    const steps = $$(".inside__steps li"), parts = $$("#insideParts li");
    // Where each label sits on a wide screen (share of the stage; 0 = under the title), and the side its line leaves from.
    const SPOT = { louvre: [0, 0.38, "r"], motor: [0.80, 0.13, "b"], frame: [0, 0.55, "r"], led: [0, 0.73, "r"], post: [0.84, 0.70, "l"] };
    // Scroll position -> place in the film. The flat stretches leave time to read.
    const MAP = [[0, 0], [0.05, 0], [0.17, 0.17], [0.23, 0.18], [0.40, 0.545], [0.70, 0.615], [0.88, 0.97], [0.93, 1], [1, 1]];
    const HOLD = [0.40, 0.70];
    const toFilm = (s) => { for (let i = 1; i < MAP.length; i++) { const [a, x] = MAP[i - 1], [b, y] = MAP[i]; if (s <= b) return x + ((s - a) / (b - a || 1)) * (y - x); } return 1; };
    parts.forEach((li) => lines.insertAdjacentHTML("beforeend", `<path data-line="${li.dataset.part}" pathLength="1"/><circle data-dot="${li.dataset.part}" r="6"/>`));
    let set = null, f = null, g = null, pos = 0, goal = 0, last = 0, running = false, near = false, flat = false, drawn = -1, state = "";
    const soft = Object.assign(document.createElement("canvas"), { width: 24, height: 24 }).getContext("2d", { alpha: false });
    soft.imageSmoothingQuality = "high";
    let size = null, slow = 0, light = false;

    // Sizes are read once here, never while scrolling. The film is not cropped into the
    // pergola: spare room around it is filled from its plain edges.
    function pick() {
      // A phone held sideways is too low for the film: it gets the still version.
      flat = innerHeight < 480;
      root.classList.toggle("inside--still", flat);
      if (flat) { root.classList.remove("is-night"); release(); return; }
      const sw = stage.clientWidth, sh = stage.clientHeight, next = sw < sh ? "tall" : "wide";
      f = film[next];
      const left = $("#insideTitle").offsetLeft;
      size = (part) => measure(sw, sh, next, left, part);
      size(1);
      lines.setAttribute("viewBox", `0 0 ${sw} ${sh}`);
      state = "";
      if (set !== next) { release(true); set = next; load(); } else unpack();
      render();
    }
    // part: 1 is full sharpness; less is a lighter picture for a device that cannot keep up while it moves.
    function measure(sw, sh, next, left, part) {
      const W = Math.round(Math.min(f.w, sw * Math.min(devicePixelRatio || 1, 2)) * part), H = Math.round(W * sh / sw), css = sw / W;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      let k, ox, oy;
      if (next === "wide") { k = Math.min(H / f.h, W / (f.w * 0.8)); ox = Math.max(0, (W - f.w * k) / 2); oy = H - f.h * k; }
      else { k = Math.min(Math.max(W / f.w, H / f.h), (W / f.w) * 1.1); ox = (W - f.w * k) / 2; oy = (172 + sh - 236) / 2 / css - f.h * k * 0.53; }   // between the title and the caption
      g = { W, H, css, part, k, ox, oy, sw, sh, one: next === "tall" || sw < 1100 || sw < sh * 1.5, left };   // one: room for one label at a time
      drawn = -1;
    }
    function paint(im) {
      const { k, ox, oy, W, H } = g, w = f.w * k, h = f.h * k, e = 6;
      ctx.drawImage(im, ox, oy, w, h);
      // The edge is first shrunk to a few points, so it stretches into an even gradient without streaks.
      const fill = (sx, sy, sw, sh, x, y, dw, dh) => {
        if (g.part < 1) { ctx.drawImage(im, sx, sy, sw, sh, x, y, dw, dh); return; }   // moving on a slow device: the plain way
        soft.drawImage(im, sx, sy, sw, sh, 0, 0, 24, 24);
        if (sw > sh) ctx.drawImage(soft.canvas, 0, 11, 24, 1, x, y, dw, dh); else ctx.drawImage(soft.canvas, 11, 0, 1, 24, x, y, dw, dh);
      };
      if (ox > 0) fill(0, 0, e, f.h, 0, oy, ox + 1, h);
      if (ox + w < W) fill(f.w - e, 0, e, f.h, ox + w - 1, oy, W - ox - w + 1, h);
      if (oy > 0) fill(0, 0, f.w, e, ox, 0, w, oy + 1);
      if (oy + h < H) fill(0, f.h - e, f.w, e, ox, oy + h - 1, w, H - oy - h + 1);
    }

    // The files stay compressed in memory. The few frames around the scroll position are
    // unpacked ahead of time, off the main thread, so drawing one costs almost nothing.
    let files = [], round = 0;
    const open = new Map(), opening = new Set();
    const at = (p) => Math.round(toFilm(p) * (f.n - 1));
    const key = (i) => i % 16 === 0 || i === f.n - 1;                 // these stay open
    function release(all) {
      for (const [i, im] of open) if (all || !key(i)) { im.close(); open.delete(i); }
      if (all) { files = []; round++; opening.clear(); }
    }
    // First a few frames spread over the film, then the ones between, so scrolling works early.
    function load() {
      const mine = round, name = set[0], n = f.n, order = [], thrifty = navigator.connection && navigator.connection.saveData;
      for (const gap of thrifty ? [16, 8, 4] : [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += gap) if (!order.includes(i)) order.push(i);
      if (!order.includes(n - 1)) order.push(n - 1);
      let j = 0;
      const more = async () => {
        while (j < order.length && mine === round) {
          const i = order[j++];
          try {
            const r = await fetch(`assets/pergola/${name}${String(i).padStart(3, "0")}.webp`);
            if (!r.ok) continue;
            const file = await r.blob();
            if (mine === round) { files[i] = file; unpack(); }
          } catch (e) { /* the nearest frame stands in for a missing one */ }
        }
      };
      for (let k = 0; k < 6; k++) more();
    }
    function unpack() {
      if (flat) return;
      const here = at(pos), there = at(goal), dir = there < here ? -1 : 1, far = Math.abs(there - here);
      const want = [], gap = Math.max(1, Math.ceil(far / 8));
      for (let d = 0; d <= far; d += gap) want.push(here + d * dir);     // the way to where the scroll is going
      for (let d = 1; d <= 12; d++) want.push(there + d * dir);           // and a little further
      for (let d = 1; d <= 4; d++) want.push(here - d * dir);
      for (let i = 0; i < f.n; i++) if (key(i)) want.push(i);                   // always something close to show
      for (const [i, im] of open) if (!key(i) && Math.min(Math.abs(i - here), Math.abs(i - there)) > 14 && !want.includes(i)) { im.close(); open.delete(i); }
      for (const i of want) {
        if (opening.size >= 3) return;
        if (!files[i] || open.has(i) || opening.has(i)) continue;
        const mine = round;
        opening.add(i);
        createImageBitmap(files[i]).then((im) => {
          if (mine !== round) return im.close();
          opening.delete(i); open.set(i, im);
          root.classList.add("is-live");
          if (!running) render();
          unpack();
        }, () => { if (mine === round) { opening.delete(i); files[i] = null; } });
      }
    }

    function render() {
      if (!f || flat) return;
      const T = toFilm(pos), want = Math.round(T * (f.n - 1));
      let best = -1;
      for (const i of open.keys()) if (best < 0 || Math.abs(i - want) < Math.abs(best - want)) best = i;
      if (best >= 0 && best !== drawn) { paint(open.get(best)); drawn = best; }
      const h = (pos - HOLD[0]) / (HOLD[1] - HOLD[0]), on = h > -0.04 && h < 1;
      const step = pos < 0.11 ? 0 : pos < 0.27 ? 1 : pos > 0.86 ? 3 : -1;
      const now = !on ? 0 : g.one ? clamp(Math.floor(h * parts.length), 0, parts.length - 1) + 1 : clamp(Math.floor(h * 5.5 + 0.1) + 1, 0, parts.length);
      const next = [T > 0.82, step, on, now, document.documentElement.lang].join();
      const changed = next !== state;
      if (changed) {
        state = next;
        root.classList.toggle("is-night", T > 0.82);
        steps.forEach((li) => li.classList.toggle("is-on", Number(li.dataset.step) === step));
        parts.forEach((li, j) => {
          const show = on && (g.one ? j === now - 1 : j < now), line = lines.children[j * 2], dot = lines.children[j * 2 + 1];
          li.classList.toggle("is-on", show); dot.classList.toggle("is-on", show); line.classList.toggle("is-on", show && !g.one);
          if (g.one) { li.style.left = li.style.top = li.style.bottom = ""; return; }
          const [lx, ly, side] = SPOT[li.dataset.part], w = li.offsetWidth, tall = li.offsetHeight;
          const L = Math.min(g.sw - w - 24, lx ? lx * g.sw : g.left), Y = Math.max(ly * g.sh, 98);
          li.style.left = L + "px"; li.style.top = Y + "px"; li.style.bottom = "auto";
          line.from = side === "b" ? `M${L + 4} ${Y + tall + 10}V${Y + tall + 24}L` : side === "r" ? `M${L + w - 6} ${Y + 14}h18L` : `M${L - 10} ${Y + 14}h-18L`;
        });
      }
      // The labels point at the frame that is on screen
      const spot = f.pts[drawn < 0 ? want : drawn];
      if (!on || !spot) return;
      parts.forEach((li, j) => {
        if (!(g.one ? j === now - 1 : j < now)) return;
        const [px, py] = spot[li.dataset.part], line = lines.children[j * 2], dot = lines.children[j * 2 + 1];
        const x = ((g.ox + px * f.w * g.k) * g.css).toFixed(1), y = ((g.oy + py * f.h * g.k) * g.css).toFixed(1);
        dot.setAttribute("cx", x); dot.setAttribute("cy", y);
        if (!g.one) line.setAttribute("d", line.from + x + " " + y);
      });
    }
    // The film follows the scroll with a little weight, so a mouse wheel does not make it
    // jump. Timed by the clock, so it feels the same on 60 and 120 Hz screens.
    function tick(time) {
      const dt = Math.min(64, last ? time - last : 16.7), d = goal - pos;
      // Several slow frames in a row: from now on, draw lighter while moving and sharp again at rest.
      if (last && !light) { slow = dt > 30 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 3) light = true; }
      if (light && g.part === 1) size(0.55);
      last = time;
      pos = Math.abs(d) < 0.0004 ? goal : pos + d * (1 - Math.exp(-dt / 95));
      if (pos === goal && g.part !== 1) size(1);
      unpack(); render();
      if (pos !== goal) requestAnimationFrame(tick); else { running = false; last = 0; }
    }
    function follow() {
      if (flat) return;
      const r = root.getBoundingClientRect(), away = r.bottom < -200 || r.top > innerHeight + 900;
      goal = clamp(-r.top / (r.height - g.sh), 0, 1);
      if (away) { if (pos !== goal) { pos = goal; render(); release(); } return; }
      if (!running && goal !== pos) { running = true; requestAnimationFrame(tick); }
    }
    // Nothing is measured or loaded until the section comes near, so the page opens as fast as before.
    new IntersectionObserver((es, o) => {
      if (!es.some((e) => e.isIntersecting)) return;
      o.disconnect(); near = true;
      addEventListener("scroll", follow, { passive: true });
      addEventListener("resize", () => { pick(); follow(); });
      pick(); follow();
    }, { rootMargin: "900px 0px" }).observe(root);
  }
  initInside();

  /* ======================================================================
     Pull the screen: a ZIP screen on a real photo. The numbers are measured on
     assets/img/zip-4.webp (see tools/zip-screen.py).
     ====================================================================== */
  const SCREEN = {
    w: 1093, h: 620, x0: 124, x1: 797, y0: 148,
    top: (x) => 234.139780 - 0.0858208775 * x - 2.18249566e-05 * x * x,   // under the cassette
    up: (x) => 290.036548 - 0.0743807192 * x - 1.14252408e-05 * x * x,    // the bar where it hangs in the photo
    down: (x) => 547 + 0.02 * x                                          // the bar on the sill
  };
  const pull = { pos: 0, goal: null, last: 0, fabric: "kafe", ready: false, moved: false, imgs: {} };
  const pullCanvas = $("#pullCanvas"), pullGrip = $("#pullGrip"), pullPhoto = $("#pullPhoto");
  const pullCtx = pullCanvas.getContext("2d");
  const barAt = (x) => SCREEN.up(x) + (SCREEN.down(x) - SCREEN.up(x)) * pull.pos;

  function drawPull() {
    const S = SCREEN, c = pullCtx, k = pullCanvas.width / S.w;
    const mid = (S.x0 + S.x1) / 2;
    pullGrip.style.top = `${((barAt(mid) + 4) / S.h) * 100}%`;
    const pct = Math.round(pull.pos * 100);
    pullGrip.setAttribute("aria-valuenow", pct);
    $("#pullUp").disabled = pct === 0;
    $("#pullDown").disabled = pct === 100;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pullCanvas.width, pullCanvas.height);
    const cloth = pull.imgs[pull.fabric], bar = pull.imgs.bar;
    if (!cloth || !bar || (pull.pos === 0 && pull.fabric === "kafe")) return;   // the photo itself
    c.setTransform(k, 0, 0, k, 0, 0);
    c.save();
    c.beginPath();
    for (let x = S.x0; x <= S.x1; x += 12) c.lineTo(x, S.top(x) + 1);
    c.lineTo(S.x1, S.top(S.x1) + 1);
    c.lineTo(S.x1, barAt(S.x1) + 2);
    for (let x = S.x1; x >= S.x0; x -= 12) c.lineTo(x, barAt(x) + 2);
    c.lineTo(S.x0, barAt(S.x0) + 2);
    c.clip();
    c.globalAlpha = 0.97;   // a ZIP fabric lets a little of the view through
    c.drawImage(cloth, S.x0, S.y0);
    c.restore();
    // the bar, column by column, so it keeps the light of the photo at any height
    const n = bar.naturalWidth, step = 4;
    c.fillStyle = "rgba(8, 5, 4, .16)";
    for (const deep of [16, 12]) {   // its shadow
      c.beginPath();
      for (let i = 0; i <= n; i += 24) c.lineTo(S.x0 + Math.min(i, n), barAt(S.x0 + Math.min(i, n)) + 7);
      for (let i = n; i >= 0; i -= 24) c.lineTo(S.x0 + i, barAt(S.x0 + i) + deep);
      c.fill();
    }
    for (let i = 0; i < n; i += step) {
      const x = S.x0 + i, y = barAt(x), w = Math.min(step, n - i);
      c.drawImage(bar, i, 0, w, bar.naturalHeight, x, y - 1, w + 0.4, bar.naturalHeight);
    }
  }
  function sizePull() {
    const k = clamp((pullPhoto.clientWidth * Math.min(devicePixelRatio || 1, 2)) / SCREEN.w, 0.6, 2);
    pullCanvas.width = Math.round(SCREEN.w * k);
    pullCanvas.height = Math.round(SCREEN.h * k);
    drawPull();
  }
  // The motor: constant speed, like the real one, until it reaches the goal or someone presses stop.
  function runMotor(now) {
    if (pull.goal === null) return;
    const dt = Math.min(50, now - pull.last); pull.last = now;
    const d = pull.goal - pull.pos, move = dt / 3800;
    pull.pos = Math.abs(d) <= move ? pull.goal : pull.pos + Math.sign(d) * move;
    if (pull.pos === pull.goal) pull.goal = null;
    drawPull();
    if (pull.goal !== null) requestAnimationFrame(runMotor);
  }
  function motor(goal) {
    if (reduceMotion) { pull.pos = goal; pull.goal = null; return drawPull(); }
    const idle = pull.goal === null;
    pull.goal = goal;
    if (idle) { pull.last = performance.now(); requestAnimationFrame(runMotor); }
  }
  const setPull = (v) => { pull.goal = null; pull.pos = clamp(v, 0, 1); drawPull(); };
  function loadPull() {
    if (pull.ready) return;
    pull.ready = true;
    [["bar", "shufra-zip"], ["kafe", "shtof-kafe"], ["gri", "shtof-gri"], ["kuqe", "shtof-kuqe"]].forEach(([key, file]) => {
      const im = new Image();
      im.onload = () => { pull.imgs[key] = im; drawPull(); };
      im.src = `assets/img/${file}.webp`;
    });
    sizePull();
    addEventListener("resize", sizePull);
  }
  function initPull() {
    const touched = () => { pull.moved = true; };
    $("#pullUp").addEventListener("click", () => { touched(); motor(0); });
    $("#pullDown").addEventListener("click", () => { touched(); motor(1); });
    $("#pullStop").addEventListener("click", () => { touched(); pull.goal = null; });
    $$("[data-fabric]").forEach((b) => b.addEventListener("click", () => {
      touched();
      pull.fabric = b.dataset.fabric;
      $$("[data-fabric]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (pull.pos < 0.25 && pull.goal === null) motor(0.7); else drawPull();
    }));
    pullGrip.addEventListener("keydown", (e) => {
      const to = { ArrowDown: pull.pos + 0.05, ArrowRight: pull.pos + 0.05, ArrowUp: pull.pos - 0.05, ArrowLeft: pull.pos - 0.05,
                   PageDown: pull.pos + 0.25, PageUp: pull.pos - 0.25, Home: 0, End: 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); touched(); setPull(to);
    });
    // Drag the bar. With a mouse the whole photo works; on touch only the grip, so the page still scrolls.
    const mid = (SCREEN.x0 + SCREEN.x1) / 2, a = SCREEN.up(mid), z = SCREEN.down(mid);
    const at = (e) => { const r = pullPhoto.getBoundingClientRect(); return (((e.clientY - r.top) / r.height) * SCREEN.h - a) / (z - a); };
    let grab = null;
    pullPhoto.addEventListener("pointerdown", (e) => {
      const onGrip = pullGrip.contains(e.target);
      if (e.button || (e.pointerType !== "mouse" && !onGrip)) return;
      e.preventDefault();
      touched();
      pull.goal = null;
      grab = onGrip ? at(e) - pull.pos : 0;
      if (!onGrip) setPull(at(e));
      pullPhoto.setPointerCapture(e.pointerId);
      pullPhoto.classList.add("is-held");
      pullGrip.focus({ preventScroll: true });
    });
    pullPhoto.addEventListener("pointermove", (e) => { if (grab !== null) setPull(at(e) - grab); });
    const drop = () => { grab = null; pullPhoto.classList.remove("is-held"); };
    pullPhoto.addEventListener("pointerup", drop);
    pullPhoto.addEventListener("pointercancel", drop);

    if (!("IntersectionObserver" in window)) { loadPull(); return; }
    // Scrolled past while the motor runs: it is simply there, nothing keeps drawing out of sight.
    new IntersectionObserver((es) => {
      if (!es[es.length - 1].isIntersecting && pull.goal !== null) setPull(pull.goal);
    }).observe(pullPhoto);
    const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); loadPull(); } }, { rootMargin: "800px 0px" });
    near.observe(pullPhoto);
    // Once, the first time it is well in view, the screen comes part of the way down by itself.
    const seen = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      setTimeout(() => { if (!pull.moved) motor(0.45); }, 500);
    }, { threshold: 0.6 });
    seen.observe($("#pullStage"));
  }
  drawPull();
  initPull();

  /* ======================================================================
     Quote builder
     ====================================================================== */
  const offer = {
    product: C.products[0].id,
    w: C.products[0].w[2],
    d: C.products[0].dpt[2],
    color: C.colors[0].id,
    fabric: C.fabrics[0].id,
    drive: (C.products[0].drives || [])[0] || "",
    extras: new Set(),
    no: String(Math.floor(1000 + Math.random() * 9000))
  };
  const prod = () => C.products.find((p) => p.id === offer.product) || C.products[0];

  function selectProduct(id) {
    const p = C.products.find((x) => x.id === id);
    if (!p) return;
    offer.product = id;
    offer.w = p.w[2];
    offer.d = p.dpt[2];
    offer.drive = (p.drives || [])[0] || "";
    offer.extras = new Set([...offer.extras].filter((x) => (p.extras || []).includes(x)));
    view = "3d";
    $("#sStamp").classList.remove("is-on");
    renderOffer();
  }

  // The picture above the sheet: the product in 3D, in the chosen colours, or the technical sketch.
  const view3d = $("#view3d");
  let view = "3d", viewWant = "", viewNear = false;
  function setView(v) {
    view = prod().view ? v : "plan";
    $("#sheet").classList.toggle("is-3d", view === "3d");
    $("#viewTabs").hidden = !prod().view;
    $$("#viewTabs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    renderSheet();
  }
  function draw3d() {
    const p = prod();
    if (!p.view || !viewNear) return;
    const src = `assets/3d/${[p.id, offer.color, p.fabric && offer.fabric, p.night && offer.extras.has("led") && "night"].filter(Boolean).join("-")}.webp`;
    const alt = `${local(p)}, ${colorText()}${p.fabric ? `, ${local(C.fabrics.find((x) => x.id === offer.fabric))}` : ""}`;
    if (src === viewWant) { const on = view3d.lastElementChild; if (on) on.alt = alt; return; }
    viewWant = src;
    const im = new Image(900, 675);
    im.alt = alt;
    im.src = src;
    // the last picture stays until the new one is ready to fade in over it
    im.decode().then(() => {
      if (src !== viewWant) return;
      view3d.append(im);
      while (view3d.children.length > 2) view3d.firstElementChild.remove();
      const old = im.previousElementSibling;
      if (old) { old.alt = ""; setTimeout(() => old.remove(), reduceMotion ? 0 : 420); }
    }).catch(() => { if (src === viewWant) { viewWant = ""; if (!view3d.children.length) setView("plan"); } });
  }
  $("#viewTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (b) setView(b.dataset.view); });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); viewNear = true; draw3d(); } }, { rootMargin: "700px 0px" });
    io.observe($(".sheet__draw"));
    // On phones the picture stays on top while you choose; it leaves when you get to your details.
    new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      $(".sheet__draw").classList.toggle("is-away", e.isIntersecting || e.boundingClientRect.top < 0);
    }, { rootMargin: "0px 0px -45% 0px" }).observe($("#offerForm .step:last-of-type"));
  } else viewNear = true;

  const swatch = (group, o, on) =>
    `<button type="button" class="swatch${o.stripe ? " swatch--stripe" : ""}" data-${group}="${o.id}" aria-pressed="${on}" style="--c:${o.hex}">
      <i aria-hidden="true"></i><span>${esc(local(o))}</span>${group === "color" && o.id !== "wood" ? `<small>RAL ${o.id}</small>` : ""}</button>`;

  function renderOffer() {
    const p = prod();
    const tile = (x) => {
      const src = x.photos[0];
      return `<button type="button" class="pick__item" data-product="${x.id}" aria-pressed="${x.id === p.id}">
        <img src="${esc(small(src))}" alt="" loading="lazy"${dims(src)} class="${isRender(src) ? "is-render" : ""}" /><span>${esc(local(x))}</span></button>`;
    };
    const pill = (x) => `<button type="button" class="pick__pill" data-product="${x.id}" aria-pressed="${x.id === p.id}">${esc(local(x))}</button>`;
    $("#pickProduct").innerHTML = `<div class="pick__tiles">${withPhotos.map(tile).join("")}</div>
      <div class="pick__pills">${C.products.filter((x) => !(x.photos || []).length).map(pill).join("")}</div>`;

    const W = $("#dimW"), D = $("#dimD");
    [W.min, W.max] = [p.w[0], p.w[1]];
    [D.min, D.max] = [p.dpt[0], p.dpt[1]];
    W.value = offer.w;
    D.value = offer.d;
    $("#dimDWrap").hidden = !!p.square;
    $("label[for=dimW]").textContent = p.square ? t("size") : t("width");
    $("#dimDLabel").textContent = p.h ? t("height") : t("depth");

    $("#pickColor").innerHTML = C.colors.map((c) => swatch("color", c, c.id === offer.color)).join("");
    $("#fabricWrap").hidden = !p.fabric;
    $("#pickFabric").innerHTML = C.fabrics.map((f) => swatch("fabric", f, f.id === offer.fabric)).join("");
    const drives = p.drives || [];
    $("#driveWrap").hidden = !drives.length;
    $("#pickDrive").innerHTML = drives.map((d) =>
      `<button type="button" data-drive="${d}" aria-pressed="${d === offer.drive}">${esc(local(C.drives[d]))}</button>`).join("");
    const extras = p.extras || [];
    $("#extrasWrap").hidden = !extras.length;
    $("#pickExtras").innerHTML = extras.map((x) =>
      `<button type="button" class="chip" data-extra="${x}" aria-pressed="${offer.extras.has(x)}">${esc(local(C.extras[x]))}</button>`).join("");

    setView(view);
  }

  function sizeText() {
    const p = prod();
    const d = p.square ? offer.w : offer.d;
    if (p.h) return `${offer.w.toFixed(2)} m ${t("wide")} × ${d.toFixed(2)} m ${t("tall")}`;
    return `${offer.w.toFixed(2)} × ${d.toFixed(2)} m`;
  }
  function colorText() {
    const c = C.colors.find((x) => x.id === offer.color);
    return c.id === "wood" ? local(c) : `RAL ${c.id} · ${local(c)}`;
  }

  function renderSheet() {
    const p = prod();
    if (p.square) offer.d = offer.w;
    $("#dimWOut").textContent = `${offer.w.toFixed(2)} m`;
    $("#dimDOut").textContent = `${offer.d.toFixed(2)} m`;

    const color = C.colors.find((x) => x.id === offer.color);
    const fabric = p.fabric ? C.fabrics.find((x) => x.id === offer.fabric) : null;
    $("#plan").innerHTML = DRAW.plan({
      product: p, w: offer.w, d: offer.d, color, fabric, extras: offer.extras,
      labels: { wall: t("wall") }
    });
    const elev = DRAW.isElevation(p);
    draw3d();
    $("#planView").textContent = view === "3d" ? t("visual") : fill(t(elev ? "frontView" : "planView"), { s: DRAW.scale({ product: p, w: offer.w, d: offer.d }) });

    $("#sNo").textContent = `LN-${offer.no}`;
    $("#sProduct").textContent = local(p);
    $("#sSize").textContent = sizeText();
    $("#sArea").textContent = `${(offer.w * offer.d).toFixed(2)} m²`;
    $("#sColor").innerHTML = `<i class="dot" style="--c:${color.hex}"></i>${esc(colorText())}${fabric ? ` <span class="sep">/</span> <i class="dot${fabric.stripe ? " dot--stripe" : ""}" style="--c:${fabric.hex}"></i>${esc(local(fabric))}` : ""}`;
    $("#sDriveRow").hidden = !(p.drives || []).length;
    $("#sDrive").textContent = offer.drive ? local(C.drives[offer.drive]) : "–";
    $("#sExtras").textContent = offer.extras.size ? [...offer.extras].map((x) => local(C.extras[x])).join(", ") : t("noExtras");
    const name = $("#fName").value.trim(), where = $("#fPlace").value.trim();
    $("#sClient").textContent = [name, where].filter(Boolean).join(", ") || "–";
    const now = new Date();
    $("#sDate").textContent = `${now.getDate()} ${t("months")[now.getMonth()]} ${now.getFullYear()}`;

    $("#submitLabel").textContent = waNumber ? t("sendWa") : C.email ? t("sendEmail") : t("copy");
    $("#formFine").textContent = waNumber ? t("fineWa") : C.email ? fill(t("fineEmail"), { email: C.email }) : t("fineNone");
    const alt = [];
    if (waNumber && C.email) alt.push(`<a class="btn btn--line" href="mailto:${esc(C.email)}" data-send="email">${ICON.mail}<span>${esc(t("sendEmail"))}</span></a>`);
    if (viberNumber) alt.push(`<a class="btn btn--line" href="viber://chat?number=%2B${viberNumber}">Viber</a>`);
    alt.push(`<button type="button" class="btn btn--line" id="copyBtn">${ICON.copy}<span>${esc(t("copy"))}</span></button>`);
    if (phones[0]) alt.push(`<a class="btn btn--line" href="${tel(phones[0])}">${ICON.phone}<span>${esc(t("callUs"))}</span></a>`);
    $("#offerAlt").innerHTML = alt.join("");
  }

  $("#offerForm").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-product],button[data-color],button[data-fabric],button[data-drive],button[data-extra]");
    if (!b) return;
    const d = b.dataset;
    $("#sStamp").classList.remove("is-on");
    if (d.product) return selectProduct(d.product);
    if (d.color) offer.color = d.color;
    if (d.fabric) offer.fabric = d.fabric;
    if (d.drive) offer.drive = d.drive;
    if (d.extra) offer.extras.has(d.extra) ? offer.extras.delete(d.extra) : offer.extras.add(d.extra);
    if (d.extra) b.setAttribute("aria-pressed", String(offer.extras.has(d.extra)));
    else $$("button", b.parentElement).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    // colours and light are best seen in 3D, everything else keeps the view
    setView(d.color || d.fabric || (d.extra === "led" && prod().night) ? "3d" : view);
  });
  const unstamp = () => $("#sStamp").classList.remove("is-on");
  $("#dimW").addEventListener("input", (e) => { offer.w = +e.target.value; unstamp(); setView("plan"); });
  $("#dimD").addEventListener("input", (e) => { offer.d = +e.target.value; unstamp(); setView("plan"); });
  ["#fName", "#fPlace"].forEach((id) => $(id).addEventListener("input", () => { unstamp(); renderSheet(); }));
  ["#fPhone", "#fNote"].forEach((id) => $(id).addEventListener("input", unstamp));

  function message() {
    const p = prod();
    const fabric = p.fabric ? C.fabrics.find((x) => x.id === offer.fabric) : null;
    const lines = [
      t("msgHead"), "",
      `${t("msgProduct")}: ${local(p)}`,
      `${t("msgSize")}: ${sizeText()}`,
      `${t("msgArea")}: ${(offer.w * offer.d).toFixed(2)} m²`,
      `${t("msgColor")}: ${colorText()}`
    ];
    if (fabric) lines.push(`${t("msgFabric")}: ${local(fabric)}`);
    if (offer.drive) lines.push(`${t("msgDrive")}: ${local(C.drives[offer.drive])}`);
    if (offer.extras.size) lines.push(`${t("msgExtras")}: ${[...offer.extras].map((x) => local(C.extras[x])).join(", ")}`);
    lines.push("", `${t("msgName")}: ${$("#fName").value.trim()}`, `${t("msgPhone")}: ${$("#fPhone").value.trim()}`);
    const where = $("#fPlace").value.trim(), note = $("#fNote").value.trim();
    if (where) lines.push(`${t("msgPlace")}: ${where}`);
    if (note) lines.push(`${t("msgNote")}: ${note}`);
    lines.push("", `${t("msgRef")} LN-${offer.no}`);
    return lines.join("\n");
  }

  function validate() {
    const err = $("#formError");
    const name = $("#fName"), phone = $("#fPhone");
    let problem = "";
    if (!name.value.trim()) problem = "needName";
    else if (phone.value.replace(/\D/g, "").length < 6) problem = "needPhone";
    name.setAttribute("aria-invalid", String(problem === "needName"));
    phone.setAttribute("aria-invalid", String(problem === "needPhone"));
    err.hidden = !problem;
    err.dataset.key = problem;
    if (problem) {
      err.textContent = t(problem);
      (problem === "needName" ? name : phone).focus();
    }
    return !problem;
  }

  async function copyMessage() {
    try { await navigator.clipboard.writeText(message()); toast(t("copied")); }
    catch {
      const back = document.activeElement;
      const ta = document.createElement("textarea");
      ta.value = message();
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast(t("copied")); } catch { /* nothing more to try */ }
      ta.remove();
      if (back && back.focus) back.focus({ preventScroll: true });
    }
  }

  const mailHref = () => `mailto:${C.email}?subject=${encodeURIComponent(`${local(prod())} · ${sizeText()} · LN-${offer.no}`)}&body=${encodeURIComponent(message())}`;

  $("#offerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (waNumber) window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message())}`, "_blank", "noopener");
    else if (C.email) location.href = mailHref();
    else copyMessage();
    $("#sStamp").classList.add("is-on");
    toast(t("sent"));
  });
  $("#offerAlt").addEventListener("click", (e) => {
    if (e.target.closest("#copyBtn")) { if (validate()) copyMessage(); }
    const mail = e.target.closest("[data-send=email]");
    if (mail) { e.preventDefault(); if (validate()) location.href = mailHref(); }
  });

  /* ======================================================================
     Contact, social, map
     ====================================================================== */
  const socials = Object.entries(C.social || {}).filter(([, url]) => url);
  const socialLinks = socials.map(([k, url]) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${k[0].toUpperCase() + k.slice(1)}">${ICON.social[k] || ""}</a>`).join("");

  function renderContact() {
    const items = [];
    phones.forEach((p, i) => items.push(`<li><span class="contact__k">${ICON.phone}${i ? "" : esc(t("phone"))}</span><a href="${tel(p)}">${esc(nb(p))}</a></li>`));
    if (C.email) items.push(`<li><span class="contact__k">${ICON.mail}${esc(t("email"))}</span><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li>`);
    if (waNumber) items.push(`<li><span class="contact__k">${ICON.wa}WhatsApp</span><a href="https://wa.me/${waNumber}" target="_blank" rel="noopener">+${esc(waNumber)}${ICON.diag}</a></li>`);
    if (place) items.push(`<li><span class="contact__k">${ICON.pin}${esc(t("address"))}</span><span>${esc([place, t("country")].join(", "))}<a class="contact__dir" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}" target="_blank" rel="noopener">${esc(t("directions"))}${ICON.diag}</a></span></li>`);
    if (C.hours) {
      const order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
      // days in a row with the same hours share a line: "E hënë – e premte 08:00–17:00"
      const runs = [];
      order.forEach((k, i) => {
        const h = C.hours[k] ? C.hours[k].join("–") : "", r = runs[runs.length - 1];
        if (r && r.h === h) r.to = i; else runs.push({ h, from: i, to: i });
      });
      const day = (i) => t("days")[(i + 1) % 7];
      const lower = (s) => (lang === "sq" ? s[0].toLowerCase() + s.slice(1) : s);
      const rows = runs.map((r) =>
        `<span>${esc(day(r.from))}${r.to > r.from ? ` – ${esc(lower(day(r.to)))}` : ""}</span><span>${r.h || esc(t("closed"))}</span>`).join("");
      items.push(`<li><span class="contact__k">${ICON.clock}${esc(t("hours"))}</span><span class="contact__hours">${rows}</span></li>`);
    }
    if (socials.length) items.push(`<li><span class="contact__k">${esc(t("follow"))}</span><span class="contact__social">${socialLinks}</span></li>`);
    $("#contactList").innerHTML = items.join("");
    $("#footerSocial").innerHTML = socialLinks;
    const dockCall = $("#dockCall");
    if (phones[0]) dockCall.href = tel(phones[0]);
    else dockCall.hidden = true;
  }

  const map = $("#map");
  if (mapsQuery) {
    const load = () => {
      if (map.dataset.loaded) return;
      map.dataset.loaded = "1";
      map.insertAdjacentHTML("beforeend", `<iframe title="Google Maps · ${esc(place)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(mapsQuery)}&z=13&output=embed"></iframe>`);
    };
    if ("IntersectionObserver" in window) {
      // The map is a whole page of its own: it loads when the scrolling pauses, so it never makes it stutter.
      let rest = 0, close = false;
      const settle = () => { clearTimeout(rest); if (close) rest = setTimeout(() => { load(); mo.disconnect(); removeEventListener("scroll", settle); }, 250); };
      const mo = new IntersectionObserver((es) => { close = es[es.length - 1].isIntersecting; settle(); }, { rootMargin: "400px" });
      mo.observe(map);
      addEventListener("scroll", settle, { passive: true });
    } else load();
  }

  /* ======================================================================
     Finale photo with a gentle parallax
     ====================================================================== */
  const finalePhoto = $(".finale__photo");
  const finaleSrc = (slides[1] || slides[0] || {}).src;
  if (finaleSrc) lazyBg(finalePhoto, fit(finaleSrc));
  function parallax() {
    if (reduceMotion) return;
    const r = finalePhoto.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    finalePhoto.style.transform = `translate3d(0, ${(p * 60).toFixed(1)}px, 0) scale(1.12)`;
  }

  /* ======================================================================
     Small things
     ====================================================================== */
  let toastTimer = 0;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add("is-on"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove("is-on"); setTimeout(() => (el.hidden = true), 300); }, 4200);
  }

  if (finePointer && !reduceMotion) {
    document.addEventListener("pointermove", (e) => {
      const b = e.target.closest?.("[data-magnetic]");
      $$("[data-magnetic].is-pulled").forEach((x) => { if (x !== b) { x.classList.remove("is-pulled"); x.style.transform = ""; } });
      if (!b) return;
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16, dy = (e.clientY - (r.top + r.height / 2)) * 0.26;
      b.classList.add("is-pulled");
      b.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
  }

  $("#year").textContent = String(new Date().getFullYear());
  $("#legalName").textContent = C.name;

  $$(".lang button").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang, true)));

  // The loader lifts as soon as the first hero photo is in (at most 1.2 s), never waiting for the whole page.
  let lifted = false;
  function ready() {
    if (lifted) return;
    lifted = true;
    $("#loader").classList.add("is-done");
  }

  function start() {
    applyLang(lang);
    observe();
    onScroll();
    // Products are drawn by the script, so a link to one (#p-pergola, from the old site's redirects) is scrolled to here.
    if (location.hash.length > 1) {
      let id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* a malformed link: use it as written */ }
      const target = document.getElementById(id);
      if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
    const started = performance.now();
    show(0).then(() => setTimeout(ready, reduceMotion ? 0 : Math.max(0, 350 - (performance.now() - started))));
    setTimeout(ready, 1200);
  }

  // Let the browser paint the hero first and build the rest of the page in the next frame,
  // so slow phones show the headline sooner (Largest Contentful Paint). The loader covers the gap.
  if (document.hidden) start();
  else {
    renderHeroNav();   // small, and it sets the hero's height, so it is in the first paint (no layout shift)
    requestAnimationFrame(() => setTimeout(start, 0));
  }
})();
