(() => {
  const roots = document.querySelectorAll("[data-obsidian-note-graph]");

  roots.forEach((root) => {
    const nodes = [...root.querySelectorAll("[data-obsidian-graph-node]")];
    const edges = [...root.querySelectorAll("[data-edge-from][data-edge-to]")];
    const selection = root.querySelector("[data-graph-selection]");
    const title = root.querySelector("[data-graph-note-title]");
    if (!nodes.length || !selection || !title) return;

    let hovered = null;
    let focused = null;
    let pinned = null;

    const findNode = (target) => target instanceof Element
      ? target.closest("[data-obsidian-graph-node]")
      : null;

    const render = () => {
      const active = pinned || hovered || focused;
      if (active) root.dataset.activeNode = active.dataset.noteId;
      else delete root.dataset.activeNode;

      const neighbors = new Set();
      edges.forEach((edge) => {
        const from = edge.dataset.edgeFrom;
        const to = edge.dataset.edgeTo;
        const connected = Boolean(active && (from === active.dataset.noteId || to === active.dataset.noteId));
        edge.classList.toggle("is-active", connected);
        if (connected) neighbors.add(from === active.dataset.noteId ? to : from);
      });

      nodes.forEach((node) => {
        const isActive = node === active;
        node.classList.toggle("is-active", isActive);
        node.classList.toggle("is-neighbor", !isActive && neighbors.has(node.dataset.noteId));
        node.setAttribute("aria-pressed", node === pinned ? "true" : "false");
      });

      selection.hidden = !active;
      title.textContent = active?.dataset.noteTitle || "";
    };

    const togglePinned = (node) => {
      pinned = pinned === node ? null : node;
      if (!pinned) hovered = null;
      render();
    };

    const directionalNeighbor = (current, key) => {
      const originX = Number(current.dataset.x);
      const originY = Number(current.dataset.y);
      const direction = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[key];
      const [axisX, axisY] = direction;
      const candidates = nodes
        .filter((node) => node !== current)
        .map((node) => {
          const dx = Number(node.dataset.x) - originX;
          const dy = Number(node.dataset.y) - originY;
          const forward = dx * axisX + dy * axisY;
          if (forward <= 0) return null;
          const sideways = Math.abs(dx * axisY - dy * axisX);
          return { node, score: forward + sideways * 1.7 };
        })
        .filter(Boolean)
        .sort((a, b) => a.score - b.score);
      return candidates[0]?.node || nodes[(nodes.indexOf(current) + 1) % nodes.length];
    };

    root.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const next = findNode(event.target);
      if (next === hovered) return;
      hovered = next;
      render();
    }, { passive: true });

    root.addEventListener("pointerleave", () => {
      hovered = null;
      render();
    }, { passive: true });

    root.addEventListener("focusin", (event) => {
      focused = findNode(event.target);
      if (focused) {
        nodes.forEach((node) => { node.tabIndex = node === focused ? 0 : -1; });
      }
      render();
    });

    root.addEventListener("focusout", () => {
      queueMicrotask(() => {
        focused = findNode(document.activeElement);
        render();
      });
    });

    root.addEventListener("keydown", (event) => {
      const current = findNode(event.target);
      if (!current) return;

      if (event.key === "Escape") {
        pinned = null;
        hovered = null;
        current.blur();
        render();
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        togglePinned(current);
        return;
      }

      if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        directionalNeighbor(current, event.key)?.focus();
      }
    });

    root.addEventListener("click", (event) => {
      const node = findNode(event.target);
      if (node) {
        if (event.detail > 0) togglePinned(node);
        return;
      }

      pinned = null;
      hovered = null;
      findNode(document.activeElement)?.blur();
      render();
    });

    document.addEventListener("pointerdown", (event) => {
      if (root.contains(event.target)) return;
      pinned = null;
      hovered = null;
      findNode(document.activeElement)?.blur();
      render();
    }, { passive: true });
  });
})();
