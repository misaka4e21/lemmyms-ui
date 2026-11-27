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
