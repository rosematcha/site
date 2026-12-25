import { existsSync, readFileSync, statSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import events from "./src/data/photos.json";

const LEAD_PROJECTS = ["ciphermaniac", "events", "balatro3ds", "bexarvoting"];
const pages = new Set([
  "/projects",
  ...LEAD_PROJECTS.map(id => `/projects/${id}`),
  "/resume",
  "/photos",
  "/guestbook",
  ...events.map(event => `/photos/${event.id}`),
]);
const site = new URL("../_site/", import.meta.url);
const exists = path => existsSync(new URL(`.${path}`, site));

function notFound(response) {
  response.statusCode = 404;
  response.setHeader("content-type", "text/html");
  response.end(readFileSync(new URL("404.html", site)));
}

function serve(path, url, request, response, next) {
  if (pages.has(path)) {
    request.url = `${path}.html${url.search}`;
    next();
    return;
  }
  const index = exists(`${path}/index.html`);
  if (index && !url.pathname.endsWith("/")) {
    response.statusCode = 301;
    response.setHeader("location", `${path}/${url.search}`);
    response.end();
    return;
  }
  if (index) {
    request.url = `${path}/index.html${url.search}`;
    next();
    return;
  }
  if (exists(path) && !statSync(new URL(`.${path}`, site)).isDirectory()) {
    next();
    return;
  }
  notFound(response);
}

function route(request, response, next) {
  const url = new URL(request.url || "/", "http://preview");
  const path = url.pathname.replace(/\/$/, "");
  if (request.method === "POST" && !path) {
    response.statusCode = 503;
    response.end("Forms require Netlify hosting.");
    return;
  }
  if (path === "/work") {
    response.statusCode = 301;
    response.setHeader("location", "/projects");
    response.end();
    return;
  }
  if (!path || path.startsWith("/.netlify") || path.startsWith("/@")) {
    next();
    return;
  }
  serve(path, url, request, response, next);
}

const routePreviews = {
  name: "static-route-previews",
  configurePreviewServer(server) {
    server.middlewares.use(route);
  },
};

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), routePreviews],
  publicDir: isSsrBuild ? false : "public",
  build: { emptyOutDir: false, manifest: !isSsrBuild },
  preview: {
    host: "127.0.0.1",
    port: 5479,
    strictPort: true,
    allowedHosts: ["botan.tail843dce.ts.net"],
    proxy: {
      "/.netlify/functions/get-guestbook-entries": {
        target: "https://rosematcha.com",
        changeOrigin: true,
      },
      "/.netlify/functions/get-ciphermaniac-cards": {
        target: "https://rosematcha.com",
        changeOrigin: true,
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5479,
    strictPort: true,
    allowedHosts: ["botan.tail843dce.ts.net"],
    proxy: {
      "/.netlify/functions/get-guestbook-entries": {
        target: "https://rosematcha.com",
        changeOrigin: true,
      },
      "/.netlify/functions/get-ciphermaniac-cards": {
        target: "https://rosematcha.com",
        changeOrigin: true,
      },
    },
  },
}));
