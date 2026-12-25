# Spec Delta

## MODIFIED Requirements

### Requirement: Deployment session is isolated from site sessions
Sign-in SHALL use the deployment login operation and the same-origin HttpOnly installation cookie. Authenticated requests SHALL use same-origin browser credentials and MUST NOT add an Authorization header or store a deployment token in browser storage. The client MUST NOT read the cookie. A site session MUST NOT authorize deployment routes, and the deployment cookie MUST NOT authorize site requests. The panel SHALL restore the session through `/me`, keep it across reloads and tabs while valid, and clear in-memory state after sign-out, password change, or an unauthorized response.

#### Scenario: A site session opens the panel
- **WHEN** the browser has a site session but no deployment session and opens `/installation`
- **THEN** the deployment sign-in page renders
- **AND** the site session is not used for deployment requests

#### Scenario: A deployment session is present during site requests
- **WHEN** the client sends a site API request in a browser that also has a deployment session
- **THEN** the installation cookie path keeps it off the site API request
- **AND** the client does not add the installation credential as site authorization

#### Scenario: Deployment session is rejected
- **WHEN** a deployment request returns unauthorized because the session expired or was revoked
- **THEN** the client clears its in-memory deployment session
- **AND** redirects to `/installation/login`

#### Scenario: Token stays out of URLs and non-deployment requests
- **WHEN** the browser renders deployment routes or sends deployment requests
- **THEN** no deployment token appears in route paths, query strings, page content, `sessionStorage`, `localStorage`, or request headers

#### Scenario: Reload restores the cookie session
- **WHEN** the browser refreshes `/installation` while the installation cookie is valid
- **THEN** the client validates the session through `/api/v4/installation/me`
- **AND** renders the deployment panel without site API requests
