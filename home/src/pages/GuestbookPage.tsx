import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";

import { Layout } from "../components/Layout";
import { fetchGuestEntries, signGuestbook, type GuestEntry } from "../hooks/guestbook";
import { usePageMeta } from "../hooks/usePageMeta";
import { animateFromPositions, capturePositions, reducedMotion } from "../lib/motion";

const LIMITS = { name: 100, message: 4000, website: 500 };

interface EntryWithMeta extends GuestEntry {
  year: string;
  displayDate: string;
  mine?: boolean;
}

function normalizeWebsite(value: string): string | null {
  const text = value.trim().slice(0, LIMITS.website);
  if (!text) {
    return "";
  }
  try {
    const withProto = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text) ? text : `https://${text}`;
    const url = new URL(withProto);
    return ["https:", "http:"].includes(url.protocol) && url.hostname.includes(".")
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function parseYearAndDay(dateStr: string): { year: string; displayDate: string } {
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      year: String(parsed.getFullYear()),
      displayDate: parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    };
  }
  const yearMatch = /\b(20\d{2})\b/.exec(dateStr);
  return {
    year: yearMatch?.[1] ?? String(new Date().getFullYear()),
    displayDate: dateStr,
  };
}

function toMeta(entry: GuestEntry, mine = false): EntryWithMeta {
  const { year, displayDate } = parseYearAndDay(entry.date);
  return { ...entry, year, displayDate, mine };
}

function autosize(area: HTMLTextAreaElement | null) {
  if (!area) {
    return;
  }
  area.style.height = "auto";
  area.style.height = `${String(area.scrollHeight)}px`;
}

function groupEntriesByYear(
  entries: EntryWithMeta[],
  thisYear: string
): [string, EntryWithMeta[]][] {
  const grouped = new Map<string, EntryWithMeta[]>([[thisYear, []]]);
  for (const entry of entries) {
    const list = grouped.get(entry.year) ?? [];
    list.push(entry);
    grouped.set(entry.year, list);
  }
  return [...grouped].filter(([year, list]) => year === thisYear || list.length > 0);
}

function validateSignFields(
  messageVal: string,
  nameVal: string,
  websiteVal: string
):
  | { ok: true; message: string; name: string; website: string }
  | { ok: false; field: "message" | "name" | "website"; text: string } {
  const message = messageVal.replace(/\s+/g, " ").trim().slice(0, LIMITS.message);
  const name = nameVal.trim().slice(0, LIMITS.name);
  const website = normalizeWebsite(websiteVal);
  if (!message) {
    return { ok: false, field: "message", text: "Write a message first." };
  }
  if (!name) {
    return { ok: false, field: "name", text: "Add your name." };
  }
  if (website === null) {
    return { ok: false, field: "website", text: "Check the site address, or leave it empty." };
  }
  return { ok: true, message, name, website };
}

export default function GuestbookPage() {
  usePageMeta("Guestbook");
  const thisYear = String(new Date().getFullYear());
  const [entries, setEntries] = useState<EntryWithMeta[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [submitting, setSubmitting] = useState(false);
  const [errorField, setErrorField] = useState<"message" | "name" | "website" | null>(null);
  const [errorText, setErrorText] = useState("");
  const [announcement, setAnnouncement] = useState("");

  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const websiteRef = useRef<HTMLInputElement>(null);
  const entriesRef = useRef<HTMLDivElement>(null);
  const snapshotRef = useRef<Map<string, DOMRect>>(new Map());
  const landFromRef = useRef<DOMRect | null>(null);

  const load = useCallback((signal: AbortSignal) => {
    setStatus("loading");
    fetchGuestEntries(signal)
      .then(list => {
        setEntries(list.map(entry => toMeta(entry)));
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => {
      controller.abort();
    };
  }, [load]);

  useEffect(() => {
    const onResize = () => {
      autosize(messageRef.current);
    };
    autosize(messageRef.current);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useLayoutEffect(() => {
    if (entriesRef.current && snapshotRef.current.size > 0) {
      animateFromPositions(entriesRef.current, snapshotRef.current);
      snapshotRef.current = new Map();
    }
    if (landFromRef.current && entriesRef.current && !reducedMotion()) {
      const from = landFromRef.current;
      landFromRef.current = null;
      const landed = entriesRef.current.querySelector<HTMLElement>(".row.is-mine .row-msg");
      if (landed && typeof landed.animate === "function") {
        const to = landed.getBoundingClientRect();
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        landed.animate(
          [{ transform: `translate(${String(dx)}px, ${String(dy)}px)` }, { transform: "none" }],
          { duration: 480, easing: "cubic-bezier(0.2, 0.8, 0.3, 1.06)" }
        );
      }
    }
  }, [entries]);

  const clearFeedback = () => {
    if (errorField) {
      setErrorField(null);
    }
    if (errorText) {
      setErrorText("");
    }
    if (announcement) {
      setAnnouncement("");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = formRef.current;
    const messageEl = messageRef.current;
    const nameEl = nameRef.current;
    const websiteEl = websiteRef.current;
    if (!form || !messageEl || !nameEl || !websiteEl || submitting) {
      return;
    }

    const checked = validateSignFields(messageEl.value, nameEl.value, websiteEl.value);
    if (!checked.ok) {
      setErrorField(checked.field);
      setErrorText(checked.text);
      const target = { message: messageEl, name: nameEl, website: websiteEl }[checked.field];
      target.focus();
      return;
    }
    const { message, name, website } = checked;

    setErrorField(null);
    setErrorText("");
    setSubmitting(true);
    const fromRect = messageEl.getBoundingClientRect();

    try {
      await signGuestbook(form);
      if (entriesRef.current) {
        snapshotRef.current = capturePositions(entriesRef.current);
      }
      landFromRef.current = fromRect;
      const now = new Date();
      const entry = toMeta(
        {
          id: `mine-${String(now.getTime())}`,
          name,
          website,
          message,
          date: now.toISOString(),
        },
        true
      );
      setEntries(prev => [entry, ...prev]);
      setStatus("ready");
      form.reset();
      autosize(messageEl);
      setAnnouncement("Thanks for signing!");
    } catch {
      setErrorText("Could not send right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const grouped = groupEntriesByYear(entries, thisYear);

  return (
    <Layout page="Guestbook" pageClass="page-guestbook">
      <div className="page-head">
        <h1>Guestbook</h1>
      </div>

      <div className="sheet">
        <h2 className="year">{thisYear}</h2>
        <form
          ref={formRef}
          noValidate
          className="row sign"
          data-netlify="true"
          data-netlify-honeypot="bot-field"
          id="sign"
          method="POST"
          name="guestbook"
          onInput={clearFeedback}
          onSubmit={e => {
            void handleSubmit(e);
          }}
        >
          <input name="form-name" type="hidden" value="guestbook" />
          <label className="gb-honeypot" htmlFor="bot-field">
            Leave empty
            <input id="bot-field" name="bot-field" tabIndex={-1} />
          </label>
          <label className="rm-sr" htmlFor="message">
            Message
          </label>
          <textarea
            ref={messageRef}
            aria-describedby="sign-error"
            aria-invalid={errorField === "message" ? "true" : undefined}
            className="gb-field"
            id="message"
            maxLength={LIMITS.message}
            name="message"
            placeholder="say howdy..."
            rows={1}
            onChange={e => {
              autosize(e.currentTarget);
            }}
            onKeyDown={e => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) {
                return;
              }
              e.preventDefault();
              if (nameRef.current?.value.trim()) {
                formRef.current?.requestSubmit();
              } else {
                nameRef.current?.focus();
              }
            }}
          />
          <div className="row-who">
            <label className="rm-sr" htmlFor="name">
              Your name
            </label>
            <input
              ref={nameRef}
              aria-describedby="sign-error"
              aria-invalid={errorField === "name" ? "true" : undefined}
              autoComplete="name"
              className="gb-field"
              id="name"
              maxLength={LIMITS.name}
              name="name"
              placeholder="your name"
            />
            <label className="rm-sr" htmlFor="website">
              Your site (optional)
            </label>
            <input
              ref={websiteRef}
              aria-describedby="sign-error"
              aria-invalid={errorField === "website" ? "true" : undefined}
              autoCapitalize="none"
              autoComplete="url"
              className="gb-field"
              id="website"
              inputMode="url"
              maxLength={LIMITS.website}
              name="website"
              placeholder="your site (optional)"
              spellCheck={false}
            />
          </div>
          <div className="gb-send">
            <button className="rm-button" disabled={submitting} type="submit">
              {submitting ? "Signing..." : "Sign"}
            </button>
            <p className="gb-error" id="sign-error" role="alert">
              {errorText}
            </p>
          </div>
          <p className="rm-sr" role="status">
            {announcement}
          </p>
        </form>

        <div
          ref={entriesRef}
          aria-busy={status === "loading" ? "true" : undefined}
          className="gb-entries"
          id="entries"
        >
          {status === "error" && entries.length === 0 && (
            <p role="alert">
              Couldn&apos;t load the guestbook.{" "}
              <button
                className="rm-button rm-button-quiet"
                type="button"
                onClick={() => {
                  load(new AbortController().signal);
                }}
              >
                Retry
              </button>
            </p>
          )}
          {status === "ready" && entries.length === 0 && <p className="gb-none">No entries yet.</p>}
          {entries.length > 0 &&
            grouped.map(([year, list]) => (
              <div key={year}>
                {year !== thisYear && <h2 className="year">{year}</h2>}
                <div className="blocks">
                  {list.map(entry => (
                    <article
                      key={entry.id}
                      className={`row${entry.mine ? " is-mine" : ""}`}
                      data-key={entry.id}
                    >
                      <p className="row-when">
                        <time dateTime={entry.date}>{entry.displayDate}</time>
                      </p>
                      <p className="row-who">
                        {entry.website ? (
                          <a
                            className="link"
                            href={entry.website}
                            rel="noopener noreferrer nofollow"
                            target="_blank"
                          >
                            {entry.name}
                          </a>
                        ) : (
                          entry.name
                        )}
                      </p>
                      <p className="row-msg">{entry.message}</p>
                    </article>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>
    </Layout>
  );
}
