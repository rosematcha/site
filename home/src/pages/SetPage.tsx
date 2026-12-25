import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { Link, useLocation, useParams } from "react-router-dom";

import { closeDialog, openDialog, showPreview } from "@rosematcha/design/dialog";

import { Icon } from "../components/Icon";
import { Layout } from "../components/Layout";
import { events, type Photo, type PhotoEvent } from "../data/photos";
import { usePageMeta } from "../hooks/usePageMeta";
import { longDay } from "../lib/format";
import { reducedMotion } from "../lib/motion";

import NotFoundPage from "./NotFoundPage";

const SIZES = "(min-width: 1100px) 33vw, (min-width: 651px) 50vw, 100vw";

function responsiveSources(photo: Photo): { src: string; srcSet?: string } {
  if (photo.width <= 700) {
    return { src: photo.src };
  }
  const base = photo.src.replace(/\.webp$/, "");
  return {
    src: `${base}-960.webp`,
    srcSet: `${base}-640.webp 640w, ${base}-960.webp 960w, ${base}-1280.webp 1280w`,
  };
}

function canTransition(): boolean {
  return typeof document.startViewTransition === "function" && !reducedMotion();
}

async function crossTransition(
  from: HTMLElement | null,
  change: () => void,
  getTarget: () => HTMLElement | null
): Promise<void> {
  if (!canTransition() || !from) {
    change();
    return;
  }
  const page = document.documentElement;
  page.style.setProperty("--way", "0");
  page.classList.add("is-crossing");
  from.style.viewTransitionName = "carried";
  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    change();
    getTarget()?.style.setProperty("view-transition-name", "carried");
  });
  await transition.finished.catch(() => undefined);
  getTarget()?.style.removeProperty("view-transition-name");
  page.classList.remove("is-crossing");
}

function SetView({
  event,
  newer,
  older,
}: {
  event: PhotoEvent;
  newer: PhotoEvent | undefined;
  older: PhotoEvent | undefined;
}) {
  usePageMeta(`${event.title} ${event.year}`);
  const { hash } = useLocation();
  const viewerRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(0);
  const { photos } = event;

  const inFrame = () => frameRef.current?.querySelector<HTMLImageElement>("img") ?? null;
  const onSheet = () =>
    document.querySelector<HTMLImageElement>(`.shot[data-at="${String(activeRef.current)}"] img`);

  const sharpen = useCallback(
    (index: number) => {
      const frame = frameRef.current;
      const photo = photos[index];
      if (frame && photo) {
        void showPreview(frame, photo.thumbnail, photo.src, photo.alt);
      }
    },
    [photos]
  );

  const showAt = useCallback(
    (index: number, opener?: HTMLElement, crossing = false) => {
      const next = (index + photos.length) % photos.length;
      activeRef.current = next;
      setActiveIndex(next);
      const photo = photos[next];
      const frame = frameRef.current;
      const viewer = viewerRef.current;
      if (!photo || !frame || !viewer) {
        return;
      }
      frame.style.setProperty("--w", String(photo.width));
      frame.style.setProperty("--shape", String(photo.width / photo.height));
      if (!crossing) {
        sharpen(next);
      }
      if (!viewer.open) {
        openDialog(viewer, undefined, opener);
      }
    },
    [photos, sharpen]
  );

  const showSmall = useCallback(
    (index: number, opener?: HTMLElement) => {
      const photo = photos[index];
      const frame = frameRef.current;
      if (!photo || !frame) {
        return;
      }
      const small = new Image();
      small.src = photo.thumbnail;
      small.alt = photo.alt;
      showAt(index, opener, true);
      frame.replaceChildren(small);
    },
    [photos, showAt]
  );

  const openShot = (index: number, button: HTMLButtonElement) => {
    const img = button.querySelector<HTMLImageElement>("img");
    void crossTransition(
      img,
      () => {
        showSmall(index, button);
      },
      inFrame
    ).then(() => {
      if (viewerRef.current?.open) {
        sharpen(activeRef.current);
      }
    });
  };

  const step = useCallback(
    (by: number) => {
      const viewer = viewerRef.current;
      if (!viewer) {
        return;
      }
      showAt(activeRef.current + by);
      const sheetBtn = onSheet()?.parentElement ?? undefined;
      openDialog(
        viewer,
        document.activeElement instanceof HTMLElement ? document.activeElement : undefined,
        sheetBtn
      );
      document.documentElement.style.setProperty("--way", String(by));
      const img = inFrame();
      if (img && canTransition()) {
        img.style.animation = "step-in 280ms var(--arrive)";
      }
    },
    [showAt]
  );

  const shut = useCallback(() => {
    const viewer = viewerRef.current;
    if (!viewer) {
      return;
    }
    void crossTransition(
      inFrame(),
      () => {
        closeDialog(viewer);
      },
      onSheet
    );
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) {
      return undefined;
    }
    const onCancel = (e: Event) => {
      e.preventDefault();
      shut();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        step(-1);
      }
      if (e.key === "ArrowRight") {
        step(1);
      }
    };
    const onBackdropClick = (e: MouseEvent) => {
      if (e.target === viewer) {
        shut();
      }
    };
    const onClose = () => {
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };
    viewer.addEventListener("cancel", onCancel);
    viewer.addEventListener("keydown", onKey);
    viewer.addEventListener("click", onBackdropClick);
    viewer.addEventListener("close", onClose);
    return () => {
      viewer.removeEventListener("cancel", onCancel);
      viewer.removeEventListener("keydown", onKey);
      viewer.removeEventListener("click", onBackdropClick);
      viewer.removeEventListener("close", onClose);
    };
  }, [shut, step]);

  useEffect(() => {
    if (!hash) {
      return;
    }
    const index = photos.findIndex(photo => `#p-${photo.id}` === hash);
    if (index < 0) {
      return;
    }
    const photo = photos[index];
    if (!photo) {
      return;
    }
    const opener = document.getElementById(`p-${photo.id}`) ?? undefined;
    showSmall(index, opener);
    sharpen(index);
  }, [hash, photos, sharpen, showSmall]);

  const activePhoto = photos[activeIndex];

  return (
    <Layout page="Photos" pageClass="page-set">
      <div className="page-head set-head">
        <h1 id="set-title">{event.title}</h1>
        <p id="set-date">{longDay(event.date)}</p>
      </div>

      <div className="sheet" id="sheet">
        {photos.map((photo, i) => {
          const { src, srcSet } = responsiveSources(photo);
          return (
            <button
              key={photo.id}
              aria-haspopup="dialog"
              className="shot"
              data-at={i}
              id={`p-${photo.id}`}
              type="button"
              onClick={e => {
                openShot(i, e.currentTarget);
              }}
            >
              <img
                alt={photo.alt}
                decoding="async"
                height={photo.height}
                loading={i < 3 ? undefined : "lazy"}
                sizes={srcSet ? SIZES : undefined}
                src={src}
                srcSet={srcSet}
                width={photo.width}
              />
            </button>
          );
        })}
      </div>

      <nav aria-label="Other sets" className="set-nav">
        {newer && (
          <Link to={`/photos/${newer.id}`}>
            <span>Newer</span>
            <strong>{newer.title}</strong>
          </Link>
        )}
        {older && (
          <Link to={`/photos/${older.id}`}>
            <span>Older</span>
            <strong>{older.title}</strong>
          </Link>
        )}
      </nav>

      <dialog ref={viewerRef} aria-label="Photo" className="rm-dialog viewer" id="viewer">
        <button aria-label="Close" className="rm-dialog-close" type="button" onClick={shut}>
          <Icon name="close" />
        </button>
        <div
          ref={frameRef}
          className="rm-dialog-well"
          id="viewer-frame"
          style={{ "--w": activePhoto?.width ?? 1600 } as CSSProperties}
        />
        <div className="rm-dialog-footer">
          <a
            className="rm-button rm-button-quiet"
            href={activePhoto?.src ?? "#"}
            id="viewer-full"
            rel="noopener noreferrer"
            target="_blank"
          >
            Full size
          </a>
          <div className="viewer-step">
            <button
              aria-label="Previous"
              className="rm-button rm-button-quiet rm-button-icon"
              type="button"
              onClick={() => {
                step(-1);
              }}
            >
              <Icon name="back" />
            </button>
            <button
              aria-label="Next"
              className="rm-button rm-button-quiet rm-button-icon"
              type="button"
              onClick={() => {
                step(1);
              }}
            >
              <Icon name="next" />
            </button>
          </div>
        </div>
      </dialog>
    </Layout>
  );
}

export default function SetPage() {
  const { eventId = "" } = useParams();
  const sorted = [...events].sort((a, b) => b.date.localeCompare(a.date));
  const index = sorted.findIndex(set => set.id === eventId);
  const event = sorted[index];

  if (!event) {
    return <NotFoundPage />;
  }

  return <SetView event={event} newer={sorted[index - 1]} older={sorted[index + 1]} />;
}
