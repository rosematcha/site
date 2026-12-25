import { useEffect, useRef, type ReactNode } from "react";

import { bindRail } from "../lib/rail";

import { Icon } from "./Icon";

interface RailProps {
  label: string;
  className?: string;
  prevLabel?: string;
  nextLabel?: string;
  children: ReactNode;
}

export function Rail({ label, className = "", prevLabel, nextLabel, children }: RailProps) {
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = railRef.current;
    if (!el) {
      return undefined;
    }
    return bindRail(el);
  }, []);

  return (
    <div className={`rail-box ${className}`.trim()}>
      <div ref={railRef} aria-label={label} className="rail" role="group" tabIndex={0}>
        {children}
      </div>
      <button
        hidden
        aria-label={prevLabel ?? `Earlier in ${label}`}
        className="rail-step"
        data-way="-1"
        type="button"
      >
        <Icon name="back" />
      </button>
      <button
        hidden
        aria-label={nextLabel ?? `More of ${label}`}
        className="rail-step"
        data-way="1"
        type="button"
      >
        <Icon name="next" />
      </button>
    </div>
  );
}
