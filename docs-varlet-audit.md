# Varlet component audit

Scope: every Vue single-file component under `vue-app/src/views` and `vue-app/src/components`, including the shared application shell.

## Results

- Form fields and actions use Varlet components (`var-input`, `var-select`, `var-checkbox`, `var-uploader`, `var-date-picker`, `var-time-picker`, and `var-button`). Delete and moderation confirmations use the Varlet `Dialog` service.
- Repeated content and form surfaces use `var-card`, including posts, comments, notifications, embeds, administration sections, and empty states. CSS customizes VarCard tokens for spacing and MD2 shape; it does not draw substitute card surfaces.
- The application header uses `var-app-bar`; the mobile navigation scrim uses `var-overlay`; the Markdown editor uses `var-tabs` and `var-tab`.
- A source scan found no native `input`, `select`, `textarea`, or `button` elements in Vue templates. The remaining native confirmation prompts were replaced with Varlet Dialog.

## Intentional semantic compositions

- The responsive navigation panel is composed from a semantic `aside` and Vue Router links, with Varlet buttons and overlay. The installed VarletJS version has no drawer/navigation-drawer component that supports the required desktop rail and mobile modal behavior.
- Cursor pagination uses Varlet buttons. Its opaque backend cursors cannot be represented by Varlet's numbered-page pagination component.
- Native `form`, `fieldset`, `label`, headings, lists, links, `video`, `audio`, and `iframe` provide browser semantics or media playback/embed behavior; fields and actions inside forms use Varlet components. VarletJS has no equivalent media player or iframe component.
- The two `<article>` elements in `AdminSettings.vue` are compact semantic rows inside VarCards (emoji and OAuth provider lists), not independent card surfaces. They use Varlet buttons for their actions.
- Content markup produced by the Markdown renderer and ordinary anchors remain semantic HTML; they are content, not hand-built interactive widgets.
