import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const output = join(root, "dist-vue");
const read = path => readFileSync(join(root, path), "utf8");
const exists = path => existsSync(join(output, path));
const index = readFileSync(join(output, "index.html"), "utf8");
const manifest = JSON.parse(
  readFileSync(join(output, "manifest.webmanifest"), "utf8"),
);
const themes = JSON.parse(
  readFileSync(join(output, "css", "themelist"), "utf8"),
);
const serviceWorkerPath = join(output, "service-worker.js");
const serviceWorker = readFileSync(serviceWorkerPath, "utf8");
const robots = readFileSync(join(output, "robots.txt"), "utf8");
const nginx = read("deploy/vue-nginx.conf");

assert.ok(
  index.includes("/manifest.webmanifest"),
  "application manifest link is missing",
);
for (const [, asset] of index.matchAll(
  /(?:src|href)="(\/assets\/[^\"]+\.(?:js|css))"/g,
)) {
  assert.ok(
    exists(asset.slice(1)),
    `HTML references a missing build asset: ${asset}`,
  );
  assert.match(
    asset,
    /-[A-Za-z0-9_-]{6,}\.(?:js|css)$/,
    `asset is not fingerprinted: ${asset}`,
  );
}

for (const icon of manifest.icons ?? []) {
  assert.ok(
    icon.src.startsWith("/assets/icons/"),
    `manifest icon is not local: ${icon.src}`,
  );
  assert.ok(exists(icon.src.slice(1)), `manifest icon is missing: ${icon.src}`);
}
for (const theme of themes)
  assert.ok(
    exists(`assets/css/themes/${theme}.css`),
    `theme CSS is missing: ${theme}`,
  );
for (const path of [
  "robots.txt",
  ".well-known/security.txt",
  "service-worker.js",
  "manifest.webmanifest",
  "css/themelist",
  "assets/css/code-themes/atom-one-light.css",
  "assets/icons/favicon.svg",
]) {
  assert.ok(exists(path), `required static resource is missing: ${path}`);
}

assert.match(serviceWorker, /request\.mode === "navigate"/);
assert.match(serviceWorker, /caches\.match\("\/index\.html"\)/);
assert.ok(
  serviceWorker.includes(
    'url.pathname === "/installation" || url.pathname.startsWith("/installation/")',
  ),
  "service worker must identify installation navigation paths",
);
assert.ok(
  serviceWorker.includes("if (installationPath) {"),
  "service worker must branch before the cached site-shell fallback",
);
assert.match(
  serviceWorker,
  /\(api\|pictrs\|feeds\|nodeinfo\|\\\.well-known\|health\|federation\|inbox\|activities\|objects\)/,
);
assert.match(serviceWorker, /protocolPath && request\.mode !== "navigate"/);
assert.match(serviceWorker, /startsWith\("\/embed\/post\/"\)/);
new Function(serviceWorker);
assert.match(robots, /^Disallow: \/installation$/m);

assert.match(nginx, /listen 80;/, "frontend service must listen on port 80");
assert.match(
  nginx,
  /absolute_redirect off;/,
  "proxy redirects must preserve the external scheme and port",
);
assert.match(nginx, /default_type application\/manifest\+json/);
assert.match(nginx, /default_type application\/javascript/);
assert.match(nginx, /default_type application\/json/);
assert.match(nginx, /location = \/robots\.txt[\s\S]*?default_type text\/plain/);
assert.match(
  nginx,
  /location = \/\.well-known\/security\.txt[\s\S]*?default_type text\/plain/,
);
assert.match(nginx, /max-age=31536000, immutable/);
assert.match(nginx, /try_files \$uri =404;/);
assert.match(nginx, /try_files \$uri \$uri\/ \/index\.html;/);
assert.match(nginx, /location = \/feed \{ return 302 \/feeds\/local\.xml; \}/);
assert.match(read("vue-app/src/router.ts"), /path: "\/embed\/post\/:post_id"/);
assert.match(read("vue-app/src/services/api.ts"), /new LemmyHttp\(""/);

console.log("Vue static artifact and deployment configuration verified.");
