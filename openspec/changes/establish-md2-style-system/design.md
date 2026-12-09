# Design

## Context

See `proposal.md` for the motivation. The Vue client already mounts Varlet and applies a custom MD2 palette from `vue-app/src/services/theme.ts`. `App.vue` holds the only non-scoped style block. Most views define their own page headers, filter panels, card padding, and corner radii.

The source audit found 109 `var-input` instances with the default floating-label space, 3 native buttons, 8 pages with hand-drawn surface panels, and 5 color tokens that do not resolve in the dark palette. This design builds a shared style layer on the existing Varlet setup.

## Goals / Non-Goals

**Goals:**

- Put typography, spacing, radii, layout widths, and semantic colors in one token layer.
- Make page headers, filter panels, and form fields use shared patterns.
- Complete the Varlet replacement for standard controls and surfaces.
- Make light and dark themes resolve every token used by shared styles.
- Keep current routes, actions, permissions, preferences, and accessibility behavior.

**Non-Goals:**

- Adding a web font dependency or font asset. The interface uses the device default font stack.
- Redesigning the theme palettes or the navigation hierarchy.
- Copying Discourse's layout, card appearance, or Bootstrap theme.
- Adding a visual regression service.
- Changing backend, API, or persisted preference behavior.

## Decisions

### Token layers

Add `vue-app/src/styles/tokens.css` and import it in `main.ts` before the application mounts. Move the base, shell, Markdown, focus, and shared page-layout rules from the `<style>` block in `App.vue` to `vue-app/src/styles/global.css`. `theme.ts` remains the owner of the light and dark palettes.

The token file owns values that do not change with the color scheme. The palette file owns HSL values. The token file owns the semantic aliases that resolve through those values.

The type entries below show size and line height in pixels, followed by weight.

| Group | Tokens | Values |
|---|---|---|
| Type roles | overline, caption, body-2, body-1, subtitle, title, headline, display, item-title | 12/16 500, 12/16 400, 14/20 400, 16/24 400, 16/24 500, 20/28 500, 24/32 500, 32/40 500, 18/22 600 |
| Weights | `--weight-regular`, `--weight-medium`, `--weight-emphasis` | 400, 500, 600 |
| Line heights | `--line-heading`, `--line-body`, `--line-reading` | 1.2, 1.5, 1.65 |
| Spacing | `--space-1` through `--space-7` | 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5 rem |
| Radii | `--radius-sm`, `--radius-md`, `--radius-pill` | 4, 8, 999 px |
| Layout | `--layout-wide`, `--layout-standard`, `--layout-form`, `--layout-auth`, `--measure` | 86, 72, 52, 36, 43 rem |
| Field height | `--control-height` | 44 px |

Use `rem` for type and spacing tokens. Media queries use literal rem values because custom properties do not work in media conditions.

### Font stack

Use `--ui-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", "Helvetica Neue", Arial, sans-serif` for all interface text. Do not load a webfont or name Roboto in the Vue styles. Android resolves `system-ui` to its device default, which may be Roboto, without a project font asset.

Named theme CSS sets `body` font-family. Apply the token on `html body` and `#app` so the named theme cannot replace it. The theme stylesheet remains loaded for colors.

Device fonts have different metrics. The type roles fix size, line height, weight, and letter spacing. Review long labels, control rows, and title wrapping at 320px and 1280px.

Replace the hardcoded Roboto stack in `EmbedPost.vue` with the shared token.

### Semantic color aliases

Add aliases that name the role instead of the palette entry.

| Alias | Resolves to |
|---|---|
| `--surface-page` | `--color-body` |
| `--surface-card` | `--color-surface-container-highest` |
| `--surface-panel` | `--color-surface-container` |
| `--surface-subtle` | `--color-surface-container-low` |
| `--text-primary` | `--color-text` |
| `--text-secondary` | `--color-on-surface-variant` |
| `--divider` | `--color-outline-variant` |
| `--status-danger-surface` | `--color-danger-container` |
| `--status-on-danger-surface` | `--color-on-danger-container` |

Add `--color-outline-variant` to both palettes in `theme.ts` as `hsla(var(--hsl-outline), 0.12)`. Replace every use of `--color-surface`, `--color-on-surface`, `--color-error-container`, and `--color-on-error-container` with the matching alias. Those names do not exist in Varlet's token set, so their current fallbacks stay light in dark mode.

Alternative: use the raw Varlet names in every page. Rejected because the page CSS becomes tied to palette names and the intent of each surface is harder to review.

### Typography and page headers

Every standard page title uses the display role at 32/40 and weight 500. At 40rem and below it uses 28/36. Section headings use the title role at 20/28 and weight 500. Item titles use the item-title role at 18/22 and weight 600. Body text uses body-1 at 16/24. Metadata uses body-2 at 14/20. Hints and overlines use the caption and overline roles at 12/16.

Add `vue-app/src/components/layout/PageHeader.vue`. It renders the eyebrow, `<h1 id="page-title" tabindex="-1">`, optional intro, optional metadata slot, and an actions slot. The header uses `display: flex`, `align-items: flex-start`, `gap: 1.5rem`, and `flex-wrap: wrap`. At 40rem it stacks into one column. This replaces the repeated `page-header` blocks in the standard pages.

Specialized headers, such as the post discussion heading, keep their own markup but consume the same type and spacing tokens. The placeholder page uses the display role and drops the 3.5rem clamp.

### Form fields

Use one external label model for text fields and selects. `LocalizedTextField.vue` keeps its label span and hint row, passes `:hint="false"` to `var-input`, and uses the placeholder only for an actual input example. `LocalizedSelect.vue` renders the label span that its current CSS already expects, passes `:hint="false"` to `var-select`, and uses a placeholder only for an empty multiple select or a search field.

Set the field-decorator non-hint margins in `tokens.css` so the control row reaches `--control-height`.

```css
--field-decorator-standard-normal-non-hint-margin-top: 10px
--field-decorator-standard-normal-non-hint-margin-bottom: 10px
```

The label uses 14/20 and weight 500. Hints and errors use 12/16. Label, control, and hint use a 8px gap. Form grids use a 16px gap. Filter rows use `align-items: flex-end` so the control bottoms share a baseline.

Date and time pickers keep their built-in hint string because they render full picker widgets with their own title row. Their wrapper uses the same label and gap tokens so the surrounding schedule form stays aligned.

Alternative: use Varlet's floating label for both text fields and selects. Rejected for this change because long translated labels can truncate in the floating position, and the current forms already place hint text and errors below the control. External labels handle long locales and preserve the existing form structure.

### Surfaces and Varlet replacements

Content cards continue to use `SpacedVarCard`. Remove page-level `--card-border-radius` overrides and set the shared card radius to `--radius-sm`. Card padding uses a compact 16px role or a roomy 24px role. The card background resolves through `--surface-card`.

Add `vue-app/src/components/layout/FilterPanel.vue`. It wraps `var-paper` with `variant="outlined"` and `:radius="4"`, plus the shared filter-panel padding and gap. Pages keep the semantic `<form>` around it. Profile headers and similar grouping panels use `var-paper` directly with the same surface class.

Replace `AdultConsentGate`'s native buttons and local section surface with `var-popup`, `SpacedVarCard`, and `var-button`. Replace the suggested-title button in `PostForm.vue` with a Varlet text button. Add `TopbarIconButton.vue` for the 48px round text buttons in the app bar and use it for menu, theme, notifications, invitations, avatar, and logout.

Documented custom compositions remain: Markdown output, media playback, iframe embeds, semantic links and headings, the navigation aside, and cursor pagination. These have no matching Varlet component or rely on browser semantics.

### Width roles and breakpoints

Assign pages to five width roles.

| Role | Width | Pages |
|---|---|---|
| wide | 86rem | HomeFeed, Communities, Community, MultiCommunity, MultiCommunities, Instances |
| standard | 72rem | Search, Profile, Notifications, Modlog, Reports, AccountSettings, AdminSettings, AdminUserDetail, CommunitySettings, MultiCommunitySettings, PendingFollows, CommunityInvitations, RegistrationApplications |
| form | 52rem | PostForm, CommunityForm, MultiCommunityForm, PrivateMessageCreate, Setup, Signup |
| auth | 36rem | Login, LoginReset, PasswordChange, VerifyEmail, OAuthCallback |
| reading | 43rem | PostDiscussion body, LegalInformation |

The application frame keeps its 86rem maximum. Each page applies its role through the shared page class. PostDiscussion keeps the standard outer width and limits the post body to the reading measure, so comments keep usable space.

Use five breakpoints: 30rem, 40rem, 48rem, 64rem, and 75rem. Replace the 480px and 760px queries. Two-column form grids collapse at 48rem, settings sidebars stack at 64rem, the navigation rail changes at 75rem, and the mobile header switches at 40rem.

### Theme completeness

Keep the current brand palettes and named theme overrides. Add the missing outline variant to both palettes. Replace the undefined status colors with the danger container tokens. Verify every background and text pair in both schemes.

Update `applyTheme` to set the `theme-color` meta value from the active primary color. Set the static value in `index.html` to the light primary `#a04042` so the first paint does not show the current purple `#6750a4`.

Add a focused test around the theme module and the localized controls.

- Assert that required semantic tokens exist in both palettes.
- Assert that `LocalizedTextField` and `LocalizedSelect` render a visible label and pass the non-floating hint mode.
- Scan the Vue source for the removed color names so they do not return.

### File ownership

| File | Responsibility |
|---|---|
| `vue-app/src/styles/tokens.css` | type, font stack, spacing, radius, layout, field-height, and semantic aliases |
| `vue-app/src/styles/global.css` | base elements, font application, shell, Markdown, focus, shared page classes |
| `vue-app/src/services/theme.ts` | palette values, named themes, theme-color update |
| `vue-app/src/components/layout/PageHeader.vue` | shared page title block |
| `vue-app/src/components/layout/FilterPanel.vue` | shared paper filter surface |
| `vue-app/src/components/layout/TopbarIconButton.vue` | shared 48px app-bar icon button |
| `vue-app/src/components/LocalizedTextField.vue` | external label text field |
| `vue-app/src/components/LocalizedSelect.vue` | external label select |
| `vue-app/src/views/EmbedPost.vue` | embed route font and surface |

## Risks / Trade-offs

- [Visual density changes on every page] -> Keep the current outer padding, review the eight representative pages at three widths, and adjust only shared tokens when a page needs more room.
- [External labels make forms taller than floating labels] -> Use 44px control rows and 8px label gaps, then check dense filter rows at 1280px.
- [Long translations overflow a control] -> Labels sit outside the control and can wrap. Check a long locale such as German or Finnish during acceptance.
- [Device font metrics vary by operating system] -> Check long labels, control rows, and title wrapping at 320px, 768px, and 1280px.
- [`var-paper` and card internals change between Varlet releases] -> Prefer public props and documented CSS variables, and keep deep selectors to a small set.
- [Dark-theme contrast still fails on a custom color] -> Add the token test and inspect every status surface in both schemes.
- [Page width changes move familiar content] -> Use the page map above and compare 1280px and 1440px layouts before merging.

## Migration Plan

1. Add the token and global style files, including the device font stack, and import them from `main.ts`.
2. Add the missing palette tokens, replace undefined color names, and update the theme-color meta value.
3. Update the localized field controls and add the shared PageHeader, FilterPanel, and TopbarIconButton components.
4. Migrate pages in groups: feeds, discussions, profiles, auth, settings, and administration.
5. Replace the remaining native buttons and hand-drawn surfaces, then update `docs-varlet-audit.md`.
6. Run the Vue tests, type check, production build, and the visual checklist.

Rollback is a normal source revert. This change has no data migration and no backend state.

## Open Questions

None.
