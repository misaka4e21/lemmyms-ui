# Design

## Context

See `proposal.md` for motivation. `InstallationSitesPanel.vue` loads the site list and requests a selected site's detail before rendering the detail card. The Settings panel already provides separate Set and Clear controls for installation SMTP values and treats absent, string, and `null` fields distinctly. The deployment service wraps authenticated `/api/v4/installation/*` requests with `credentials: "omit"` and no-store caching.

The site detail view currently displays `smtp_configured` and `smtp_from_address` as read-only values. The backend returns no connection string, so the UI can show the configured state but must ask for a replacement connection value.

## Goals / Non-Goals

**Goals:**

- Let a deployment administrator set or clear site SMTP overrides from the site detail card.
- Submit only the field the administrator acts on, and keep connection credentials out of rendered text and browser storage.
- Keep confirmed detail and list data visible when a request fails, and reset drafts when the selected site changes.

**Non-Goals:**

- Display or prefill a stored SMTP connection string.
- Add site SMTP controls to the Settings tab, the site creation form, or site administrator settings.
- Add a test-email action, a new route, or site admin client types.
- Change the established site, installation database, and config file precedence.

## Decisions

### Add one typed service operation

Add `InstallationSiteEmailUpdate` with optional nullable `smtp_connection` and `smtp_from_address` fields, plus `updateInstallationSiteEmail(id, request)` sending `PUT /api/v4/installation/sites/{id}/email`. The TypeScript optional properties encode absent versus `null` without changing the shared installation settings request type.

### Use separate connection and sender forms

The connection form uses a password input and separate Set and Clear actions. A successful Set or Clear empties the connection input because the stored value is never returned. The sender form prefills the selected site's sender, enables Save only when the trimmed value is non-empty and differs from the confirmed sender, and enables Clear only when the site has a sender override. An empty site sender displays an inheritance hint for installation settings.

Separate forms follow the existing Settings panel pattern. They also keep an edit to the sender from resending a typed connection value and limit each request to one field. Each action sends only its own field, with `null` for Clear.

### Treat the backend response as the confirmed state

On success, replace the selected site and matching list row with the returned `InstallationSiteView`, update the sender draft, and clear the connection draft. On failure, keep the previous confirmed site data, keep the draft for correction, and show the backend error. The selected site ID guards against late detail responses and the panel's pending lock disables all site mutations while a request runs.

Selecting another site, clearing the selection after removal, or starting a new detail load resets the connection draft and initializes the sender draft from that site's confirmed value. No connection draft is retained across sites.

### Preserve the existing deployment session boundary

The new operation uses the existing deployment request helper, so the deployment token continues to be sent only to `/api/v4/installation/*` requests with no site cookies. Connection values remain in component input state only and never appear in notices, errors, URL parameters, or browser storage.

## Risks / Trade-offs

- [A credential remains in component memory after a failed request] → Keep it only in the password input for correction, clear it on success, site switch, or component unmount, and never copy it to status text or storage.
- [Accidentally overwriting the other SMTP field] → Use separate actions and build request bodies with one property per submission.
- [A late response shows the wrong site] → Increment the detail request sequence on every selection and apply completed mutations only to the matching selected site.
- [A failed mutation hides confirmed data] → Preserve the last confirmed site detail and list entries, and show the backend error separately.
- [Frontend is deployed before the backend route exists] → Deploy the matching backend change first and keep backend validation errors visible in the panel.

## Migration Plan

Deploy the backend endpoint before this frontend change. No local storage or route migration is required. Rolling back removes the site SMTP controls while existing site overrides remain in the backend.

## Open Questions

None.
