# Varlet component audit

Scope: every Vue single-file component under `vue-app/src/views` and `vue-app/src/components`, including the shared application shell.

## Results

- Form fields and actions use Varlet components (`var-input`, `var-select`, `var-checkbox`, `var-uploader`, `var-date-picker`, `var-time-picker`, and `var-button`). Delete and moderation confirmations use the Varlet `Dialog` service.
- Repeated content and form surfaces use var-card, including feed posts, entity cards, embeds, administration sections, and empty states. Discussion comments and comment feeds use semantic thread rows with Varlet action buttons. Instance rows use semantic article elements with a Varlet chip for status. Selectable cards (feed posts and directory entity cards) request Varlet's native ripple through the SpacedVarCard `ripple` prop, so press feedback is Varlet-provided rather than a hand-written hover/active background. Static information rows keep no fake press feedback. CSS customizes VarCard tokens for spacing and MD2 shape; it does not draw substitute card surfaces.
- Filter panels, profile headers, and entity headers use an elevated var-paper with the shared FilterPanel wrapper or the shared .surface-panel class. Feed pages use FeedToolbar, which combines var-paper, var-segmented-buttons, localized selects, var-button, var-popup, and var-checkbox. These surfaces use the theme surface and elevation scale instead of page-local backgrounds, borders, and radii.
- The application header is a semantic header with a Varlet input for search, a navigation toggle, a single primary var-button for composition, NotificationMenu, and a Varlet avatar button that opens the full account menu. The account menu holds profile, notifications, invitations, settings, theme, language, and logout. The navigation toggle collapses or hides the desktop navigation and opens the mobile drawer. The mobile navigation scrim uses var-overlay; the Markdown editor uses var-tabs and var-tab.
- Directory pages use DirectoryPage, DirectoryToolbar, DirectoryGrid, DirectoryEntityCard, and ContextRail. DirectoryToolbar wraps a var-paper surface. DirectoryGrid is a two-column layout at 64rem and wider. DirectoryEntityCard wraps SpacedVarCard and clamps its summary.
- Search uses var-segmented-buttons for result types, a var-popup for scope, community, creator, title-only, and URL-only filters, and var-input and var-button for the search surface.
- Notifications use var-segmented-buttons for type tabs and var-list and var-cell for grouped rows. The profile more menu uses var-menu, and the management section uses a native details and summary disclosure with Varlet controls inside.
- Standard page titles use `PageHeader`, and app-bar icon actions use `TopbarIconButton`. Both components keep the shared typography, spacing, and 48px icon-button behavior.
- `LocalizedTextField` and `LocalizedSelect` use external labels and pass `hint="false"` to their Varlet controls. Their rows use the shared 44px control height and 8px label gap.
- A source scan found no native `input`, `select`, `textarea`, or `button` elements in Vue templates. The remaining native confirmation prompts were replaced with Varlet Dialog.

## Shared style layer

- `vue-app/src/styles/tokens.css` owns the MD2 type roles, spacing, radii, layout widths, control height, and the scheme-independent elevation roles (`--elevation-overlay`, `--elevation-drawer`, `--elevation-raised`). Component styles take box-shadow from these roles instead of restating a literal shadow.
- `vue-app/src/styles/global.css` owns base elements, the device default font stack, the application shell, Markdown, focus styles, and shared page classes. First-paint surface and text fallbacks stay on `body` so the page paints before `applyTheme` runs.
- `vue-app/src/services/theme.ts` is the single owner of every semantic color alias (--surface-*, --text-*, --divider, --status-*, --color-*). Divider borders, status text, and secondary text read these aliases inline (`var(--divider)`, `var(--color-danger)`, `var(--text-secondary)`, and so on) rather than through per-page literals or a parallel set of helper classes, so a role has one expression across the app.
- `vue-app/src/services/theme.ts` owns the light and dark palettes, named theme overrides, and the browser theme-color update, so a theme change repaints surfaces, borders, text, and the browser chrome from one place.

## Intentional semantic compositions

- The responsive navigation panel is composed from a semantic aside and a flat list of Vue Router links. The full navigation and icon rail use Varlet icons and badges. The mobile drawer adds a header with a Varlet toggle button and a user information card with a Varlet avatar and quick links. The full account menu stays on the top app bar avatar. The installed VarletJS version has no drawer/navigation-drawer component that supports the required desktop rail and mobile modal behavior.
- ContextRail uses a semantic aside and a native details/summary pair so the same cards can collapse below the main column on mobile without rendering twice. The cards inside remain Varlet cards.
- FeedItemActions keeps primary vote and save actions as compact Varlet buttons and places hide, report, block, read-state, and moderation actions in a Varlet menu.
- Cursor pagination uses Varlet buttons. Its opaque backend cursors cannot be represented by Varlet's numbered-page pagination component.
- Native `form`, `fieldset`, `label`, headings, lists, links, `video`, `audio`, and `iframe` provide browser semantics or media playback/embed behavior; fields and actions inside forms use Varlet components. VarletJS has no equivalent media player or iframe component.
- The `<article>` elements in `AdminSettings.vue` are compact semantic rows inside VarCards (emoji and OAuth provider lists), not independent card surfaces. Discussion and comment feeds also use semantic article rows for threaded comments. Instance rows use the same semantic pattern. Their actions use Varlet buttons.
- Content markup produced by the Markdown renderer and ordinary anchors remain semantic HTML; they are content, not hand-built interactive widgets.
- `PageHeader` renders the semantic `header` and `h1` inside the layout component. Its actions slot holds Varlet controls.
- The embed route keeps a compact `h1` because it renders inside another site. It uses the shared type and surface tokens, and it has no page navigation or app-bar controls.
