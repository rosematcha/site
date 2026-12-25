// Each route's page, prerendered: the built shell with the route's markup (src/entry-server.tsx, built to dist-ssr) in #root
// and its title, OG tags and canonical; plus 404.html, sitemap.xml and _redirects.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";

const { render } = await import(new URL("../dist-ssr/entry-server.js", import.meta.url).href);
const output = new URL("../../_site/", import.meta.url);
const shell = await readFile(new URL("index.html", output), "utf8");
const events = JSON.parse(await readFile(new URL("../src/data/photos.json", import.meta.url), "utf8"));
const portfolio = JSON.parse(await readFile(new URL("../src/data/portfolio.json", import.meta.url), "utf8"));
const LEAD_IDS = ["ciphermaniac", "events", "balatro3ds", "bexarvoting"];

const leadRoutes = LEAD_IDS.map(id => {
  const project = portfolio.projects.find(item => item.id === id);
  return {
    path: `/projects/${id}`,
    title: `${project.title} · rosematcha · Reese Lundquist`,
    image: project.image,
  };
});

const routes = [
  { path: "/", title: "rosematcha · Reese Lundquist" },
  ...["Projects", "Resume", "Photos", "Guestbook"].map(title => ({
    path: `/${title.toLowerCase()}`,
    title: `${title} · rosematcha · Reese Lundquist`,
  })),
  ...leadRoutes,
  ...events.map(event => ({
    path: `/photos/${event.id}`,
    title: `${event.title} ${event.year} · rosematcha · Reese Lundquist`,
    image: event.photos.find(photo => photo.id === event.coverId).src,
  })),
];

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function head(route) {
  const url = `https://rosematcha.com${route.path}`;
  let html = shell.replace(/<title>[^<]*<\/title>/, `<title>${escape(route.title)}</title>`);
  for (const [property, value] of [
    ["og:title", route.title],
    ["og:url", url],
    ["og:image", route.image ? `https://rosematcha.com${route.image}` : "https://rosematcha.com/img/portraits/me-camera.webp"],
  ]) {
    html = html.replace(new RegExp(`(<meta[^>]*property="${property}"[^>]*content=")[^"]*(")`), `$1${escape(value)}$2`);
  }
  return html.replace(/(<link[^>]*rel="canonical"[^>]*href=")[^"]*(")/, `$1${url}$2`);
}

const manifest = JSON.parse(await readFile(new URL(".vite/manifest.json", output), "utf8"));
const main = manifest["index.html"].file;

function chunks(key, out = new Set()) {
  const entry = manifest[key];
  if (!entry || out.has(entry.file) || entry.file === main) return out;
  out.add(entry.file);
  for (const k of entry.imports ?? []) chunks(k, out);
  return out;
}

const pageOf = path => {
  if (path === "/") return "Home";
  if (path.startsWith("/photos/")) return "Set";
  if (path.startsWith("/projects/")) return "Project";
  return { "/projects": "Projects", "/resume": "Resume", "/photos": "Photos", "/guestbook": "Guestbook" }[path] ?? "NotFound";
};

const preloads = path =>
  [...chunks(`src/pages/${pageOf(path)}Page.tsx`)].map(file => `<link rel="modulepreload" crossorigin href="/${file}">`).join("\n    ");
const page = (html, path) =>
  html.replace("</head>", `  ${preloads(path)}\n  </head>`).replace('<div id="root"></div>', `<div id="root">${render(path)}</div>`);

for (const route of routes) {
  const file = new URL(route.path === "/" ? "index.html" : `${route.path.slice(1)}.html`, output);
  await mkdir(new URL(".", file), { recursive: true });
  await writeFile(file, page(head(route), route.path));
}

const missing = head({ path: "/404", title: "Page not found · rosematcha · Reese Lundquist" })
  .replace(/\s*<link[^>]*rel="canonical"[^>]*>/, "")
  .replace(/\s*<meta[^>]*property="og:url"[^>]*>/, "");
await writeFile(new URL("404.html", output), page(missing, "/404"));
await writeFile(
  new URL("sitemap.xml", output),
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(route => `<url><loc>https://rosematcha.com${escape(route.path)}</loc></url>`).join("")}</urlset>\n`
);

const fallbacks = await readFile(new URL("../public/_redirects", import.meta.url), "utf8");
const exactRoutes = routes.filter(route => route.path !== "/").map(route => `${route.path} ${route.path}.html 200`);
await writeFile(new URL("_redirects", output), exactRoutes.join("\n") + "\n" + fallbacks);
await rm(new URL(".vite/", output), { recursive: true });
