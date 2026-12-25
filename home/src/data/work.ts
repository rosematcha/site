import cardsLiveData from "./cards-live.json";
import highlightsData from "./highlights.json";
import { clients, projects, type Client, type Contribution, type Project } from "./portfolio";
import { jobs, type Job } from "./resume";

export interface Highlight {
  date: string;
  project: string;
  kind: string;
  text: string;
  url: string;
  id: string;
}

export interface CardDist {
  copies: number;
  percent: number;
}

export interface LiveCard {
  name: string;
  set: string;
  number: string;
  pct: number;
  dist: CardDist[];
  category: string;
}

export interface Picture {
  src: string;
  w: number;
  h: number;
  alt: string;
  at: string;
  zoom: number;
}

export interface ProjectPictures {
  wide: Picture[];
  tall: Picture[];
}

export interface StorySection {
  title: string;
  words: string;
}

interface ShotSpec {
  name: string;
  page?: string;
  at: string;
  zoom: number;
  phone?: string;
}

export const LEAD_IDS = ["ciphermaniac", "events", "balatro3ds", "bexarvoting"] as const;
const LEAD_SET = new Set<string>(LEAD_IDS);

export const highlights: Highlight[] = highlightsData;
export const initialCards: LiveCard[] = cardsLiveData;

export function hasProjectPage(id: string): boolean {
  return LEAD_SET.has(id);
}

export function projectPath(id: string): string {
  return `/projects/${id}`;
}

export function leadProjects(): Project[] {
  return LEAD_IDS.flatMap(id => {
    const found = projects.find(p => p.id === id);
    return found ? [found] : [];
  });
}

export function otherProjects(): Project[] {
  return projects.filter(p => !LEAD_SET.has(p.id));
}

export function findLeadProject(id: string): Project | undefined {
  if (!LEAD_SET.has(id)) {
    return undefined;
  }
  return projects.find(p => p.id === id);
}

const SHOTS: Record<string, ShotSpec[]> = {
  ciphermaniac: [
    { name: "ciphermaniac", at: "15% 17%", zoom: 1.4, phone: "50% 23%" },
    { name: "ciphermaniac-2", page: "trends", at: "10% 12%", zoom: 1.3, phone: "50% 12%" },
    { name: "ciphermaniac-3", page: "cards", at: "60% 15%", zoom: 1.5, phone: "50% 15%" },
    { name: "ciphermaniac-4", page: "tools", at: "10% 10%", zoom: 1.4, phone: "50% 10%" },
  ],
  events: [{ name: "events", at: "6% 100%", zoom: 1.52, phone: "50% 0%" }],
  sanjapan: [{ name: "sanjapan", at: "0% 0%", zoom: 1.6, phone: "50% 0%" }],
  bexarvoting: [{ name: "bexarvoting", at: "0% 4%", zoom: 1.4, phone: "50% 4%" }],
  brahdb: [{ name: "brahdb", at: "0% 0%", zoom: 1.4, phone: "50% 0%" }],
  "say-s": [{ name: "saysi", at: "50% 0%", zoom: 1 }],
  "united-professional-organizers": [{ name: "upo", at: "50% 0%", zoom: 1 }],
  "stonewall-action": [{ name: "stonewall", at: "20% 25%", zoom: 1.3 }],
  "bexar-county-democratic-party": [{ name: "bcdp", at: "50% 0%", zoom: 1.2 }],
  "aust-surgical-society": [{ name: "aust", at: "45% 0%", zoom: 1.5 }],
  cinappses: [{ name: "cinappses", at: "50% 10%", zoom: 1.15 }],
};

const OLDER: Record<string, { at: string; zoom: number }> = {
  balatro3ds: { at: "50% 45%", zoom: 1 },
  filmscraper: { at: "0% 0%", zoom: 1 },
  matchatab: { at: "50% 15%", zoom: 1.2 },
  friendfinder: { at: "50% 55%", zoom: 1.3 },
  moviemap: { at: "50% 50%", zoom: 1 },
};

const RUBY_SHOT: Picture = {
  src: "/img/shots/rubycity.webp",
  w: 1600,
  h: 1000,
  alt: "Ruby City",
  at: "50% 0%",
  zoom: 1,
};

const STONEWALL_PARTY: Picture = {
  src: "/img/photography/stonewall-action-launch-party-2025/724-small.webp",
  w: 480,
  h: 320,
  alt: "Stonewall Action launch party",
  at: "50% 35%",
  zoom: 1,
};

const HOME_PLACE_OVERRIDES: Record<string, Picture> = {
  "ruby-city": RUBY_SHOT,
  "stonewall-action": STONEWALL_PARTY,
};

const HOME_PLACE_IDS = [
  "say-s",
  "ruby-city",
  "stonewall-action",
  "bexar-county-democratic-party",
  "united-professional-organizers",
  "cinappses",
  "aust-surgical-society",
];

function named(item: Contribution, shot: ShotSpec): string {
  return shot.page ? `${item.title}, ${shot.page}` : item.title;
}

export function picturesOf(item: Project | Client): ProjectPictures {
  const shots = SHOTS[item.id];
  if (!shots) {
    if (!item.image) {
      return { wide: [], tall: [] };
    }
    const crop = OLDER[item.id] ?? { at: "50% 0%", zoom: 1 };
    return {
      wide: [
        {
          src: item.image,
          w: item.width || 900,
          h: item.height || 600,
          alt: item.title,
          at: crop.at,
          zoom: crop.zoom,
        },
      ],
      tall: [],
    };
  }
  return {
    wide: shots.map(shot => ({
      src: `/img/shots/${shot.name}.webp`,
      w: 1600,
      h: 1000,
      alt: named(item, shot),
      at: shot.at,
      zoom: shot.zoom,
    })),
    tall: shots
      .filter((shot): shot is ShotSpec & { phone: string } => Boolean(shot.phone))
      .map(shot => ({
        src: `/img/shots/${shot.name}-phone.webp`,
        w: 488,
        h: 975,
        alt: `${named(item, shot)} on a phone`,
        at: shot.phone,
        zoom: 1,
      })),
  };
}

export function leadSentence(text: string): string {
  return text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
}

function until(job: Job): string {
  if (!job.end) {
    return "";
  }
  const year = job.end.split(" ")[1];
  return year ? ` until ${year}` : "";
}

export interface HomePlace {
  id: string;
  title: string;
  url: string;
  did: string;
  pic: Picture;
}

export function homePlaces(): HomePlace[] {
  return HOME_PLACE_IDS.flatMap(id => {
    const client = clients.find(c => c.id === id);
    if (!client) {
      return [];
    }
    const matchingJobs = jobs
      .filter(job => job.company === client.title)
      .sort((a, b) => Number(Boolean(a.end)) - Number(Boolean(b.end)));
    const pic = picturesOf(client).wide[0];
    const did = [
      ...matchingJobs.map(job => `${job.title}${until(job)}`),
      ...(pic ? [matchingJobs.length > 0 ? "website" : "Website"] : []),
    ].join(", ");
    return [
      {
        id,
        title: client.title,
        url: client.url,
        did,
        pic: HOME_PLACE_OVERRIDES[id] ?? pic ?? RUBY_SHOT,
      },
    ];
  });
}

export function newestHighlights(): Highlight[] {
  const seen = new Set<string>();
  return highlights.filter(change => {
    if (seen.has(change.id)) {
      return false;
    }
    seen.add(change.id);
    return true;
  });
}

export const CIPHERMANIAC_STORY: StorySection[] = [
  {
    title: "Why I made it",
    words:
      "As a frequent organizer for the Pokémon Trading Card Game, I noticed several players confused and unknowledgeable about the broad ways decks can be composed, that many players wanted to have better access to information about decks down to the card level, and that nothing was filling that niche. Wanting to know this information myself, I created Ciphermaniac using public decklist information to serve my local community.",
  },
  {
    title: "How it works",
    words:
      "I utilize data from Limitless TCG, another popular database platform, for in-person and online events. For significant speed gain, I run a series of jobs once a day to translate complex decklist data into extremely lightweight JSON. This allows me to load an entire page and dynamically filter for very specific requests within milliseconds.",
  },
  {
    title: "What I learned",
    words:
      "Ciphermaniac taught me how to effectively market a tool, how to serve a community using a tool, and how to manage scope to prevent significant creep. As part of marketing, I learned how to interact, how to build a following within my community, and to remain responsive to that community. It also taught me complex systems architecture for a high-usage application.",
  },
];

const BASIC_ENERGY = "energy/basic";

export function cardImgSrc(card: Pick<LiveCard, "set" | "number">, size: "SM" | "LG"): string {
  return `https://r2.ciphermaniac.com/card-images/${card.set}/${card.set}_${card.number}_R_EN_${size}.avif`;
}

export function splitLiveCards(cards: LiveCard[]): { wall: LiveCard[]; top: LiveCard[] } {
  const filtered = cards.filter(card => card.category !== BASIC_ENERGY);
  return {
    wall: filtered.slice(0, 24),
    top: filtered.slice(0, 6),
  };
}
