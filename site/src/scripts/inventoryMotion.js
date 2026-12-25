import { gsap } from "gsap";

const MAX_ANIMATED_CARDS = 8;
const SEARCH_SETTLE_MS = 160;
const CARD_DURATION_SECONDS = 0.28;
const CARD_STAGGER_SECONDS = 0.009;
const CLEAR_ANIMATED_PROPERTIES = { clearProps: "opacity,transform,visibility" };

export function createInventoryMotionController({
  grid,
  animator,
  isReducedMotion = () => false,
  hasGridFocus = () => false,
  schedule = globalThis.setTimeout,
  cancel = globalThis.clearTimeout,
}) {
  let previousCards = readCards();
  let previousView = readView();
  let pendingTimer = null;
  let activeAnimation = null;
  let activeCards = [];

  function readCards() {
    return Array.from(grid.querySelectorAll(".tool-card"));
  }

  function readView() {
    return grid.classList.contains("inv-view-setzkasten") ? "tiles" : "list";
  }

  function signature(cards) {
    return cards.map((card) => card.dataset.slug || card.getAttribute("href") || "").join("\u001f");
  }

  function stopAnimation() {
    if (pendingTimer !== null) {
      cancel(pendingTimer);
      pendingTimer = null;
    }
    if (activeAnimation) {
      activeAnimation.kill();
      activeAnimation = null;
    }
    if (activeCards.length) animator.set(activeCards, CLEAR_ANIMATED_PROPERTIES);
    activeCards = [];
  }

  function animate(cards) {
    if (isReducedMotion() || hasGridFocus()) return;
    const targets = cards.slice(0, MAX_ANIMATED_CARDS);
    if (!targets.length) return;

    stopAnimation();
    activeCards = targets;
    activeAnimation = animator.fromTo(
      targets,
      { autoAlpha: 0.72, y: 5 },
      {
        autoAlpha: 1,
        y: 0,
        duration: CARD_DURATION_SECONDS,
        ease: "power1.out",
        stagger: CARD_STAGGER_SECONDS,
        overwrite: "auto",
        onComplete() {
          animator.set(targets, CLEAR_ANIMATED_PROPERTIES);
          activeAnimation = null;
          activeCards = [];
        },
      },
    );
  }

  function onInventoryRendered(event) {
    const cards = readCards();
    const view = readView();
    const cardsChanged = signature(cards) !== signature(previousCards);
    const viewChanged = view !== previousView;
    previousCards = cards;
    previousView = view;

    const reason = event.detail?.reason;
    if (reason === "initial" || reason === "resize") {
      stopAnimation();
      return;
    }
    if (!cardsChanged && !(reason === "view" && viewChanged)) return;

    stopAnimation();
    if (isReducedMotion() || hasGridFocus()) return;

    const delay = reason === "search" ? SEARCH_SETTLE_MS : 0;
    if (delay === 0) {
      animate(cards);
      return;
    }

    pendingTimer = schedule(() => {
      pendingTimer = null;
      animate(readCards());
    }, delay);
  }

  grid.addEventListener("utildesk:inventory-rendered", onInventoryRendered);
  return {
    destroy() {
      stopAnimation();
      grid.removeEventListener("utildesk:inventory-rendered", onInventoryRendered);
    },
  };
}

if (typeof document !== "undefined") {
  const grid = document.querySelector("#tools-grid");
  if (grid) {
    createInventoryMotionController({
      grid,
      animator: gsap,
      isReducedMotion: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      hasGridFocus: () => grid.contains(document.activeElement),
    });
  }
}
