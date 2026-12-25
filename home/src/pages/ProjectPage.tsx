import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Link, useParams } from "react-router-dom";

import { Icon } from "../components/Icon";
import { Layout } from "../components/Layout";
import type { Project } from "../data/portfolio";
import {
  cardImgSrc,
  CIPHERMANIAC_STORY,
  findLeadProject,
  highlights,
  initialCards,
  leadProjects,
  picturesOf,
  projectPath,
  splitLiveCards,
  type LiveCard,
  type Picture,
} from "../data/work";
import { usePageMeta } from "../hooks/usePageMeta";
import { shortDay } from "../lib/format";

import NotFoundPage from "./NotFoundPage";

const SMALL_LEAD_WIDTH = 1000;
const WALL_ROWS = 3;
const WALL_COPIES = 4;

function isDistribution(entry: unknown): boolean {
  if (!entry || typeof entry !== "object") {
    return false;
  }
  return (
    "copies" in entry &&
    typeof entry.copies === "number" &&
    "percent" in entry &&
    typeof entry.percent === "number"
  );
}

function isLiveCard(value: unknown): value is LiveCard {
  if (!value || typeof value !== "object") {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    typeof v.name === "string" &&
    typeof v.set === "string" &&
    typeof v.number === "string" &&
    typeof v.pct === "number" &&
    typeof v.category === "string" &&
    Array.isArray(v.dist) &&
    v.dist.every(isDistribution)
  );
}

function useLiveCards(enabled: boolean): LiveCard[] {
  const [cards, setCards] = useState<LiveCard[]>(initialCards);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const controller = new AbortController();
    fetch("/.netlify/functions/get-ciphermaniac-cards", { signal: controller.signal })
      .then(res => (res.ok ? res.json() : Promise.reject(new Error("cards unavailable"))))
      .then((data: unknown) => {
        if (Array.isArray(data)) {
          const parsed = data.filter(isLiveCard);
          if (parsed.length > 0) {
            setCards(parsed);
          }
        }
      })
      .catch(() => {
        // Keep bundled fallback cards when offline or outside Netlify.
      });
    return () => {
      controller.abort();
    };
  }, [enabled]);

  return cards;
}

function OpenButton({ item, verb = "Open" }: { item: Project; verb?: string }) {
  return (
    <a className="rm-button p-open" href={item.url} rel="noopener noreferrer" target="_blank">
      <Icon name="external" />
      {verb} {item.title}
    </a>
  );
}

const COPY_COUNTS = [1, 2, 3, 4];

function CardBreakdown({ card }: { card: LiveCard }) {
  const [copies, setCopies] = useState(2);
  const percent = card.dist.find(entry => entry.copies === copies)?.percent ?? 0;
  return (
    <div className="card-breakdown">
      <div>
        <h3>{card.name}</h3>
        <p>In {card.pct.toFixed(2)}% of decks</p>
        <div aria-label="Copies per deck" className="copy-counts" role="group">
          {COPY_COUNTS.map(n => (
            <button
              key={n}
              aria-pressed={n === copies}
              type="button"
              onClick={() => {
                setCopies(n);
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {percent.toFixed(2)}% of decks with this card ran {copies}{" "}
          {copies === 1 ? "copy" : "copies"}.
        </p>
      </div>
      <div aria-hidden="true" className="card-fan">
        {COPY_COUNTS.slice(0, copies).map(n => (
          <img
            key={n}
            alt=""
            loading="lazy"
            src={cardImgSrc(card, "LG")}
            style={{ transform: `rotate(${String((n - (copies + 1) / 2) * 15)}deg)` }}
          />
        ))}
      </div>
    </div>
  );
}

function CardUsageList({ top }: { top: LiveCard[] }) {
  const [selected, setSelected] = useState("");
  const active = top.find(card => card.name === selected) ?? top[0];
  const ref = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <ul ref={ref} className={`uses${seen ? " is-seen" : ""}`}>
        {top.map(card => {
          const copies = COPY_COUNTS.map(
            count => card.dist.find(each => each.copies === count)?.percent ?? 0
          );
          const tallest = Math.max(...copies, 1);
          return (
            <li key={`${card.set}-${card.number}`}>
              <button
                aria-pressed={active === card}
                type="button"
                onClick={() => {
                  setSelected(card.name);
                }}
              >
                <span className="use">
                  <img
                    alt=""
                    decoding="async"
                    draggable={false}
                    height={640}
                    loading="lazy"
                    src={cardImgSrc(card, "LG")}
                    width={460}
                  />
                  <span aria-hidden="true" className="use-copies">
                    {[1, 2, 3, 4].map((count, i) => (
                      <i
                        key={count}
                        style={
                          { "--tall": ((copies[i] ?? 0) / tallest).toFixed(3) } as CSSProperties
                        }
                      >
                        <b>{count}</b>
                      </i>
                    ))}
                  </span>
                  <span
                    className="use-share"
                    style={{ "--share": `${String(card.pct)}%` } as CSSProperties}
                  >
                    <b>{card.pct.toFixed(1)}%</b>
                  </span>
                </span>
                <strong>{card.name}</strong>
              </button>
            </li>
          );
        })}
      </ul>
      {active && <CardBreakdown card={active} />}
    </>
  );
}

function CiphermaniacBody({ item }: { item: Project }) {
  const cards = useLiveCards(true);
  const { wall, top } = splitLiveCards(cards);

  return (
    <>
      <div aria-hidden="true" className="b-wall">
        <div className="b-tilt">
          {Array.from({ length: WALL_ROWS }, (_, row) => {
            const own = wall.filter((_, i) => i % WALL_ROWS === row);
            return (
              <div key={row} className="b-row">
                {Array.from({ length: WALL_COPIES }, (_, copy) =>
                  own.map(card => (
                    <img
                      key={`${String(copy)}-${card.set}-${card.number}`}
                      alt=""
                      decoding="async"
                      draggable={false}
                      height={640}
                      src={cardImgSrc(card, "SM")}
                      width={460}
                    />
                  ))
                )}
              </div>
            );
          })}
        </div>
      </div>

      <header className="p-head">
        <h1>{item.title}</h1>
        <div className="p-words">
          <p>{item.description}</p>
          <OpenButton item={item} />
        </div>
      </header>

      {CIPHERMANIAC_STORY.map((part, i) => (
        <section key={part.title} className="s-part">
          <h2>{part.title}</h2>
          <p>{part.words}</p>
          {part.title === "How it works" && <CardUsageList top={top} />}
          {i === CIPHERMANIAC_STORY.length - 1 && <OpenButton item={item} verb="Try" />}
        </section>
      ))}
    </>
  );
}

function StandardProjectBody({ item }: { item: Project }) {
  const { wide, tall } = picturesOf(item);
  const small = wide.length === 1 && (wide[0]?.w ?? 0) < SMALL_LEAD_WIDTH;
  const lead: Picture | undefined = small ? wide[0] : undefined;

  return (
    <>
      <header className={`p-head${lead ? " beside" : ""}`}>
        <h1>{item.title}</h1>
        <div className="p-words">
          <p>{item.description}</p>
          <OpenButton item={item} />
        </div>
        {lead && (
          <img
            alt={lead.alt}
            className="p-lead plate"
            height={lead.h}
            src={lead.src}
            style={{ maxWidth: `${String(lead.w)}px` }}
            width={lead.w}
          />
        )}
      </header>

      {!small && wide.length > 0 && (
        <div className="p-shots" data-tall={tall.length}>
          {wide.map((pic, i) => {
            const phone = tall[i];
            return (
              <span key={pic.src} style={{ display: "contents" }}>
                <img
                  alt={pic.alt}
                  className={phone ? "wide plate" : "wide alone plate"}
                  decoding="async"
                  height={pic.h}
                  loading={i === 0 ? undefined : "lazy"}
                  src={pic.src}
                  style={{ "--at": pic.at } as CSSProperties}
                  width={pic.w}
                />
                {phone && (
                  <img
                    alt={phone.alt}
                    className="tall plate"
                    decoding="async"
                    height={phone.h}
                    loading={i === 0 ? undefined : "lazy"}
                    src={phone.src}
                    style={{ "--at": phone.at } as CSSProperties}
                    width={phone.w}
                  />
                )}
              </span>
            );
          })}
        </div>
      )}
    </>
  );
}

function ProjectFooter({ item }: { item: Project }) {
  const changes = highlights.filter(each => each.id === item.id);
  const peers = leadProjects().filter(each => each.id !== item.id);

  return (
    <>
      {changes.length > 0 && (
        <section className="p-part">
          <h2 className="year">Recent changes</h2>
          <ol className="p-log">
            {changes.map(change => (
              <li key={change.url}>
                <time dateTime={change.date}>{shortDay(change.date)}</time>
                <a href={change.url} rel="noopener noreferrer" target="_blank">
                  {change.text}
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}

      <nav aria-labelledby="more-projects" className="p-part">
        <h2 className="year" id="more-projects">
          More projects
        </h2>
        <div className="p-more">
          {peers.map(each => {
            const pic = picturesOf(each).wide[0];
            if (!pic) {
              return null;
            }
            return (
              <Link key={each.id} to={projectPath(each.id)}>
                <span
                  className="crop plate"
                  style={{ "--at": pic.at, "--zoom": pic.zoom } as CSSProperties}
                >
                  <img
                    alt=""
                    decoding="async"
                    height={pic.h}
                    loading="lazy"
                    src={pic.src}
                    width={pic.w}
                  />
                </span>
                <strong>{each.title}</strong>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default function ProjectPage() {
  const { projectId = "" } = useParams();
  const item = findLeadProject(projectId);
  usePageMeta(item ? item.title : "Page not found");

  if (!item) {
    return <NotFoundPage />;
  }

  const isCiphermaniac = item.id === "ciphermaniac";
  return (
    <Layout
      page="Projects"
      pageClass={isCiphermaniac ? "page-project page-project-cm" : "page-project"}
    >
      {isCiphermaniac ? <CiphermaniacBody item={item} /> : <StandardProjectBody item={item} />}
      <ProjectFooter item={item} />
    </Layout>
  );
}
