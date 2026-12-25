# Design

## Context

See the backend change in `LemmyMultisite` for the cookie contract. The backend sets `installation_admin_jwt` with `Path=/api/v4/installation`, `HttpOnly`, `SameSite=Lax`, a one-day lifetime, and `Secure` on HTTPS.

The current client stores a bearer JWT in `sessionStorage`, sends it only with `Authorization`, and uses `credentials: "omit"` so deployment requests do not carry site cookies. Cookie authentication requires same-origin credentials instead.

## Goals / Non-Goals

**Goals:**

- Keep the installation session credential unavailable to JavaScript.
- Restore the session after reload through `/me` and keep it across tabs while valid.
- Preserve the existing panel, router, sign-out, password-change, and unauthorized behavior.

**Non-Goals:**

- Add cross-tab logout broadcasts.
- Read or write the installation cookie in JavaScript.
- Change site session behavior or site API requests.

## Decisions

### Use same-origin credentials with no token adapter

Remove `InstallationAdminLoginResponse` and the auth adapter token getter. `installationRequest` sends `credentials: "same-origin"` and only a JSON content type when a body exists. The unauthorized callback remains for authenticated operations. Login skips that callback so a rejected sign-in does not look like an expired session.

### Restore from the server on page entry

The session service keeps only the administrator view and a status in memory. On the first guard check, it calls `/me`. A 200 restores the administrator. A 401 or 403 clears memory and leaves the existing router redirect behavior in place. Logout, password change, and later unauthorized responses clear memory without browser storage.

## Risks / Trade-offs

- [Another tab keeps in-memory state until its next request] -> Every request sends the shared cookie and handles a 401 through the existing redirect path.
- [A reload or route entry makes one `/me` request] -> The guard skips site API calls and reuses the in-memory result within the page lifetime.
