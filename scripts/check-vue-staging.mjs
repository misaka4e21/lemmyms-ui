import assert from "node:assert/strict";

const base = process.env.VUE_STAGING_URL;
const postId = process.env.VUE_STAGING_POST_ID;
const activityPubPath = process.env.VUE_STAGING_AP_PATH;

for (const [name, value] of Object.entries({
  VUE_STAGING_URL: base,
  VUE_STAGING_POST_ID: postId,
  VUE_STAGING_AP_PATH: activityPubPath,
})) {
  if (!value) throw new Error(`${name} must be set for staging acceptance.`);
}

const origin = new URL(base);
assert.ok(
  origin.protocol === "https:" ||
    ["localhost", "127.0.0.1"].includes(origin.hostname),
  "staging URL must use HTTPS (except loopback)",
);
assert.match(
  postId,
  /^\d+$/,
  "VUE_STAGING_POST_ID must be a numeric Lemmy post id",
);
assert.ok(
  activityPubPath.startsWith("/") && !activityPubPath.startsWith("//"),
  "VUE_STAGING_AP_PATH must be a same-origin path",
);
assert.equal(
  new URL(activityPubPath, origin).origin,
  origin.origin,
  "ActivityPub path must remain on the staging origin",
);

const failures = [];
let checks = 0;

async function check(name, callback) {
  checks += 1;
  try {
    await callback();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push({ name, error });
    console.error(
      `FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

async function request(path, options = {}) {
  return fetch(new URL(path, origin), {
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
    ...options,
  });
}

const home = await request("/");
assert.equal(home.status, 200, "home page must return HTTP 200");
assert.match(home.headers.get("content-type") ?? "", /text\/html/i);
const homeHtml = await home.text();

await check("home page and fingerprinted application assets", async () => {
  assert.match(homeHtml, /<html/i);
  const js = homeHtml.match(/src="(\/assets\/[^\"]+\.js)"/)?.[1];
  const css = homeHtml.match(/href="(\/assets\/[^\"]+\.css)"/)?.[1];
  assert.ok(js && css, "entry HTML must reference fingerprinted JS and CSS");
  for (const [path, mime] of [
    [js, /javascript/i],
    [css, /text\/css/i],
  ]) {
    const response = await request(path);
    assert.equal(response.status, 200, `${path} must return HTTP 200`);
    assert.match(response.headers.get("content-type") ?? "", mime);
    assert.match(response.headers.get("cache-control") ?? "", /immutable/i);
  }
});

await check("direct route fallback and missing asset status", async () => {
  const route = await request(`/post/${encodeURIComponent(postId)}`);
  assert.equal(route.status, 200);
  assert.match(route.headers.get("content-type") ?? "", /text\/html/i);
  assert.match(await route.text(), /<html/i);
  const missing = await request("/assets/__vue_staging_missing__.js");
  assert.equal(missing.status, 404);
  assert.doesNotMatch(
    await missing.text(),
    /id="app"|\/assets\/index-[^"\s]+\.js/i,
  );
});

await check("PWA, theme and plain-text resources", async () => {
  const expectations = [
    ["/manifest.webmanifest", /application\/manifest\+json|application\/json/i],
    ["/service-worker.js", /javascript/i],
    ["/css/themelist", /application\/json/i],
    ["/assets/css/themes/litely.css", /text\/css/i],
    ["/assets/css/code-themes/atom-one-light.css", /text\/css/i],
    ["/robots.txt", /text\/plain/i],
    ["/.well-known/security.txt", /text\/plain/i],
  ];
  for (const [path, mime] of expectations) {
    const response = await request(path);
    assert.equal(response.status, 200, `${path} must return HTTP 200`);
    assert.match(
      response.headers.get("content-type") ?? "",
      mime,
      `${path} has an unexpected content type`,
    );
  }
});

await check("RSS redirects and backend feed response", async () => {
  const redirects = [
    ["/feed", "/feeds/local.xml"],
    ["/u/staging-probe/feed", "/feeds/u/staging-probe.xml"],
    ["/c/staging-probe/feed", "/feeds/c/staging-probe.xml"],
    ["/m/staging-probe/feed", "/feeds/m/staging-probe.xml"],
  ];
  for (const [path, location] of redirects) {
    const response = await request(path);
    assert.equal(response.status, 302, `${path} must return HTTP 302`);
    assert.equal(
      new URL(response.headers.get("location") ?? "", origin).pathname,
      location,
    );
  }
  const feed = await request("/feeds/local.xml");
  assert.equal(feed.status, 200, "local feed must reach the backend");
  assert.match(feed.headers.get("content-type") ?? "", /(?:rss|atom|xml)/i);
  assert.match(await feed.text(), /<(?:rss|feed)(?:\s|>)/i);
});

let federationEnabled = false;
await check("same-origin API reaches the selected Lemmy tenant", async () => {
  const response = await request("/api/v4/site", {
    headers: { accept: "application/json" },
  });
  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /application\/json/i,
  );
  const data = await response.json();
  assert.ok(
    data.site_view?.site,
    "site API response must include the selected instance",
  );
  federationEnabled = data.site_view.local_site?.federation_enabled === true;
});

if (federationEnabled) {
  await check("ActivityPub negotiation stays on the backend", async () => {
    const apiPath = activityPubPath.startsWith("/")
      ? activityPubPath
      : `/${activityPubPath}`;
    const html = await request(apiPath, { headers: { accept: "text/html" } });
    assert.equal(html.status, 200);
    assert.match(html.headers.get("content-type") ?? "", /text\/html/i);
    const ap = await request(apiPath, {
      headers: { accept: "application/activity+json, application/ld+json" },
    });
    assert.equal(ap.status, 200);
    assert.match(
      ap.headers.get("content-type") ?? "",
      /activity\+json|ld\+json/i,
    );
  });
} else {
  console.log("SKIP ActivityPub negotiation: federation is disabled on target");
}

await check("post embed renders with an external framing policy", async () => {
  const response = await request(`/embed/post/${encodeURIComponent(postId)}`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/i);
  assert.match(await response.text(), /<html/i);
  assert.doesNotMatch(
    response.headers.get("x-frame-options") ?? "",
    /deny|sameorigin/i,
  );
  const frameAncestors = response.headers
    .get("content-security-policy")
    ?.match(/frame-ancestors\s+([^;]+)/i)?.[1];
  assert.ok(
    !frameAncestors || !/^'(?:none|self)'$/i.test(frameAncestors.trim()),
    "embed CSP must not restrict framing to self or prohibit it",
  );
});

if (failures.length) {
  console.error(`${failures.length}/${checks} staging checks failed.`);
  process.exitCode = 1;
} else {
  console.log(`${checks} staging checks passed against ${origin.origin}.`);
}
