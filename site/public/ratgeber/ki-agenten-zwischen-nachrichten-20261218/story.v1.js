(() => {
  "use strict";

  const root = document.documentElement;
  const nav = document.getElementById("corner-nav");
  const skipLink = document.querySelector(".skip-link");
  const motionButton = document.getElementById("motion-toggle");
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const sceneLayers = Array.from(document.querySelectorAll(".scene-plane"));
  for (const layer of sceneLayers) {
    if (layer.complete && layer.naturalWidth > 0) layer.dataset.loaded = "true";
    else layer.addEventListener("load", () => { layer.dataset.loaded = "true"; }, { once: true });
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const query = new URLSearchParams(window.location.search);
  const forcedStatic = query.get("reducedMotion") === "1";
  const screenshotMode = query.get("screenshot") === "1";
  const planeSettings = {
    scene: { x: -0.28, y: 0.14, pointer: 2, scale: 1.015 },
    mid: { x: 0.42, y: -0.21, pointer: 3.5, scale: 1.035 },
    near: { x: 0.70, y: -0.35, pointer: 5, scale: 1.055 },
  };

  root.dataset.js = "on";
  if (screenshotMode) {
    root.dataset.screenshot = "yes";
    document.body.dataset.screenshotReady = "pending";
  }

  let keyboardReveal = false;
  let manuallySetMotion = false;
  let motionOn = false;
  let pointerX = 0;
  let pointerY = 0;
  let rafId = 0;

  const storedMotion = (() => {
    try {
      return window.localStorage.getItem("utildesk-story-motion");
    } catch {
      return null;
    }
  })();

  const initialMotion = forcedStatic || reducedMotion.matches || coarsePointer.matches
    ? false
    : storedMotion === "on"
      ? true
      : storedMotion === "off"
        ? false
        : !reducedMotion.matches;

  function updateChrome() {
    if (!nav) return;
    nav.dataset.visible = "true";
    nav.removeAttribute("inert");
    nav.setAttribute("aria-hidden", "false");
  }

  function motionAllowed() {
    return !forcedStatic && !reducedMotion.matches && !coarsePointer.matches;
  }

  function setMotion(nextValue, { persist = false } = {}) {
    motionOn = Boolean(nextValue) && motionAllowed();
    root.dataset.motion = motionOn ? "on" : "off";

    if (motionButton) {
      motionButton.hidden = !motionAllowed();
      motionButton.setAttribute("aria-pressed", String(motionOn));
      motionButton.textContent = motionOn
        ? motionButton.dataset.labelOn
        : motionButton.dataset.labelOff;
      motionButton.setAttribute(
        "aria-label",
        motionOn ? motionButton.dataset.labelOn : motionButton.dataset.labelOff,
      );
    }

    if (!motionOn) {
      for (const plane of document.querySelectorAll(".scene-plane")) {
        plane.style.removeProperty("--shift-x");
        plane.style.removeProperty("--shift-y");
        plane.style.removeProperty("--pointer-x");
        plane.style.removeProperty("--pointer-y");
        plane.style.willChange = "auto";
      }
    }

    if (persist) {
      manuallySetMotion = true;
      try {
        window.localStorage.setItem("utildesk-story-motion", motionOn ? "on" : "off");
      } catch {
        // The control remains usable when storage is disabled.
      }
    }
    schedule();
  }

  function updateParallax() {
    rafId = 0;
    updateChrome();

    if (!motionOn) return;

    const viewportHeight = Math.max(1, window.innerHeight);
    for (const chapter of chapters) {
      const rect = chapter.getBoundingClientRect();
      const nearViewport = rect.bottom > -viewportHeight * 0.12
        && rect.top < viewportHeight * 1.12;
      const progress = Math.max(0, Math.min(1, (viewportHeight - rect.top) / (viewportHeight + rect.height)));
      const travel = (progress - 0.5) * 2;

      for (const plane of chapter.querySelectorAll(".scene-plane")) {
        const settings = planeSettings[plane.dataset.plane];
        if (!settings) continue;
        plane.style.willChange = nearViewport ? "transform" : "auto";
        if (!nearViewport) continue;
        plane.style.setProperty("--shift-x", `${travel * settings.x}vw`);
        plane.style.setProperty("--shift-y", `${travel * settings.y}vh`);
        plane.style.setProperty("--pointer-x", `${pointerX * settings.pointer}px`);
        plane.style.setProperty("--pointer-y", `${pointerY * settings.pointer}px`);
      }
    }
  }

  function schedule() {
    if (!rafId) rafId = window.requestAnimationFrame(updateParallax);
  }

  motionButton?.addEventListener("click", () => setMotion(!motionOn, { persist: true }));

  skipLink?.addEventListener("focus", () => {
    keyboardReveal = true;
    updateChrome();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && window.scrollY <= 24) {
      keyboardReveal = true;
      updateChrome();
    }
  }, true);

  nav?.addEventListener("focusout", (event) => {
    if (!nav.contains(event.relatedTarget) && window.scrollY <= 24) {
      keyboardReveal = false;
      updateChrome();
    }
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });

  if (finePointer.matches) {
    window.addEventListener("pointermove", (event) => {
      pointerX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      schedule();
    }, { passive: true });
    window.addEventListener("pointerleave", () => {
      pointerX = 0;
      pointerY = 0;
      schedule();
    }, { passive: true });
  }

  const onMotionPreferenceChange = () => {
    if (!motionAllowed()) setMotion(false);
    else if (!manuallySetMotion) setMotion(true);
  };
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", onMotionPreferenceChange);
    coarsePointer.addEventListener("change", onMotionPreferenceChange);
  } else {
    reducedMotion.addListener(onMotionPreferenceChange);
    coarsePointer.addListener(onMotionPreferenceChange);
  }

  window.__QA_STORY__ = {
    chapters: chapters.length,
    layersPerScene: 3,
    motionPreference: reducedMotion.matches ? "reduce" : "no-preference",
    get motionEnabled() { return motionOn; },
  };

  window.__QA_TEXT_BOXES__ = () => Array.from(
    document.querySelectorAll(".chapter-heading h1, .chapter-heading h2, .chapter-copy p, .chapter-copy a, .nav-control"),
  ).filter((node) => {
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  }).map((node) => {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    return {
      label: node.textContent.trim().slice(0, 90),
      color: style.color,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      x0: Math.round(rect.left),
      y0: Math.round(rect.top),
      x1: Math.round(rect.right),
      y1: Math.round(rect.bottom),
    };
  });

  window.__QA_LAYERS__ = () => Array.from(document.querySelectorAll(".chapter")).map((chapter) => ({
    chapter: chapter.dataset.chapter,
    planes: Array.from(chapter.querySelectorAll(".scene-plane")).map((plane) => ({
      plane: plane.dataset.plane,
      src: plane.currentSrc || plane.src,
      loaded: plane.complete && plane.naturalWidth > 0,
      width: plane.naturalWidth,
      height: plane.naturalHeight,
    })),
  }));

  setMotion(initialMotion);
  updateChrome();

  if (query.has("p")) {
    const requested = Number(query.get("p"));
    if (Number.isFinite(requested)) {
      window.requestAnimationFrame(() => {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo(0, Math.max(0, Math.min(1, requested)) * maxScroll);
        schedule();
      });
    }
  }

  if (screenshotMode) {
    const images = Array.from(document.querySelectorAll("img"));
    for (const image of images) image.loading = "eager";

    Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      ...images.map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        });
      }),
    ]).then(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      .then(() => {
        document.body.id = "screenshot-ready";
        document.body.dataset.screenshotReady = "yes";
        document.documentElement.dataset.screenshotReady = "yes";
      });
  }
})();
