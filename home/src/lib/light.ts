import { reducedMotion } from "./motion";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function bindLight(): () => void {
  const root = document.documentElement;
  const at = { x: 0.72, y: 0.1 };
  const to = { ...at };
  let raf = 0;

  const draw = () => {
    root.style.setProperty("--lx", `${(at.x * 100).toFixed(2)}%`);
    root.style.setProperty("--ly", `${(at.y * 100).toFixed(2)}%`);
    root.style.setProperty("--sx", `${((0.5 - at.x) * 26).toFixed(1)}px`);
    root.style.setProperty("--sy", `${(6 + (0.6 - at.y) * 14).toFixed(1)}px`);
  };

  const frame = () => {
    at.x += (to.x - at.x) * 0.09;
    at.y += (to.y - at.y) * 0.09;
    draw();
    raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.002 ? requestAnimationFrame(frame) : 0;
  };

  const aim = (x: number, y: number) => {
    if (reducedMotion() || root.dataset.sheen !== "on") {
      return;
    }
    to.x = clamp(x);
    to.y = clamp(y);
    if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  };

  const read = () => {
    let on = false;
    try {
      on = localStorage.getItem("light") === "on";
    } catch {
      on = false;
    }
    root.dataset.sheen = on ? "on" : "off";
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      aim(event.clientX / window.innerWidth, event.clientY / window.innerHeight);
    }
  };

  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.gamma !== null && event.beta !== null) {
      aim(0.5 + event.gamma / 50, (event.beta - 20) / 60);
    }
  };

  read();
  draw();
  window.addEventListener("storage", read);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("deviceorientation", onOrientation);

  return () => {
    if (raf) {
      cancelAnimationFrame(raf);
    }
    window.removeEventListener("storage", read);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("deviceorientation", onOrientation);
  };
}
