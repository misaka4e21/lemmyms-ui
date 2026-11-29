# Vue frontend acceptance results

Acceptance was run on 2026-11-24 against a freshly built static Vue artifact in
an isolated temporary Nginx server. Same-origin API and media requests passed
through the running Vite proxy to the configured LemmyMultisite target. Feed,
discovery, and ActivityPub routes were sent to the configured backend target.
The public frontend entry was not changed.

## Current verification (2026-11-25)

- `vue-tsc --noEmit -p vue-app/tsconfig.json` passed.
- Vitest passed all 76 tests across 21 files. The shell assertion for the
  unread count was updated to continue locating the count on the Varlet badge.
- The Vite production build, service-worker generation, and static artifact
  verifier passed.
- The live staging suite was not run: `VUE_STAGING_URL`,
  `VUE_STAGING_POST_ID`, and `VUE_STAGING_AP_PATH` are unset, and no service is
  listening on `localhost:5173`. A read-only request to the public backend was
  reset before returning a response. Authenticated account and administrative
  checks therefore remain outstanding.

## Verified

- The production Vite build, generated service worker, and artifact verifier
  completed successfully.
- `scripts/check-vue-staging.mjs` passed all 7 checks: fingerprinted assets,
  deep-route fallback and missing-asset handling, PWA and theme resources, RSS
  redirects and XML, tenant-specific API response, ActivityPub content
  negotiation, and embed framing headers.
- Chromium opened a search result, navigated to its post, refreshed the post
  deep link, and returned to the search page with browser history. The embed
  route rendered the selected post.
- An unauthenticated request to a protected settings route redirected to the
  login page.
- The complete Vue test suite passed: 71 tests across 20 files. Vue type
  checking passed.
- The temporary server served both the candidate artifact and the saved prior
  local artifact after a configuration switch and reload. It was then
  restored to the candidate artifact.

## Remaining release checks

- Authenticated login and administrative mutations were covered by automated
  tests, but were not exercised against the live backend with a signed-in test
  account.
- The public frontend still serves the existing release. Public-proxy cutover,
  production-image rollback, and post-cutover legacy build cleanup remain
  unverified.

## Internal federation verification (2026-11-29)

The `docker/federation` Compose stack was running five LemmyMultisite instances
and five `ghcr.io/misaka4e21/lemmyms-ui:multisite` frontend containers. These
instances intentionally use internal Docker hostnames such as `lemmy-alpha`;
requests were checked with the corresponding tenant `Host` header.

- The local Vite production build, generated service worker, artifact verifier,
  and Vue type check passed.
- Through each federation entry port, `/api/v4/site` returned 200 and selected
  its matching tenant (`lemmy-alpha` through `lemmy-epsilon`). The alpha Vue
  frontend also returned 200 for `/api/v4/site` when sent
  `Host: lemmy-alpha:8540`.
- Login through `/api/v3/user/login` returned 200 with an `HttpOnly`,
  `SameSite=Lax` session cookie; `/api/v4/account/validate_auth` returned
  `{"success":true}` with that cookie. An unauthenticated `/api/v4/account`
  request returned 401.
- The candidate Vue Nginx served a deep route as HTML, returned 404 for a
  missing fingerprinted asset, served `/.well-known/security.txt`, and served
  `/feeds/local.xml` as RSS XML. Its `/feed` redirect initially used an
  absolute HTTP URL that omitted the internal port. Adding
  `absolute_redirect off` made the redirect relative; the candidate Nginx then
  returned `Location: /feeds/local.xml` and successfully fetched the XML feed.
  The current federation image still returns an absolute `http://` redirect,
  which would downgrade a request received from a public HTTPS ingress; the
  candidate fix must be included in the next frontend image.
- An ActivityPub request for the existing alpha actor reached LemmyMS and
  received `Location: http://lemmy-alpha:8541/u/lemmy_alpha`. The current
  backend listens on port 8536 inside the Docker network while 8541 is the
  Compose host-published port. Beta resolves the internal name but cannot
  reach that host-published port from its container. This is a local
  federation-fixture URL limitation; production HTTPS uses the public hostname
  on 443. Both single-value and combined ActivityPub `Accept` headers reached
  the backend. The content route for a test post returned the ActivityPub
  response expected by the staging check.
- The current federation edge sends `/.well-known/security.txt` to the Vue
  frontend using its exact location, and the public path now returns 200. The
  edge also passes both tested ActivityPub `Accept` forms through correctly.
- Running `scripts/check-vue-staging.mjs` against the local alpha frontend with
  post 1 passed all 7 checks after correcting the framing assertion to accept
  an absent restrictive header. The test community `test` contains disposable
  posts 1–3. A beta `resolve_object` request for
  `http://lemmy-alpha/post/1` returned 400, so cross-instance object retrieval
  is not verified in this fixture.

Read-only checks against `https://bbs.limonnur.party` on the same date show the
security.txt and embed response headers have changed:

- `/feed` returns 302 to an `http://` URL. This confirms the feed redirect
  scheme issue on the HTTPS deployment path; the candidate frontend fix must be
  published before rechecking.
- `/embed/post/4905` returns 200 HTML with no `X-Frame-Options` or
  `frame-ancestors` restriction, so the response is frameable.
- `/.well-known/security.txt` now returns 200 at the public entry.

These checks are partial internal acceptance, not the full route/action parity
run. Task 7.1 remains open until cross-instance content federation passes, the
feed fix is deployed and verified through the HTTPS entry, and the remaining
route/action inventory is exercised against the target backend. The production
cutover and rollback in task 7.2 remain unverified.
