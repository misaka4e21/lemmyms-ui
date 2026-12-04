# Vue frontend acceptance results

## Public target recheck (2026-12-03)

The read-only staging script was rerun against `https://bbs.limonnur.party`
with post 1. Home and fingerprinted assets, direct-route fallback and missing
assets, PWA/theme resources, the tenant site API, and embed framing passed.
RSS redirects passed, but `/feeds/local.xml` again timed out after 15 seconds.
ActivityPub negotiation was skipped because the target reports federation
disabled. The target uses a self-signed certificate, so this one-off probe
disabled Node TLS verification. This does not complete the authenticated
route/action checks or staging cutover and rollback verification below.

Acceptance was run on 2026-11-24 against a freshly built static Vue artifact in
an isolated temporary Nginx server. Same-origin API and media requests passed
through the running Vite proxy to the configured LemmyMultisite target. Feed,
discovery, and ActivityPub routes were sent to the configured backend target.
The public frontend entry was not changed.

## Earlier local verification (2026-11-25)

- `vue-tsc --noEmit -p vue-app/tsconfig.json`, the Vite production build,
  service-worker generation, and static artifact verification passed.
- Vitest passed 76 tests across 21 files. The shell assertion for the unread
  count was updated to continue locating the count on the Varlet badge.
- Chromium navigation through search results, post deep links, refresh, and
  browser history passed. An unauthenticated protected-settings request
  redirected to login.
- A temporary server switched between the candidate artifact and the saved
  prior local artifact, then was restored to the candidate.
- Live authenticated account and administrative checks were not exercised.

## Internal federation verification (2026-11-29 to 2026-11-30)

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
  The updated public frontend now returns the relative `/feeds/local.xml`
  location through HTTPS as well.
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

The public `https://bbs.limonnur.party` frontend now returns 200 for the home
page, site API, embed page, and security.txt. The feed redirect is fixed, but
the local backend feed itself does not respond within 15 seconds. In contrast,
the community and user feeds return RSS data.

The public site reports `federation_enabled: false`, so ActivityPub requests
there return 404 by site configuration. The staging script now skips that
check for disabled instances; alpha, where federation is enabled, still passes
the ActivityPub negotiation check. Against the public site the script passes
5/6 checks, with only `/feeds/local.xml` timing out. Vue type checking also
found and fixed a string-literal inference error in the account language
options introduced by the latest localization change; type checking now passes.

These checks are partial acceptance, not the full route/action parity run. Task
7.1 remains open: the public local feed times out, cross-instance content
federation has not passed in this fixture, and the remaining route/action
inventory still needs exercising against the target backend. The production
cutover and rollback in task 7.2 remain unverified. Task 7.3 also remains open
because the Vue entry is not active in production and parity is incomplete.
