import { useEffect, useRef } from "react";

import { useLocation } from "react-router-dom";

export function useRouteFocus() {
  const { pathname, hash } = useLocation();
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ block: hash === "#main" ? "start" : "center" });
        target.focus({ preventScroll: true });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    const main = document.getElementById("main");
    main?.focus({ preventScroll: true });
  }, [pathname, hash]);
}
