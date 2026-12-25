import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";

import { Icon } from "../components/Icon";
import { Layout } from "../components/Layout";
import { MAIL } from "../data/nav";
import { clients, type Client, type Project } from "../data/portfolio";
import { jobs, skills, type Job } from "../data/resume";
import {
  hasProjectPage,
  leadProjects,
  leadSentence,
  otherProjects,
  picturesOf,
  projectPath,
} from "../data/work";
import { usePageMeta } from "../hooks/usePageMeta";
import { slug } from "../lib/format";
import { animateFromPositions, capturePositions } from "../lib/motion";

type Kind = "key" | "web" | "sysadmin" | "arts" | "education" | "all";
const KINDS: { id: Kind; label: string }[] = [
  { id: "key", label: "Key" },
  { id: "web", label: "Web" },
  { id: "sysadmin", label: "Sysadmin" },
  { id: "arts", label: "Arts" },
  { id: "education", label: "Education" },
  { id: "all", label: "All" },
];

const KEY_JOBS = new Set([
  "Visitor Services Associate",
  "Organizer",
  "Systems Administrator",
  "Contract Web Development",
  "Media Arts Teaching Artist",
]);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ALL_PROJECTS_KINDS = new Set<Kind>(["web", "all"]);

const ROLE_SUMMARIES: Record<string, string> = {
  "systems-administrator-say-si": "Maintain 100+ devices and manage inventory for 500+ assets.",
  "organizer-stonewall-action":
    "Built a 120-person volunteer network and produced four community events.",
  "visitor-services-associate-ruby-city":
    "Built a shared training system to help staff guide gallery visitors.",
  "instructor-saturday-morning-discovery-utsa-southwest":
    "Teach free photography classes for San Antonio youth and families.",
  "contract-web-development-freelance":
    "Rebuild WordPress sites and develop custom tools for clients.",
  "media-arts-teaching-artist-say-si":
    "Mentored roughly 20 students per term in photography, video, and storytelling.",
  "office-aide-voter-information-specialist-bexar-county-democratic-party":
    "Helped voters register, vote by mail, and find election information.",
  "event-organizer-card-specialist-combat-power-gaming":
    "Run four monthly Pok\u00e9mon tournaments and manage trading-card inventory.",
  "freelance-photography-freelance": "Photograph events and create digital media for clients.",
  "operations-manager-systems-coordinator-hop-vine":
    "Handled payroll for 12 staff and automated restaurant workflows.",
  "crew-member-mcdonald-s": "Trained new staff and earned Employee of the Month four times.",
};

interface TimedJob extends Job {
  id: string;
  from: number;
  to: number;
  key: boolean;
  summary?: string;
}

function monthOf(text: string): number {
  const [name = "Jan", year = "2020"] = text.split(" ");
  return Number(year) * 12 + Math.max(0, MONTHS.indexOf(name));
}

function parseKind(value: string | null): Kind {
  if (value && KINDS.some(k => k.id === value)) {
    return value as Kind;
  }
  return "key";
}

function spanText(job: Job): string {
  return `${job.start} – ${job.end ?? "Present"}`;
}

function groupByEmployer(list: TimedJob[]): [string, TimedJob[]][] {
  const groups = new Map<string, TimedJob[]>();
  for (const job of list) {
    const existing = groups.get(job.company) ?? [];
    existing.push(job);
    groups.set(job.company, existing);
  }
  return [...groups];
}

function PlaybillRoleRow({
  job,
  isOpen,
  onToggle,
}: {
  job: TimedJob;
  isOpen: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div>
      <button
        aria-expanded={isOpen}
        className="pb-role-btn"
        type="button"
        onClick={() => {
          onToggle(job.id);
        }}
      >
        <span className="pb-role-top">
          <span className="role-title">{job.title}</span>
          <span className="role-span">{spanText(job)}</span>
          <Icon name="expand" />
        </span>
        {job.summary && <span className="role-summary">{job.summary}</span>}
      </button>
      {isOpen && (
        <div className="pb-body">
          <ul className="points">
            {job.details.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PlaybillExperience({
  jobs: list,
  openIds,
  onToggle,
}: {
  jobs: TimedJob[];
  openIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const groups = groupByEmployer(list);
  return (
    <div className="pb-list">
      {groups.map(([company, roles]) => (
        <section key={company} className="pb-group" data-key={`co-${slug(company)}`}>
          <h3 className="pb-employer">{company}</h3>
          <div className="pb-roles">
            {roles.map(job => (
              <PlaybillRoleRow
                key={job.id}
                isOpen={openIds.has(job.id)}
                job={job}
                onToggle={onToggle}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function WorkLink({ item }: { item: Project | Client }) {
  return hasProjectPage(item.id) ? (
    <Link to={projectPath(item.id)}>{item.title}</Link>
  ) : (
    <a href={item.url} rel="noopener noreferrer" target="_blank">
      {item.title}
    </a>
  );
}

function WorkSection({
  id,
  title,
  items,
}: {
  id: string;
  title: string;
  items: (Project | Client)[];
}) {
  return (
    <section aria-labelledby={`${id}-h`} className="r-sec screen-work">
      <h2 className="year" data-key={`${id}-h`} id={`${id}-h`}>
        {title}
      </h2>

      <ul className="work-list">
        {items.map(item => {
          const pic = id === "projects" ? picturesOf(item).wide[0] : undefined;
          return (
            <li key={item.id} data-key={`wk-${item.id}`}>
              {pic ? (
                <img
                  alt=""
                  className="wk-thumb"
                  decoding="async"
                  height={56}
                  loading="lazy"
                  src={pic.src}
                  style={{ "--at": pic.at } as CSSProperties}
                  width={84}
                />
              ) : null}
              <h3 className="wk-name">
                <WorkLink item={item} />
              </h3>
              <p className="wk-desc">{leadSentence(item.description)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function ResumePage() {
  usePageMeta("Resume");
  const [searchParams, setSearchParams] = useSearchParams();
  const [printingAll, setPrintingAll] = useState(false);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const snapshotRef = useRef<Map<string, DOMRect>>(new Map());

  const urlKind = parseKind(searchParams.get("for"));
  const activeKind: Kind = printingAll && urlKind === "key" ? "all" : urlKind;

  const timedJobs = useMemo<TimedJob[]>(() => {
    const today = new Date();
    const now = today.getFullYear() * 12 + today.getMonth();
    return jobs.map(job => {
      const id = slug(`${job.title} ${job.company}`);
      return {
        ...job,
        id,
        from: monthOf(job.start),
        to: job.end ? monthOf(job.end) : now,
        key: KEY_JOBS.has(job.title),
        summary: ROLE_SUMMARIES[id],
      };
    });
  }, []);

  const visibleJobs = useMemo(
    () =>
      timedJobs
        .filter(job => {
          if (activeKind === "all") {
            return true;
          }
          if (activeKind === "key") {
            return job.key;
          }
          return job.lenses.includes(activeKind);
        })
        .sort((a, b) => b.from - a.from || b.to - a.to),
    [activeKind, timedJobs]
  );

  const visibleSkills = useMemo(
    () =>
      skills.filter(group => {
        if (activeKind === "all") {
          return true;
        }
        if (activeKind === "key") {
          return false;
        }
        return group.lenses.includes(activeKind);
      }),
    [activeKind]
  );

  const lead = useMemo(() => leadProjects(), []);
  const shownProjects = useMemo(
    () => (ALL_PROJECTS_KINDS.has(activeKind) ? [...lead, ...otherProjects()] : lead),
    [activeKind, lead]
  );

  useEffect(() => {
    const onBeforePrint = () => {
      if (urlKind === "key") {
        flushSync(() => {
          setPrintingAll(true);
        });
      }
    };
    const onAfterPrint = () => {
      setPrintingAll(false);
    };
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [urlKind]);

  useLayoutEffect(() => {
    if (containerRef.current && snapshotRef.current.size > 0) {
      animateFromPositions(containerRef.current, snapshotRef.current);
      snapshotRef.current = new Map();
    }
  }, [activeKind]);

  const selectKind = (next: Kind) => {
    if (next === urlKind) {
      return;
    }
    if (containerRef.current) {
      snapshotRef.current = capturePositions(containerRef.current);
    }
    setSearchParams(next === "key" ? {} : { for: next }, { replace: true });
  };

  const toggleRole = (id: string) => {
    setOpenIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <Layout page="Resume" pageClass="page-resume">
      <div className="page-head r-head">
        <h1>Reese Lundquist</h1>
        <ul className="r-contact">
          <li>San Antonio, TX</li>
          <li>
            <a className="link" href={`mailto:${MAIL}`}>
              {MAIL}
            </a>
          </li>
          <li>
            <a
              className="link"
              href="https://github.com/rosematcha"
              rel="noopener noreferrer"
              target="_blank"
            >
              github.com/rosematcha
            </a>
          </li>
          <li className="print-only">rosematcha.com</li>
        </ul>
        <button
          className="rm-button rm-button-quiet"
          id="print"
          type="button"
          onClick={() => {
            window.print();
          }}
        >
          Print / PDF
        </button>
      </div>

      <div className="r-bar">
        <div aria-label="Kind of work" className="r-kinds" id="kinds" role="group">
          {KINDS.map(kind => (
            <button
              key={kind.id}
              aria-controls="resume"
              aria-pressed={urlKind === kind.id}
              data-kind={kind.id}
              type="button"
              onClick={() => {
                selectKind(kind.id);
              }}
            >
              <span>{kind.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div ref={containerRef} id="resume">
        <section aria-label="Experience" className="screen-exp">
          <PlaybillExperience jobs={visibleJobs} openIds={openIds} onToggle={toggleRole} />
        </section>

        <section aria-labelledby="paper-exp-h" className="paper-exp">
          <h2 className="year" id="paper-exp-h">
            Experience
          </h2>
          <div className="paper-roles">
            {visibleJobs.map(job => (
              <div key={job.id} className="paper-role">
                <div className="paper-role-head">
                  <strong className="role-title">{job.title}</strong> <span>{job.company}</span>{" "}
                  <span className="role-span">({spanText(job)})</span>
                </div>
                <ul className="points">
                  {job.details.map(line => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <WorkSection id="clients" items={clients} title="Client work" />
        <WorkSection id="projects" items={shownProjects} title="Personal projects" />
        <section aria-labelledby="paper-clients-h" className="paper-work">
          <h2 className="year" id="paper-clients-h">
            Client work
          </h2>
          <ul className="paper-entries">
            {clients.map(item => (
              <li key={item.id}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="paper-projects-h" className="paper-work">
          <h2 className="year" id="paper-projects-h">
            Personal projects
          </h2>
          <ul className="paper-entries">
            {lead.map(item => (
              <li key={item.id}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="split">
          {visibleSkills.length > 0 && (
            <section aria-labelledby="skills-h" className="r-sec">
              <h2 className="year" data-key="skills-h" id="skills-h">
                Skills
              </h2>
              <div className="skills">
                {visibleSkills.map(group => (
                  <div key={group.label} data-key={`skill-${slug(group.label)}`}>
                    <h3>{group.label}</h3>
                    <ul>
                      {group.items.map(item => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
          <section aria-labelledby="education-h" className="r-sec">
            <h2 className="year" data-key="education-h" id="education-h">
              Education
            </h2>
            <p className="edu" data-key="edu">
              <strong>Associate of Science, Computer Science</strong> Northwest Vista College, San
              Antonio TX, 2023
            </p>
          </section>
        </div>
      </div>
    </Layout>
  );
}
