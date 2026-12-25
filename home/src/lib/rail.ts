// A strip of pictures that goes round on its own, slowly, each at its own drifting pace.
// Hover, focus or a finger stops it; it can be dragged and flung, stepped with its arrows or arrow keys.
import { reducedMotion } from "./motion";

const PACES = [15, 23, 12, 19, 27, 14, 21];
const SWELL = 0.45;
const PERIODS = [3100, 4300, 3700, 5200, 2900];
const DRAG_START = 5;
const FRICTION = 0.95;
const STEP_MS = 460;
const REST_MS = 2200;
const SETTLE_MS = 260;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const easeOut = (t: number) => 1 - (1 - t) ** 4;

interface StepAnim {
  from: number;
  to: number;
  start: number;
}

interface DragState {
  x: number;
  lastX: number;
  at: number;
  t: number;
  v: number;
  moved: boolean;
  touch: boolean;
}

const awake = new Set<Strip>();
let last = 0;

function tick(now: number) {
  const dt = Math.min(now - last, 50);
  last = now;
  for (const strip of awake) {
    if (!strip.advance(dt, now)) {
      awake.delete(strip);
    }
  }
  if (awake.size > 0) {
    requestAnimationFrame(tick);
  }
}

function wake(strip: Strip) {
  if (awake.size === 0) {
    last = performance.now();
    requestAnimationFrame(tick);
  }
  awake.add(strip);
}

let made = 0;

class Strip {
  rail: HTMLElement;
  track: HTMLDivElement;
  items: HTMLElement[];
  key: number;
  speed: number;
  period: number;
  at = 0;
  pace = 0;
  fling = 0;
  step: StepAnim | null = null;
  holds = new Set<string>();
  span = 0;
  width = 0;
  loops = false;
  resting = 0;

  constructor(rail: HTMLElement) {
    this.rail = rail;
    this.key = made++;
    this.speed = (PACES[this.key % PACES.length] ?? 15) / 1000;
    this.period = PERIODS[this.key % PERIODS.length] ?? 3100;
    this.track = document.createElement("div");
    this.track.className = "rail-track";
    this.items = [...rail.children].filter((el): el is HTMLElement => el instanceof HTMLElement);
    this.track.append(...this.items);
    rail.append(this.track);
  }

  measure() {
    const width = this.rail.clientWidth;
    const first = this.items[0];
    const end = this.items[this.items.length - 1];
    if (!width || !first || !end) {
      return;
    }
    const gap = parseFloat(getComputedStyle(this.track).columnGap) || 0;
    const length = end.offsetLeft + end.offsetWidth - first.offsetLeft;
    this.span = length + gap;
    this.width = width;
    this.loops = length > width + 1;
    this.copy(this.loops ? Math.ceil(width / this.span) : 0);
    const parent = this.rail.parentElement;
    if (parent) {
      for (const arrow of parent.querySelectorAll<HTMLButtonElement>(".rail-step")) {
        arrow.hidden = !this.loops;
      }
    }
    this.draw();
    wake(this);
  }

  copy(rounds: number) {
    if (this.items.length === 0) {
      return;
    }
    const have = this.track.children.length / this.items.length - 1;
    for (let i = have; i < rounds; i += 1) {
      const clones = this.items.map(item => {
        const twin = item.cloneNode(true) as HTMLElement;
        twin.setAttribute("aria-hidden", "true");
        twin.tabIndex = -1;
        return twin;
      });
      this.track.append(...clones);
    }
    while (this.track.children.length > this.items.length * (rounds + 1)) {
      this.track.lastElementChild?.remove();
    }
  }

  draw() {
    this.track.style.transform = this.loops
      ? `translate3d(${String(-mod(this.at, this.span))}px, 0, 0)`
      : "";
  }

  advance(dt: number, now: number): boolean {
    if (!this.loops || this.holds.has("off") || this.holds.has("drag")) {
      return false;
    }
    if (this.step) {
      this.takeStep(now);
    } else if (Math.abs(this.fling) > 0.02) {
      this.coast(dt);
    } else if (!this.drift(dt, now)) {
      return false;
    }
    this.draw();
    return true;
  }

  takeStep(now: number) {
    if (!this.step) {
      return;
    }
    const { from, to, start } = this.step;
    const t = Math.min(Math.max(now - start, 0) / STEP_MS, 1);
    this.at = from + (to - from) * easeOut(t);
    if (t === 1) {
      this.step = null;
    }
  }

  coast(dt: number) {
    this.at -= this.fling * dt;
    this.fling *= FRICTION ** (dt / 16);
  }

  drift(dt: number, now: number): boolean {
    const goal = this.holds.size > 0 || reducedMotion() ? 0 : 1;
    this.pace += (goal - this.pace) * (1 - Math.exp(-dt / SETTLE_MS));
    this.at += this.pace * this.speed * (1 + SWELL * Math.sin(now / this.period + this.key)) * dt;
    return goal === 1 || this.pace > 0.01;
  }

  hold(why: string, on: boolean) {
    if (on) {
      this.holds.add(why);
    } else {
      this.holds.delete(why);
    }
    wake(this);
  }

  rest() {
    this.hold("rest", true);
    window.clearTimeout(this.resting);
    this.resting = window.setTimeout(() => {
      this.hold("rest", false);
    }, REST_MS);
  }

  go(way: number) {
    const first = this.items[0];
    if (!this.loops || !first) {
      return;
    }
    const from = this.step?.to ?? this.at;
    const base = mod(from, this.span);
    const spots = [-1, 0, 1, 2].flatMap(round =>
      this.items.map(item => {
        const left = item.offsetLeft - first.offsetLeft + round * this.span;
        return [left, left + item.offsetWidth] as const;
      })
    );
    const prevSpot = [...spots].reverse().find(([left]) => left < base - 2);
    const cut =
      way > 0
        ? (spots.find(([left, right]) => right > base + this.width + 2 && left > base + 2)?.[0] ??
          base + 40)
        : Math.min((prevSpot?.[1] ?? base) - this.width, base - 40);
    this.moveTo(from + cut - base);
  }

  reveal(item: HTMLElement) {
    const first = this.items[0];
    if (!first) {
      return;
    }
    const left = item.offsetLeft - first.offsetLeft;
    const base = mod(this.at, this.span);
    const [near] = [left, left + this.span].sort((a, b) => Math.abs(a - base) - Math.abs(b - base));
    if (
      near !== undefined &&
      (near !== left || near < base || near + item.offsetWidth > base + this.width)
    ) {
      this.moveTo(this.at + near - base);
    }
  }

  moveTo(to: number) {
    this.fling = 0;
    if (reducedMotion()) {
      this.at = to;
      this.draw();
      return;
    }
    this.step = { from: this.at, to, start: performance.now() };
    wake(this);
  }

  destroy() {
    awake.delete(this);
    window.clearTimeout(this.resting);
    this.rail.append(...this.items);
    this.track.remove();
  }
}

function bindDrag(strip: Strip): () => void {
  const { rail } = strip;
  let drag: DragState | null = null;

  const move = (event: PointerEvent) => {
    if (!drag) {
      return;
    }
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < DRAG_START) {
      return;
    }
    drag.moved = true;
    rail.classList.add("is-dragging");
    strip.at = drag.at - dx;
    strip.draw();
    const dt = event.timeStamp - drag.t;
    if (dt > 0) {
      drag.v = 0.7 * ((event.clientX - drag.lastX) / dt) + 0.3 * drag.v;
    }
    drag.lastX = event.clientX;
    drag.t = event.timeStamp;
  };

  const release = (event: PointerEvent) => {
    if (!drag) {
      return;
    }
    const { moved, v, t, touch } = drag;
    drag = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    rail.classList.remove("is-dragging");
    rail.dataset.dragged = String(moved);
    const flung =
      event.type === "pointerup" && moved && event.timeStamp - t < 80 && !reducedMotion();
    strip.fling = flung ? v : 0;
    if (touch) {
      strip.rest();
    }
    strip.hold("drag", false);
  };

  const onDown = (event: PointerEvent) => {
    if (drag || event.button !== 0 || !strip.loops) {
      return;
    }
    strip.step = null;
    strip.fling = 0;
    strip.pace = 0;
    strip.hold("drag", true);
    drag = {
      x: event.clientX,
      lastX: event.clientX,
      at: strip.at,
      t: event.timeStamp,
      v: 0,
      moved: false,
      touch: event.pointerType !== "mouse",
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
  };

  const onClick = (event: MouseEvent) => {
    if (rail.dataset.dragged === "true") {
      event.preventDefault();
    }
    rail.dataset.dragged = "false";
  };

  const onDragStart = (event: DragEvent) => {
    event.preventDefault();
  };

  const onWheel = (event: WheelEvent) => {
    if (!strip.loops || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
      return;
    }
    event.preventDefault();
    strip.step = null;
    strip.at += event.deltaX;
    strip.draw();
  };

  rail.addEventListener("pointerdown", onDown);
  rail.addEventListener("click", onClick, true);
  rail.addEventListener("dragstart", onDragStart);
  rail.addEventListener("wheel", onWheel, { passive: false });

  return () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    rail.removeEventListener("pointerdown", onDown);
    rail.removeEventListener("click", onClick, true);
    rail.removeEventListener("dragstart", onDragStart);
    rail.removeEventListener("wheel", onWheel);
  };
}

function bindHolds(strip: Strip): () => void {
  const box = strip.rail.parentElement;
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      strip.hold("hover", true);
    }
  };
  const onLeave = () => {
    strip.hold("hover", false);
  };
  const onFocusIn = (event: FocusEvent) => {
    const { target } = event;
    if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) {
      return;
    }
    strip.hold("focus", true);
    if (strip.loops && strip.items.includes(target)) {
      strip.reveal(target);
    }
  };
  const onFocusOut = () => {
    strip.hold("focus", false);
  };

  box?.addEventListener("pointerenter", onEnter);
  box?.addEventListener("pointerleave", onLeave);
  box?.addEventListener("focusin", onFocusIn);
  box?.addEventListener("focusout", onFocusOut);

  let io: IntersectionObserver | undefined;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(([entry]) => {
      if (entry) {
        strip.hold("off", !entry.isIntersecting);
      }
    });
    io.observe(strip.rail);
  }

  return () => {
    box?.removeEventListener("pointerenter", onEnter);
    box?.removeEventListener("pointerleave", onLeave);
    box?.removeEventListener("focusin", onFocusIn);
    box?.removeEventListener("focusout", onFocusOut);
    io?.disconnect();
  };
}

function bindSteps(strip: Strip): () => void {
  const arrows = [
    ...(strip.rail.parentElement?.querySelectorAll<HTMLButtonElement>(".rail-step") ?? []),
  ];
  const handlers = arrows.map(arrow => {
    const fn = () => {
      strip.go(Number(arrow.dataset.way));
    };
    arrow.addEventListener("click", fn);
    return [arrow, fn] as const;
  });

  const onKeyDown = (event: KeyboardEvent) => {
    let way = 0;
    if (event.key === "ArrowLeft") {
      way = -1;
    } else if (event.key === "ArrowRight") {
      way = 1;
    }
    if (!way) {
      return;
    }
    event.preventDefault();
    const { items } = strip;
    const on = event.target instanceof HTMLElement ? items.indexOf(event.target) : -1;
    if (on < 0) {
      strip.go(way);
    } else {
      items[(on + way + items.length) % items.length]?.focus({ preventScroll: true });
    }
  };

  strip.rail.addEventListener("keydown", onKeyDown);

  return () => {
    for (const [arrow, fn] of handlers) {
      arrow.removeEventListener("click", fn);
    }
    strip.rail.removeEventListener("keydown", onKeyDown);
  };
}

export function bindRail(rail: HTMLElement): () => void {
  const strip = new Strip(rail);
  const offDrag = bindDrag(strip);
  const offHolds = bindHolds(strip);
  const offSteps = bindSteps(strip);
  let ro: ResizeObserver | undefined;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => {
      strip.measure();
    });
    ro.observe(rail);
  }
  return () => {
    ro?.disconnect();
    offDrag();
    offHolds();
    offSteps();
    strip.destroy();
  };
}
