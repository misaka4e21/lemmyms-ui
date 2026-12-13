# Proposal

## Why

Posts, comments, community descriptions, and site text can contain BBCode from Discourse and forum exports. The Vue renderer currently shows those tags as literal text, so quoted posts, code blocks, links, and spoilers read as markup. The fix belongs in the shared Markdown renderer so every existing content surface benefits without backend changes.

## What Changes

- Add a BBCode plugin to the Vue Markdown pipeline, ported from Discourse's markdown-it block and inline rules.
- Support `[b]`, `[i]`, `[u]`, `[s]`, `[url]`, `[email]`, `[img]`, `[code]`, `[quote]`, `[details]`, and `[spoiler]`.
- Render inline spoilers as blurred text that reveals on click or Enter. Use the same reveal behavior for block spoilers. Use the existing `spoiler` translation for the button label.
- Render quotes as blockquotes with an optional author line. Link the author to their profile and map Discourse's `post:` and `topic:` metadata to the corresponding comment and discussion.
- Keep the existing sanitize-html allowlist as the security boundary. Extend it only where BBCode output needs an allowed tag or attribute.
- Apply the plugin to `markdown` and `markdownWithoutImages`. The no-image variant continues to strip `[img]` output.
- Leave the editor toolbar and Markdown authoring behavior unchanged.
- Add no npm dependency, backend endpoint, route, or persisted preference.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `community-content-ui`: add a requirement that the shared Markdown renderer displays supported BBCode and provides accessible spoiler reveal behavior.

## Impact

Affected code includes `vue-app/src/services/markdown.ts`, a new BBCode parser module, `vue-app/src/components/MarkdownContent.vue`, a new spoiler component, `vue-app/src/styles/global.css`, and the Markdown service tests. No backend, API client, route loader, or translation bundle changes are required. The existing `spoiler` translation key is reused.
