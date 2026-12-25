import type { CSSProperties } from "react";

import { Link } from "react-router-dom";

import { Icon } from "../components/Icon";
import { Layout } from "../components/Layout";
import { Rail } from "../components/Rail";
import { events, type PhotoEvent } from "../data/photos";
import { usePageMeta } from "../hooks/usePageMeta";
import { shortDay } from "../lib/format";

function EventStrip({ event, eager }: { event: PhotoEvent; eager: boolean }) {
  const cover = event.photos.find(photo => photo.id === event.coverId);
  const ordered = cover ? [cover, ...event.photos.filter(photo => photo !== cover)] : event.photos;

  return (
    <article className="set-row">
      <Link className="set-name" to={`/photos/${event.id}`}>
        <h3>{event.title}</h3>
        <span>{shortDay(event.date)}</span>
        <span className="set-all">
          See all {ordered.length}
          <Icon name="next" />
        </span>
      </Link>
      <Rail label={`${event.title} photos`} nextLabel="More photos" prevLabel="Earlier photos">
        {ordered.map(photo => (
          <Link key={photo.id} tabIndex={-1} to={`/photos/${event.id}#p-${photo.id}`}>
            <img
              alt={photo.alt}
              decoding="async"
              draggable={false}
              height={photo.thumbnailHeight}
              loading={eager ? undefined : "lazy"}
              src={photo.thumbnail}
              style={
                {
                  "--ar": `${String(photo.thumbnailWidth)}/${String(photo.thumbnailHeight)}`,
                } as CSSProperties
              }
              width={photo.thumbnailWidth}
            />
          </Link>
        ))}
      </Rail>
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
