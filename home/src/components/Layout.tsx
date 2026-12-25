import { useEffect, useRef, type ReactNode } from "react";

import { Link, useLocation } from "react-router-dom";

import { closeDialog, openDialog } from "@rosematcha/design/dialog";

import { MAIL, NAV_PAGES, type NavPage } from "../data/nav";
import { bindLight } from "../lib/light";

import { Icon } from "./Icon";

interface LayoutProps {
  page: NavPage | null;
  pageClass: string;
  hideClosing?: boolean;
  children: ReactNode;
}

export function Layout({ page, pageClass, hideClosing = false, children }: LayoutProps) {
  const menuRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => bindLight(), []);

  useEffect(() => {
    const dialog = menuRef.current;
    if (dialog?.open) {
      closeDialog(dialog);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mq = window.matchMedia("(min-width: 651px)");
    const onChange = (event: MediaQueryListEvent) => {
      const dialog = menuRef.current;
      if (event.matches && dialog?.open) {
        closeDialog(dialog);
      }
    };
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const mark = document.createElement("i");
    mark.style.cssText = "position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none";
    document.body.prepend(mark);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) {
        document.documentElement.classList.toggle("is-scrolled", !entry.isIntersecting);
      }
    });
    observer.observe(mark);
    return () => {
      observer.disconnect();
      mark.remove();
      document.documentElement.classList.remove("is-scrolled");
    };
  }, []);

  const openMenu = () => {
    if (menuRef.current) {
      openDialog(menuRef.current, closeBtnRef.current ?? undefined, openerRef.current ?? undefined);
    }
  };

  const closeMenu = () => {
    if (menuRef.current?.open) {
      closeDialog(menuRef.current);
    }
  };

  return (
    <div className={`wrap ${pageClass}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="top">
        <Link className="brand" to="/">
          rosematcha
        </Link>
        <nav aria-label="Site" className="rm-nav">
          {NAV_PAGES.map(item => (
            <Link key={item.to} aria-current={item.name === page ? "page" : undefined} to={item.to}>
              {item.name}
            </Link>
          ))}
        </nav>
        <button
          ref={openerRef}
          aria-haspopup="dialog"
          aria-label="Menu"
          className="bars"
          type="button"
          onClick={openMenu}
        >
          <Icon name="menu" />
        </button>
      </header>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      {!hideClosing && (
        <section aria-labelledby="closing-title" className="closing">
          <div>
            <h2 id="closing-title">Got something cooking?</h2>
            <a className="rm-button" href={`mailto:${MAIL}`}>
              <Icon name="mail" />
              {MAIL}
            </a>
          </div>
          <nav aria-label="More pages" className="closing-nav">
            {NAV_PAGES.filter(item => item.name !== page).map(item => (
              <Link key={item.to} to={item.to}>
                {item.name}
              </Link>
            ))}
          </nav>
        </section>
      )}

      <dialog ref={menuRef} aria-label="Menu" className="menu" id="menu">
        <div className="menu-in">
          <div className="menu-top">
            <Link className="brand" to="/" onClick={closeMenu}>
              rosematcha
            </Link>
            <button
              ref={closeBtnRef}
              aria-label="Close menu"
              className="bars"
              data-close=""
              type="button"
              onClick={closeMenu}
            >
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Site" className="menu-words">
            {NAV_PAGES.map((item, i) => (
              <Link
                key={item.to}
                aria-current={item.name === page ? "page" : undefined}
                style={{ "--i": i } as React.CSSProperties}
                to={item.to}
                onClick={closeMenu}
              >
                {item.name}
              </Link>
            ))}
          </nav>
          <a className="link menu-mail" href={`mailto:${MAIL}`}>
            {MAIL}
          </a>
        </div>
      </dialog>
    </div>
  );
}
