import { useRef, useState, type CSSProperties } from "react";

import { Link } from "react-router-dom";

import { Icon } from "../components/Icon";
import { Layout } from "../components/Layout";
import { Rail } from "../components/Rail";
import { MAIL } from "../data/nav";
import { coverPhoto, events, type PhotoEvent } from "../data/photos";
import { projects } from "../data/portfolio";
import {
  hasProjectPage,
  homePlaces,
  leadProjects,
  newestHighlights,
  picturesOf,
  projectPath,
  type Picture,
} from "../data/work";
import { usePageMeta } from "../hooks/usePageMeta";
import { dayKey, shortDay } from "../lib/format";

const LATELY_LINES = 3;
const SHOOT_COUNT = 7;
const EAGER_COUNT = 4;
const TALL = 220;

const PORTRAITS = [
  {
    src: "/img/portraits/me-camera.webp",
    w: 1100,
    h: 733,
    pos: "47% 21%",
    alt: "Reese holding a camera up to their face.",
  },
  {
    src: "/img/portraits/me-soykirb-halation.webp",
    w: 960,
    h: 1200,
    pos: "50% 24%",
    alt: "Portrait of Reese smiling outdoors.",
  },
];

interface LatelyRow {
  key: string;
  day: string;
  to: string | null;
  href: string | null;
  thumb: string;
  prefix?: string;
  bold: string;
  suffix?: string;
}

function buildLately(newestSet: PhotoEvent | undefined): LatelyRow[] {
  const rows: LatelyRow[] = newestHighlights().map(change => {
    const internal = hasProjectPage(change.id);
    const project = projects.find(item => item.id === change.id);
    const pic = project ? picturesOf(project).wide[0] : undefined;
    return {
      key: `${change.id}-${change.date}`,
      day: dayKey(change.date),
      to: internal ? projectPath(change.id) : null,
      href: internal ? null : change.url,
      thumb: pic?.src ?? "/img/shots/ciphermaniac.webp",
      bold: change.project,
      suffix: ` ${change.text}`,
    };
  });
  if (newestSet) {
    const cover = coverPhoto(newestSet);
    rows.push({
      key: `set-${newestSet.id}`,
      day: newestSet.date,
      to: `/photos/${newestSet.id}`,
      href: null,
      thumb: cover.thumbnail,
      prefix: "Photographed ",
      bold: newestSet.title,
    });
  }
  return rows.sort((a, b) => b.day.localeCompare(a.day)).slice(0, LATELY_LINES);
}

function ScreenImg({ pic, eager }: { pic: Picture; eager: boolean }) {
  return (
    <img
      alt=""
      className="screen"
      decoding="async"
      draggable={false}
      height={pic.h}
      loading={eager ? undefined : "lazy"}
      src={pic.src}
      style={{ "--at": pic.at } as CSSProperties}
      width={pic.w}
    />
  );
}

function CoverImg({ event, eager }: { event: PhotoEvent; eager: boolean }) {
  const photo = coverPhoto(event);
  const w = photo.thumbnailWidth;
  const h = photo.thumbnailHeight;
  const sharp =
    photo.width >= 1280
      ? `${photo.src.replace(/\.webp$/, "-960.webp")} 960w`
      : `${photo.src} ${String(photo.width)}w`;
  return (
    <img
      alt=""
      decoding="async"
      draggable={false}
      height={h}
      loading={eager ? undefined : "lazy"}
      sizes={`${String(Math.round((TALL * w) / h))}px`}
      src={photo.thumbnail}
      srcSet={`${photo.thumbnail} ${String(w)}w, ${sharp}`}
      style={{ "--ar": `${String(w)}/${String(h)}` } as CSSProperties}
      width={w}
    />
  );
}

function PortraitStack() {
  const start = useRef<number | null>(null);
  const front = useRef<HTMLImageElement>(null);
  const [portraitIndex, setPortraitIndex] = useState(0);

  const nextPortrait = () => {
    setPortraitIndex(i => (i + 1) % PORTRAITS.length);
  };
  const frontPortrait = PORTRAITS[portraitIndex] ?? PORTRAITS[0];
  const backPortrait = PORTRAITS[(portraitIndex + 1) % PORTRAITS.length] ?? PORTRAITS[0];

  return frontPortrait && backPortrait ? (
    <button
      aria-label="Show another portrait of Reese"
      className="portrait-stack"
      type="button"
      onClick={e => {
        if (e.detail === 0) {
          nextPortrait();
        }
      }}
      onLostPointerCapture={() => {
        start.current = null;
        front.current?.style.removeProperty("transform");
      }}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) {
          return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = e.clientX;
      }}
      onPointerMove={e => {
        if (start.current === null || !front.current || !e.isPrimary) {
          return;
        }
        const dx = e.clientX - start.current;
        front.current.style.transform = `translateX(${String(dx)}px) rotate(${String(dx / 10)}deg)`;
      }}
      onPointerUp={e => {
        if (e.isPrimary && start.current !== null) {
          nextPortrait();
        }
      }}
    >
      <img
        alt=""
        aria-hidden="true"
        className="me-back"
        decoding="async"
        draggable={false}
        height={backPortrait.h}
        src={backPortrait.src}
        style={{ objectPosition: backPortrait.pos }}
        width={backPortrait.w}
      />
      <img
        ref={front}
        alt={frontPortrait.alt}
        className="me-front"
        draggable={false}
        fetchPriority="high"
        height={frontPortrait.h}
        src={frontPortrait.src}
        style={{ objectPosition: frontPortrait.pos }}
        width={frontPortrait.w}
      />
    </button>
  ) : null;
}

export default function HomePage() {
  usePageMeta(null);
  const newestSets = [...events].sort((a, b) => b.date.localeCompare(a.date));
  const lately = buildLately(newestSets[0]);
  const bigProjects = leadProjects();
  const places = homePlaces();
  const shoots = newestSets.slice(0, SHOOT_COUNT);

  return (
    <Layout page="Home" pageClass="page-home">
      <div className="hero">
        <h1 className="hello">
          Howdy, <span>I&apos;m Reese!</span>
        </h1>
        <PortraitStack />
        <p className="intro">
          I&apos;m a web developer, photographer, organizer, and youth educator, with backgrounds in
          the arts, non-profits, and politics. I love making and doing cool things that help people.
          Welcome to my site!
        </p>
        <p className="acts">
          <Link className="rm-button" to="/resume">
            Resume
          </Link>
          <a className="link" href={`mailto:${MAIL}`}>
            {MAIL}
          </a>
        </p>
        <section aria-labelledby="lately-h" className="lately">
          <h2 id="lately-h">Lately</h2>
          <ol>
            {lately.map((row, i) => {
              const same = i > 0 && lately[i - 1]?.day === row.day;
              const content = (
                <>
                  <img
                    alt=""
                    className="late-thumb"
                    decoding="async"
                    height={24}
                    src={row.thumb}
                    width={36}
                  />
                  <span>
                    {row.prefix}
                    <b>{row.bold}</b>
                    {row.suffix}
                  </span>
                </>
              );
              return (
                <li key={row.key}>
                  <time className={same ? "rm-sr" : undefined} dateTime={row.day}>
                    {shortDay(row.day)}
                  </time>
                  {row.to ? (
                    <Link className="late" to={row.to}>
                      {content}
                    </Link>
                  ) : (
                    <a
                      className="late"
                      href={row.href ?? "#"}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {content}
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <section aria-labelledby="row-projects" className="row">
        <h2 className="row-name" id="row-projects">
          <Link to="/projects">
            Projects
            <Icon name="next" />
          </Link>
        </h2>
        <Rail className="band big" label="Projects">
          {bigProjects.map((project, i) => {
            const pic = picturesOf(project).wide[0];
            if (!pic) {
              return null;
            }
            return (
              <Link key={project.id} className="plate" to={projectPath(project.id)}>
                <ScreenImg eager={i < EAGER_COUNT} pic={pic} />
                <span className="words">
                  <span className="name">{project.title}</span>
                </span>
              </Link>
            );
          })}
        </Rail>
      </section>

      <section aria-labelledby="row-places" className="row">
        <h2 className="row-name" id="row-places">
          <Link to="/resume">
            Jobs and clients
            <Icon name="next" />
          </Link>
        </h2>
        <Rail className="band low" label="Jobs and clients">
          {places.map(place => (
            <a
              key={place.id}
              className="plate"
              href={place.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <ScreenImg eager={false} pic={place.pic} />
              <span className="words">
                <span className="name">{place.title}</span>
                <span className="note">{place.did}</span>
              </span>
            </a>
          ))}
        </Rail>
      </section>

      <section aria-labelledby="row-photos" className="row">
        <h2 className="row-name" id="row-photos">
          <Link to="/photos">
            Photos
            <Icon name="next" />
          </Link>
        </h2>
        <Rail className="band" label="Photos">
          {shoots.map((event, i) => (
            <Link key={event.id} className="plate" to={`/photos/${event.id}`}>
              <CoverImg eager={i < EAGER_COUNT} event={event} />
              <span className="words">
                <span className="name">{event.title}</span>
              </span>
            </Link>
          ))}
        </Rail>
      </section>
    </Layout>
  );
}
