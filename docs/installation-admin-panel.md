# Deployment administration panel

The Vue client includes a deployment administration panel for LemmyMultisite operators. It runs at `/installation` with its sign-in page at `/installation/login` on the same origin as the site frontend. The panel does not require an enabled local site and does not load the social navigation shell, site account state, unread polling, or post composer.

## Operator setup

Provide the initial deployment administrator through the backend environment variables `LEMMY_INSTALLATION_ADMIN_USERNAME` and `LEMMY_INSTALLATION_ADMIN_PASSWORD`. The backend creates that account when both variables are present and the username does not already exist. There is no public bootstrap form. Further administrators can be created from the panel after sign-in.

The frontend image already proxies `/api/` to LemmyMultisite and serves the SPA for `/installation` and `/installation/login`. Any outer reverse proxy must forward those routes to the frontend service on the same origin. A dedicated administration domain or DNS entry is optional. Operators can restrict `/installation` and `/api/v4/installation/` at the outer proxy when they want path isolation.

The deployment administration API is documented in the backend repository at `docs/installation-administration.md`.

## Session behavior

The deployment login sets a host-only `installation_admin_jwt` cookie with `Path=/api/v4/installation`, `HttpOnly`, `SameSite=Lax`, a one-day lifetime, and `Secure` when the deployment uses HTTPS. The login response body contains no token. Browser code does not read the cookie or store a deployment token in `sessionStorage` or `localStorage`.

Deployment requests use same-origin browser credentials and do not add an `Authorization` header. The cookie path keeps the installation credential off site API requests. A site `jwt` cookie can still reach `/api/v4/installation/*` because its path is `/`, and the backend ignores it for installation authentication. A site session does not authorize the panel.

The panel restores its in-memory state through `/api/v4/installation/me` when a deployment route loads. Closing a tab no longer ends the session, and other tabs validate the shared cookie on load. The panel clears its in-memory session after sign-out, a rejected session response, or a successful password change. Sign-out revokes only the current backend session. A password change revokes every session for the current administrator, so the panel returns to `/installation/login` with a notice to sign in again. Logout and password change clear the cookie through the backend. Other tabs clear when their next request returns unauthorized.

## Panel sections

The panel exposes six URL-addressable sections through the `tab` query parameter.

| Section | `tab` value | Operations |
| --- | --- | --- |
| Sites | `sites` | List all sites including disabled ones, load site detail, create a site, enable or disable a site, change a hostname, set or clear a site SMTP connection and sender, remove a site, and review removed hostnames. |
| Administrators | `admins` | List deployment administrators, create another administrator, delete another administrator, and open the current password-change dialog. |
| Settings | `settings` | Read installation email sources, per-site email overrides, and startup-only settings. Set or clear the installation SMTP connection and fallback sender. |
| Instance denylist | `denylist` | List global denials with expiry state, add a denial with an optional expiration, and delete a denial. |
| Media cleanup | `media` | Review the cursor-paginated media deletion queue and retry selected entries or all pending entries. |
| Audit log | `audit` | Review the cursor-paginated deployment audit log and redacted details. |

Device or server checks remain authoritative. Hostname changes, local-hostname denials, last-administrator protection, and SMTP validation are reported from backend responses. A successful site removal deletes site-owned data and permanently reserves the hostname. The panel does not offer a restore control.

Email settings do not display stored SMTP connection strings. Connection and sender controls support keeping a field unchanged, writing a new value, or clearing the database override. Setting one field omits the other from the request.

The site detail card provides separate controls for the site SMTP connection and sender. An administrator can enter a replacement connection, clear the site connection, change the sender, or clear the site sender so it inherits the installation SMTP sender. Stored connection strings are never displayed. Each action submits only its own field, and unchanged fields are omitted. A successful update refreshes the site detail and list from the backend response. A failed update keeps the last confirmed values and shows the backend error.

The panel intentionally leaves operations the backend does not expose to the backend and operator tooling. These include session lists for other administrators, password resets for other administrators, site restore, arbitrary media purge, and runtime changes to startup-only settings such as the bind address, pictrs, object storage, worker counts, or logging.

## Verification checklist

- Open `/installation` and `/installation/login` directly on the deployment origin, both with a normal site and with no enabled site.
- Confirm browser network traffic from deployment pages contains no `/api/v4/site` or site account requests.
- Confirm deployment API requests use same-origin credentials, add no `Authorization` header, carry the `installation_admin_jwt` cookie, and leave no deployment token in browser storage.
- Confirm site API requests do not carry `installation_admin_jwt` and do not treat it as site authorization.
- Keep a site session open in one tab and a deployment session in another. Confirm each session works only in its own administration area.
- Exercise site provisioning, lifecycle changes, site SMTP updates and clears, site removal, administrator creation and deletion, email updates and clears, instance denials, media retries, audit pagination, sign-out, and password-change session revocation.
