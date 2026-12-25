const ARRIVE = "cubic-bezier(0.2, 0.7, 0.3, 1)";
const SLIDE_MS = 240;
const LIFT_MS = 160;

export function reducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function keyed(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>("[data-key]")];
}

export function capturePositions(container: HTMLElement): Map<string, DOMRect> {
  const positions = new Map<string, DOMRect>();
  for (const el of keyed(container)) {
    const { key } = el.dataset;
    if (key) {
      positions.set(key, el.getBoundingClientRect());
    }
  }
  return positions;
}

export function animateFromPositions(container: HTMLElement, before: Map<string, DOMRect>): void {
  if (reducedMotion() || before.size === 0) {
    return;
  }
  for (const el of keyed(container)) {
    if (typeof el.animate !== "function") {
      continue;
    }
    const { key } = el.dataset;
    if (!key) {
      continue;
    }
    if (typeof el.getAnimations === "function") {
      for (const anim of el.getAnimations()) {
        if (anim.id === "slide") {
          anim.cancel();
        }
      }
    }
    const from = before.get(key);
    const to = el.getBoundingClientRect();
    if (!from) {
      el.animate(
        [
          { transform: "translateY(6px)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: LIFT_MS, easing: ARRIVE, id: "slide" }
      );
    } else if (from.left !== to.left || from.top !== to.top) {
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      el.animate(
        [{ transform: `translate(${String(dx)}px, ${String(dy)}px)` }, { transform: "none" }],
        { duration: SLIDE_MS, easing: ARRIVE, id: "slide" }
      );
    }
  }
}
