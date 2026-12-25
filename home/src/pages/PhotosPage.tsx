import { useRef, useState } from "react";

import { Link } from "react-router-dom";

import { Icon } from "../components/Icon";
import { Layout } from "../components/Layout";
import { coverPhoto, events, type PhotoEvent } from "../data/photos";
import { usePageMeta } from "../hooks/usePageMeta";
import { shortDay } from "../lib/format";

function EventStrip({ event, eager }: { event: PhotoEvent; eager: boolean }) {
  const start = useRef({ x: 0, y: 0, sliding: false });
  const cover = coverPhoto(event);
  const samples = [cover, ...event.photos.filter(photo => photo !== cover).slice(0, 4)];
  const [active, setActive] = useState(cover);
  return (
    <article className="set-row">
      <div>
        <Link className="set-name" to={`/photos/${event.id}`}>
          <h3>{event.title}</h3>
          <span>{shortDay(event.date)}</span>
          <span className="set-all">
            See all {event.photos.length}
            <Icon name="next" />
          </span>
        </Link>
        <div
          className="samples"
          onPointerDown={e => {
            start.current = { x: e.clientX, y: e.clientY, sliding: false };
          }}
          onPointerMove={e => {
            if (e.pointerType === "mouse" || !e.isPrimary || !e.buttons) {
              return;
            }
            const gesture = start.current;
            if (
              !gesture.sliding &&
              Math.abs(e.clientX - gesture.x) <= Math.max(6, Math.abs(e.clientY - gesture.y))
            ) {
              return;
            }
            gesture.sliding = true;
            const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest("button");
            if (hit && e.currentTarget.contains(hit)) {
              const photo = samples[Number(hit.dataset.index)];
              if (photo) {
                setActive(photo);
              }
            }
          }}
        >
          {samples.map((photo, i) => (
            <button
              key={photo.id}
              aria-pressed={active === photo}
              data-index={i}
              type="button"
              onClick={e => {
                if (e.detail === 0 || !start.current.sliding) {
                  setActive(photo);
                }
              }}
              onPointerEnter={e => {
                if (e.pointerType === "mouse") {
                  setActive(photo);
                }
              }}
            >
              <img
                alt={photo.alt}
                draggable={false}
                loading={eager ? undefined : "lazy"}
                src={photo.thumbnail}
              />
            </button>
          ))}
        </div>
      </div>
      <Link className="set-preview" to={`/photos/${event.id}#p-${active.id}`}>
        <img alt={active.alt} loading={eager ? undefined : "lazy"} src={active.thumbnail} />
      </Link>
    </article>
  );
}

export default function PhotosPage() {
  usePageMeta("Photos");
  const sorted = [...events].sort((a, b) => b.date.localeCompare(a.date));
  const years = [...new Set(sorted.map(set => set.year))];

  return (
    <Layout page="Photos" pageClass="page-photos">
      <div className="page-head">
        <h1>Photos</h1>
      </div>
      {years.map((year, yi) => (
        <section key={year} aria-labelledby={`y-${year}`} className="yr">
          <h2 className="year" id={`y-${year}`}>
            {year}
          </h2>
          <div>
            {sorted
              .filter(set => set.year === year)
              .map((set, si) => (
                <EventStrip key={set.id} eager={yi === 0 && si < 2} event={set} />
              ))}
          </div>
        </section>
      ))}
    </Layout>
  );
}
