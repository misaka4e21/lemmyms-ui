# Vue frontend deployment

The primary `Dockerfile` builds the client-rendered Vue application and serves
the fingerprinted Vite artifact with Nginx on port 80. Nginx also proxies
same-origin backend requests to LemmyMultisite. Build and run it with:

```sh
docker build -t lemmyms-ui .
docker run --rm -p 8080:80 -e LEMMY_BACKEND_ADDRESS=lemmy:8536 lemmyms-ui
```

`LEMMY_BACKEND_ADDRESS` is the backend's internal host and port without a
scheme; it defaults to `lemmy:8536`. Set it to the service name and port used
by the deployment network. The public ingress remains responsible for TLS and
must preserve the original host and forwarding headers when sending requests
to this frontend container.

The service serves real files directly, returns 404 for missing asset and
translation files, and falls back to `index.html` for client routes. The entry
document is revalidated and Vite fingerprinted assets receive immutable cache
headers. Nginx proxies `/api/`, `/pictrs/`, `/feeds/`, discovery, health, and
federation requests to the configured backend, preserving the original host,
cookies, and forwarding headers for tenant selection and authentication.

The frontend service contract is HTTP port 80. The public proxy can forward
application requests to this service after TLS and host routing. The frontend
Nginx sends ActivityPub requests to LemmyMultisite based on their accepted
media types. For overlapping `/c/`, `/u/`, `/m/`, `/post/`, and `/comment/`
URLs, ordinary browser requests reach the Vue router while federation requests
are proxied to the backend.

The Vue artifact stages the built-in theme and code-theme CSS, icon set, theme
list, manifest, service worker, `robots.txt`, and `/.well-known/security.txt`.
The generated service worker precaches the static app resources, uses the live
SPA entry for navigations with an offline fallback, and leaves API, media,
feeds, discovery, health, federation, and embed requests on the network. RSS
redirects point to backend feed paths, which the public reverse proxy must
route to LemmyMultisite through the frontend Nginx backend proxy. Set
`LEMMY_SITE_NAME`, `LEMMY_SITE_SHORT_NAME`,
`LEMMY_SITE_DESCRIPTION`, `LEMMY_SITE_THEME_COLOR`, and
`LEMMY_SITE_BACKGROUND_COLOR` as Docker build arguments to brand the static
manifest. `LEMMY_SITE_ICON_DIR` can point to a build-context directory with
the expected `icon-<size>x<size>.png` files. `LEMMY_UI_EXTRA_THEMES_FOLDER` can
point to a build-context directory of custom CSS themes. The outer
proxy's frame policy for `/embed/post/*` still needs a route-specific rule that
removes or overrides its restrictive frame header for that path.

If the public proxy routes all of `/.well-known/` to LemmyMultisite for
discovery, add an exact `/.well-known/security.txt` location to the frontend
upstream before that general rule. Keep WebFinger, NodeInfo, and other
discovery requests on the backend.

The outer proxy can apply this policy to embed requests while retaining the
other response security headers configured at the server level:

```nginx
location ~ ^/embed/post/[0-9]+$ {
    proxy_pass http://lemmyms_frontend;
    proxy_hide_header X-Frame-Options;
    add_header Content-Security-Policy "frame-ancestors *" always;
    add_header X-Content-Type-Options nosniff always;
    add_header X-XSS-Protection "1; mode=block" always;
}
```

This location defines its own `add_header` directives, so Nginx does not inherit
the server-level `X-Frame-Options: SAMEORIGIN`. Keep the normal ActivityPub
content negotiation and backend route locations ahead of the generic frontend
fallback.

GitHub Actions builds the primary `Dockerfile` on pull requests without
publishing. Branch pushes and `v*` tags publish
`ghcr.io/misaka4e21/lemmyms-ui` with branch or version and commit SHA tags. The
workflow checks out the translations submodule recursively. Keep the previously
deployed image tag available until staging parity checks pass and the release is
accepted; selecting its tag rolls back the frontend image.

## Release acceptance

After `pnpm build:vue`, verify the frontend service through the local service
and again through the public staging proxy. The build runs
`scripts/verify-vue-artifact.mjs` to check the output and Nginx route contract.
Run the read-only staging checks with values for a valid local post and its
ActivityPub object path:

```sh
export VUE_STAGING_URL=https://staging.example.test
export VUE_STAGING_POST_ID=42
export VUE_STAGING_AP_PATH='/post/<activitypub-object-id>'
pnpm check:vue-staging
```

The command checks:

- `/` and a nested route such as `/post/42/19` return HTML; refreshing the
  nested route still loads the SPA.
- A fingerprinted `/assets/*.js` request has a JavaScript content type and an
  immutable cache header. A missing fingerprinted file and a missing locale
  chunk return 404.
- `/manifest.webmanifest`, `/service-worker.js`, `/css/themelist`, theme CSS,
  `robots.txt`, and `/.well-known/security.txt` return their expected content
  types; `/service-worker.js` is registered and can use its offline app shell.
- `/feed`, `/c/example/feed`, `/u/example/feed`, and `/m/example/feed` redirect
  to backend RSS paths; the resulting feed is served as XML.
- `/api/`, `/pictrs/`, `/feeds/`, health and discovery paths reach the backend.
  HTML requests to overlapping content paths reach the SPA, while ActivityPub
  requests to those same paths reach LemmyMultisite.
- `/embed/post/42` renders the embed and has a framing policy that permits the
  documented use. Confirm the regular `X-Frame-Options` policy still applies
  to the rest of the site.

Keep the current production image available until these checks pass. Verify
rollback by restoring that image in staging before switching the public
frontend service.
