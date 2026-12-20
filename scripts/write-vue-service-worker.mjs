import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const output = join(process.cwd(), "dist-vue");
const files = [];

function collect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collect(path);
    else if (entry.isFile() && relative(output, path) !== "service-worker.js")
      files.push(path);
  }
}

collect(output);
files.sort();
const digest = createHash("sha256");
const urls = files.map(path => {
  const name = relative(output, path).split(sep).join("/");
  digest.update(name);
  digest.update(readFileSync(path));
  return `/${name.split("/").map(encodeURIComponent).join("/")}`;
});
const cacheName = `lemmy-vue-${digest.digest("hex").slice(0, 16)}`;
const source = `const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(urls)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("lemmy-vue-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const protocolPath = /^\\/(c|u|m|post|comment)(?:\\/|$)/.test(url.pathname);
  const installationPath = url.pathname === "/installation" || url.pathname.startsWith("/installation/");
  if (/^\\/(api|pictrs|feeds|nodeinfo|\\.well-known|health|federation|inbox|activities|objects)(?:\\/|$)/.test(url.pathname) || url.pathname.startsWith("/embed/post/") || (protocolPath && request.mode !== "navigate")) return;
  if (request.mode === "navigate") {
    if (installationPath) {
      event.respondWith(fetch(request));
      return;
    }
    event.respondWith(fetch(request).catch(() => caches.match("/index.html")));
    return;
  }
  event.respondWith(caches.match(request).then(response => response || fetch(request)));
});
`;

writeFileSync(join(output, "service-worker.js"), source);
