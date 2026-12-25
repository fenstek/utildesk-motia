import assert from "node:assert/strict";
import test from "node:test";
import { createInventoryMotionController } from "../../src/scripts/inventoryMotion.js";

function makeHarness({ reducedMotion = false, focusWithinGrid = false } = {}) {
  const listeners = new Map();
  const timers = new Map();
  const animations = [];
  const calls = { set: [], killed: 0 };
  let nextTimerId = 0;
  let cards = [];
  let view = "list";
  const grid = {
    querySelectorAll() { return cards; },
    classList: {
      contains(className) { return className === "inv-view-setzkasten" && view === "tiles"; },
    },
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name) { listeners.delete(name); },
  };
  const animator = {
    set(targets, options) { calls.set.push({ targets, options }); },
    fromTo(targets, from, to) {
      const animation = { targets, from, to, killed: false, kill() { this.killed = true; calls.killed += 1; } };
      animations.push(animation);
      return animation;
    },
  };
  const controller = createInventoryMotionController({
    grid,
    animator,
    isReducedMotion: () => reducedMotion,
    hasGridFocus: () => focusWithinGrid,
    schedule(callback, delay) {
      const id = ++nextTimerId;
      timers.set(id, { callback, delay });
      return id;
    },
    cancel(id) { timers.delete(id); },
  });

  return {
    animations,
    calls,
    controller,
    grid,
    setCards(slugs) { cards = slugs.map((slug) => ({ dataset: { slug }, getAttribute: () => `/tools/${slug}/` })); },
    setView(nextView) { view = nextView; },
    render(reason) { listeners.get("utildesk:inventory-rendered")({ detail: { reason } }); },
    runTimers() {
      const pending = Array.from(timers.values());
      timers.clear();
      pending.forEach(({ callback }) => callback());
      return pending.map(({ delay }) => delay);
    },
    timerCount() { return timers.size; },
  };
}

test("animates changed results after search settles and caps the stagger to eight cards", () => {
  const harness = makeHarness();
  harness.setCards(["a", "b"]);
  harness.render("search");
  assert.equal(harness.animations.length, 0);
  assert.equal(harness.timerCount(), 1);
  assert.deepEqual(harness.runTimers(), [160]);
  assert.equal(harness.animations[0].targets.length, 2);
  assert.equal(harness.animations[0].to.duration, 0.28);
  assert.equal(harness.animations[0].to.stagger, 0.009);

  harness.setCards(Array.from({ length: 20 }, (_, index) => `tool-${index}`));
  harness.render("filter");
  assert.equal(harness.animations[1].targets.length, 8);
});

test("view changes animate even when the visible result set stays the same", () => {
  const harness = makeHarness();
  harness.setCards(["a"]);
  harness.setView("tiles");
  harness.render("view");
  assert.equal(harness.animations.length, 1);
});

test("repeated search updates replace the pending animation and cancel overlapping motion", () => {
  const harness = makeHarness();
  harness.setCards(["a"]);
  harness.render("filter");
  harness.setCards(["b"]);
  harness.render("search");
  harness.setCards(["c"]);
  harness.render("search");
  assert.equal(harness.calls.killed, 1);
  assert.equal(harness.timerCount(), 1);
  harness.runTimers();
  assert.equal(harness.animations.length, 2);
  assert.equal(harness.animations[1].targets[0].dataset.slug, "c");
});

test("respects reduced motion and skips animation while focus is inside the inventory", () => {
  const reduced = makeHarness({ reducedMotion: true });
  reduced.setCards(["a"]);
  reduced.render("filter");
  assert.equal(reduced.animations.length, 0);

  const focused = makeHarness({ focusWithinGrid: true });
  focused.setCards(["a"]);
  focused.render("filter");
  assert.equal(focused.animations.length, 0);
});

test("initial layout and resize updates do not animate", () => {
  const harness = makeHarness();
  harness.setCards(["a"]);
  harness.render("initial");
  harness.render("resize");
  assert.equal(harness.animations.length, 0);
});
