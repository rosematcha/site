import type { CSSProperties } from "react";

import { Link } from "react-router-dom";

import { Layout } from "../components/Layout";
import { clients, type Client, type Project } from "../data/portfolio";
import {
  hasProjectPage,
  leadProjects,
  leadSentence,
  otherProjects,
  picturesOf,
  projectPath,
  type Picture,
} from "../data/work";
import { usePageMeta } from "../hooks/usePageMeta";

function Crop({
  pic,
  className = "",
  eager = false,
}: {
  pic: Picture;
  className?: string;
  eager?: boolean;
}) {
  return (
    <span
      className={`crop plate ${className}`.trim()}
      style={{ "--at": pic.at, "--zoom": pic.zoom } as CSSProperties}
    >
      <img
        alt=""
        decoding="async"
        height={pic.h}
        loading={eager ? undefined : "lazy"}
        src={pic.src}
        width={pic.w}
      />
    </span>
  );
}

function ItemTitle({ item, className = "rm-h3" }: { item: Project | Client; className?: string }) {
  return (
    <h3 className={`item-name ${className}`.trim()}>
      {hasProjectPage(item.id) ? (
        <Link to={projectPath(item.id)}>{item.title}</Link>
      ) : (
        <a href={item.url} rel="noopener noreferrer" target="_blank">
          {item.title}
        </a>
      )}
    </h3>
  );
}

function LeadCard({ item, eager }: { item: Project; eager: boolean }) {
  const { wide, tall } = picturesOf(item);
  const desk = wide[0];
  const phone = tall[0];
  return (
    <article className="a-main item">
      {desk && (
        <div className={`a-pair${phone ? "" : " solo"}`}>
          <Crop className={phone ? "wide whole" : "wide"} eager={eager} pic={desk} />
          {phone && <Crop className="tall whole" eager={eager} pic={phone} />}
        </div>
      )}
      <div>
        <ItemTitle className="" item={item} />
        <p className="say">{leadSentence(item.description)}</p>
      </div>
    </article>
  );
}

function SmallTile({ item }: { item: Project | Client }) {
  const pic = picturesOf(item).wide[0];
  if (!pic) {
    return (
      <article className="a-client item">
        <p className="a-stand plate">{leadSentence(item.description)}</p>
        <ItemTitle item={item} />
      </article>
    );
  }
  return (
    <article className="a-client item">
      <Crop className="whole" pic={pic} />
      <ItemTitle item={item} />
      <p className="say">{leadSentence(item.description)}</p>
    </article>
  );
}

export default function ProjectsPage() {
  usePageMeta("Projects");
  const front = leadProjects();
  const rest = otherProjects();

  return (
    <Layout page="Projects" pageClass="page-projects">
      <div className="page-head">
        <h1>Projects</h1>
      </div>

      <section className="work-part" id="personal-projects">
        <h2 className="year">Personal projects</h2>
        <div className="a-mains">
          {front.map((item, i) => (
            <LeadCard key={item.id} eager={i < 2} item={item} />
          ))}
        </div>
        <div className="a-clients a-rest">
          {rest.map(item => (
            <SmallTile key={item.id} item={item} />
          ))}
        </div>
      </section>

      <section className="work-part" id="client-work">
        <h2 className="year">Client work</h2>
        <div className="a-clients">
          {clients.map(item => (
            <SmallTile key={item.id} item={item} />
          ))}
        </div>
      </section>
    </Layout>
  );
}
