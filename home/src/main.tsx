import { StrictMode } from "react";

import "@rosematcha/design/tokens.css";
import "@rosematcha/design/fonts/personal.css";
import "@rosematcha/design/base.css";
import "@rosematcha/design/shell.css";
import "@rosematcha/design/button.css";
import "@rosematcha/design/tabs.css";
import "@rosematcha/design/fold.css";
import "@rosematcha/design/dialog.css";
import "@rosematcha/design/motion.css";

import { BrowserRouter } from "react-router-dom";

import { createRoot, hydrateRoot } from "react-dom/client";

import "./styles/base.css";
import "./styles/motion.css";
import "./styles/strips.css";
import "./styles/home.css";
import "./styles/work.css";
import "./styles/project.css";
import "./styles/set.css";
import "./styles/resume.css";
import "./styles/guestbook.css";
import "./styles/not-found.css";
import App, { type Pages } from "./App";
import { lazyPage } from "./site/lazyPage";

const chunks = {
  Home: lazyPage(() => import("./pages/HomePage")),
  Projects: lazyPage(() => import("./pages/ProjectsPage")),
  Project: lazyPage(() => import("./pages/ProjectPage")),
  Resume: lazyPage(() => import("./pages/ResumePage")),
  Photos: lazyPage(() => import("./pages/PhotosPage")),
  Set: lazyPage(() => import("./pages/SetPage")),
  Guestbook: lazyPage(() => import("./pages/GuestbookPage")),
  NotFound: lazyPage(() => import("./pages/NotFoundPage")),
};

const pages = Object.fromEntries(
  Object.entries(chunks).map(([k, v]) => [k, v.Page])
) as unknown as Pages;

function warmPath(pathname: string) {
  if (pathname === "/") {
    chunks.Home.prefetch();
  } else if (pathname === "/projects") {
    chunks.Projects.prefetch();
  } else if (pathname.startsWith("/projects/")) {
    chunks.Project.prefetch();
  } else if (pathname === "/resume") {
    chunks.Resume.prefetch();
  } else if (pathname === "/photos") {
    chunks.Photos.prefetch();
  } else if (pathname.startsWith("/photos/")) {
    chunks.Set.prefetch();
  } else if (pathname === "/guestbook") {
    chunks.Guestbook.prefetch();
  }
}

function bindHoverWarm() {
  let timer = 0;
  const linkOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  const warmLink = (link: HTMLAnchorElement) => {
    try {
      const url = new URL(link.href, window.location.href);
      if (url.origin === window.location.origin) {
        warmPath(url.pathname);
      }
    } catch {
      // Ignore malformed hrefs.
    }
  };
  document.addEventListener("pointerover", event => {
    window.clearTimeout(timer);
    const link = linkOf(event.target);
    if (link) {
      timer = window.setTimeout(() => {
        warmLink(link);
      }, 45);
    }
  });
  for (const type of ["pointerdown", "focusin"] as const) {
    document.addEventListener(type, event => {
      const link = linkOf(event.target);
      if (link) {
        warmLink(link);
      }
    });
  }
}

const prefetchAll = () => {
  const all = () => {
    for (const c of Object.values(chunks)) {
      c.prefetch();
    }
  };
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(all, { timeout: 2000 });
  } else {
    setTimeout(all, 200);
  }
};

bindHoverWarm();
if (document.readyState === "complete") {
  prefetchAll();
} else {
  window.addEventListener("load", prefetchAll, { once: true });
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing application root");
}
const app = (
  <StrictMode>
    <BrowserRouter>
      <App pages={pages} />
    </BrowserRouter>
  </StrictMode>
);

if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
