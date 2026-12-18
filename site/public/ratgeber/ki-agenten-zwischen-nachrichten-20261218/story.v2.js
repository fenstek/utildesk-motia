(() => {
  "use strict";

  const root = document.documentElement;
  const nav = document.getElementById("corner-nav");
  const motionButton = document.getElementById("motion-toggle");
  const compactNav = window.matchMedia("(max-width:560px)");
  const responsiveLabels = Array.from(nav?.querySelectorAll("[data-label-desktop][data-label-compact]") ?? []);
  const chapters = Array.from(document.querySelectorAll(".chapter"));
  const layers = Array.from(document.querySelectorAll(".scene-plane"));
  const progressBar = document.querySelector(".story-progress");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  const query = new URLSearchParams(window.location.search);
  const forcedStatic = query.get("reducedMotion") === "1";
  const screenshotMode = query.get("screenshot") === "1";
  const settings = {
    scene: { x: -7, y: 4, pointer: 1.4 },
    mid: { x: 12, y: -7, pointer: 2.8 },
    near: { x: 19, y: -11, pointer: 4.1 },
  };

  root.dataset.js = "on";
  if (screenshotMode) {
    root.dataset.screenshot = "yes";
    document.body.dataset.screenshotReady = "pending";
  }

  let motionOn = false;
  let manuallySetMotion = false;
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

  const initialMotion = forcedStatic || reducedMotion.matches
    ? false
    : storedMotion === "off"
      ? false
      : true;

  function updateChrome() {
    if (!nav) return;
    nav.dataset.visible = "true";
    nav.removeAttribute("inert");
    nav.setAttribute("aria-hidden", "false");
  }

  function updateNavigationLabels() {
    for (const item of responsiveLabels) {
      item.textContent = compactNav.matches ? item.dataset.labelCompact : item.dataset.labelDesktop;
    }
  }

  function setMotion(nextValue, persist) {
    const shouldPersist = Boolean(persist);
    updateNavigationLabels();
    motionOn = Boolean(nextValue) && !forcedStatic && !reducedMotion.matches;
    root.dataset.motion = motionOn ? "on" : "off";

    if (motionButton) {
      motionButton.hidden = forcedStatic || reducedMotion.matches;
      motionButton.setAttribute("aria-pressed", String(motionOn));
      motionButton.textContent = compactNav.matches
        ? motionButton.dataset.labelCompact
        : motionOn
          ? motionButton.dataset.labelOn
          : motionButton.dataset.labelOff;
      motionButton.setAttribute(
        "aria-label",
        motionOn ? motionButton.dataset.labelOn : motionButton.dataset.labelOff,
      );
    }

    if (!motionOn) {
      for (const layer of layers) {
        layer.style.removeProperty("--shift-x");
        layer.style.removeProperty("--shift-y");
        layer.style.removeProperty("--pointer-x");
        layer.style.removeProperty("--pointer-y");
        layer.style.willChange = "auto";
      }
    }

    if (shouldPersist) {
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

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const storyProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (progressBar) root.style.setProperty("--story-progress", storyProgress.toFixed(4));

    if (!motionOn) return;

    const viewportHeight = Math.max(1, window.innerHeight);
    for (const chapter of chapters) {
      const rect = chapter.getBoundingClientRect();
      const nearViewport = rect.bottom > -viewportHeight * 0.15
        && rect.top < viewportHeight * 1.15;
      const progress = Math.max(0, Math.min(1, (viewportHeight - rect.top) / (viewportHeight + rect.height)));
      const travel = (progress - 0.5) * 2;

      for (const layer of chapter.querySelectorAll(".scene-plane")) {
        const setting = settings[layer.dataset.plane];
        if (!setting) continue;
        layer.style.willChange = nearViewport ? "transform" : "auto";
        if (!nearViewport) continue;
        layer.style.setProperty("--shift-x", (travel * setting.x).toFixed(2) + "px");
        layer.style.setProperty("--shift-y", (travel * setting.y).toFixed(2) + "px");
        layer.style.setProperty("--pointer-x", (pointerX * setting.pointer).toFixed(2) + "px");
        layer.style.setProperty("--pointer-y", (pointerY * setting.pointer).toFixed(2) + "px");
      }
    }
  }

  function schedule() {
    if (!rafId) rafId = window.requestAnimationFrame(updateParallax);
  }

  motionButton?.addEventListener("click", () => setMotion(!motionOn, true));

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", () => {
    updateNavigationLabels();
    if (motionButton) {
      motionButton.textContent = compactNav.matches
        ? motionButton.dataset.labelCompact
        : motionOn
          ? motionButton.dataset.labelOn
          : motionButton.dataset.labelOff;
    }
    schedule();
  }, { passive: true });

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
    if (reducedMotion.matches) setMotion(false, false);
    else if (!manuallySetMotion) setMotion(true, false);
  };
  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", onMotionPreferenceChange);
  } else {
    reducedMotion.addListener(onMotionPreferenceChange);
  }

  window.__QA_STORY__ = {
    chapters: chapters.length,
    layersPerScene: 3,
    motionPreference: reducedMotion.matches ? "reduce" : "no-preference",
    get motionEnabled() { return motionOn; },
  };

  window.__QA_LAYERS__ = () => chapters.map((chapter) => ({
    chapter: chapter.dataset.chapter,
    planes: Array.from(chapter.querySelectorAll(".scene-plane")).map((layer) => ({
      plane: layer.dataset.plane,
      src: layer.currentSrc || layer.src,
      loaded: layer.complete && layer.naturalWidth > 0,
      width: layer.naturalWidth,
      height: layer.naturalHeight,
    })),
  }));

  window.__QA_TEXT_BOXES__ = () => Array.from(
    document.querySelectorAll(".chapter-heading h1, .chapter-heading h2, .chapter-copy p, .chapter-copy a, .nav-control"),
  ).filter((node) => {
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  }).map((node) => {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    return {
      color: style.color,
      fontSize: style.fontSize,
      x0: Math.round(rect.left),
      y0: Math.round(rect.top),
      x1: Math.round(rect.right),
      y1: Math.round(rect.bottom),
    };
  });

  setMotion(initialMotion, false);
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
        root.dataset.screenshotReady = "yes";
      });
  }
})();
