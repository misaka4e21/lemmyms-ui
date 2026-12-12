# Design

## Context

See proposal.md for the motivation and specs/community-content-ui/spec.md for the behavior contract.

`vue-app/src/services/markdown.ts` owns the client Markdown pipeline. `createMarkdown()` builds `markdown` and `markdownWithoutImages` with `html: true`, `linkify: true`, `breaks: true`, and the existing sub, sup, footnote, ruby, bidi, CJK, highlight, spoiler container, instance link, and mention rules. `renderMarkdown` renders with markdown-it and runs the result through `sanitize-html`. `MarkdownContent.vue` converts the sanitized HTML into VNodes and replaces `img` nodes with `VarletImage`.

The current renderer has no BBCode rules. `[b]text[/b]` and `[quote]...[/quote]` appear as literal text. `[url]https://example.org[/url]` keeps the tags and linkifies the inner URL. `[list][*]one[*]two[/list]` renders `[*]` through the Markdown emphasis rule, which produces stray `<em>` elements. The deployment target is the Vue SPA built by `Dockerfile.vue`, so this work stays in `vue-app`.

Discourse implements BBCode as two markdown-it rulers plus a tag registry. `parseBBCodeTag` parses opening, closing, and attribute forms. The block ruler is inserted after `fence` and declares paragraph, reference, blockquote, and list as alternatives. The inline ruler pushes tokens and records delimiters under a `bb:<tag>` marker. A pass before `fragments_join` pairs the delimiters and rewrites the opening and closing tokens. The spoiler plugin registers `[spoiler]` for inline and block rulers and adds a client blur and reveal handler.

The available rule names in markdown-it 14.3.3 are `table, code, fence, blockquote, hr, list, reference, html_block, heading, lheading, paragraph` for blocks, `text, linkify, newline, escape, backticks, strikethrough, emphasis, link, image, autolink, html_inline, entity` for inline, and `balance_pairs, strikethrough, emphasis, fragments_join` for inline ruler2.

## Goals / Non-Goals

**Goals:**

- Parse the agreed tag set in the shared client renderer.
- Preserve Markdown code blocks, inline code, links, mentions, and existing sanitization.
- Give inline and block spoilers an accessible reveal interaction.
- Keep the change inside the Vue rendering layer.
- Cover the parser and spoiler interaction with tests in the existing vitest setup.

**Non-Goals:**

- Adding `[list]`, `[color]`, `[size]`, `[font]`, `[center]`, `[table]`, `[hr]`, or Discourse's `[excerpt]`, `[wrap]`, and `[grid]`.
- Rendering BBCode in post titles.
- Changing the editor toolbar or teaching the editor to produce BBCode.
- Server-side rendering, the legacy webpack client, or other Lemmy clients.
- Adding an npm dependency, backend endpoint, route, or preference.

## Decisions

### Port the Discourse parser into a local module

Add `vue-app/src/services/bbcode.ts` with `parseBBCodeTag`, a block rule, an inline rule, and a registry of tag handlers. Export one plugin function that `createMarkdown()` applies to both Markdown instances.

The port keeps Discourse's delimiter approach. The inline tokenizer checks for a leading `[` and a registered tag, then pushes a text token with `meta: "bbcode"` and records a delimiter with marker `bb:<tag>`. The pairing pass walks `state.delimiters`, matches open and close entries, and rewrites the text tokens into `bbcode_<tag>_open` and `bbcode_<tag>_close` tokens or calls a wrap, replace, or before/after handler. Unclosed tags stay as text.

Alternatives considered:

- A regular expression preprocessor that rewrites BBCode to Markdown or HTML before markdown-it runs. Rejected because it would parse tags inside fenced code and inline code, and it would not preserve nested BBCode inside `[url]`.
- A third-party BBCode package. Rejected because the project needs markdown-it token integration, stable sanitization, and a small tag set. The port is several hundred lines and stays under the existing sanitizer.

### Register the block rule after `fence` and the inline rule at the end

The block rule runs after `fence` with `alt: ["paragraph", "reference", "blockquote", "list"]`. This lets `[quote]`, `[code]`, `[details]`, and block `[spoiler]` start at a line boundary inside paragraphs, blockquotes, and lists while leaving fenced code alone. The inline rule is pushed at the end of the inline ruler, and the pairing pass runs before `fragments_join`.

The inline order keeps Markdown link and image rules ahead of BBCode. A reference definition such as `[b]: https://example.com` can still claim `[b]` as a link label. That is an edge case, and the tests will pin the chosen precedence. A backslash before the tag, as in `\[b]`, is consumed by the Markdown escape rule before the BBCode tokenizer sees it.

### Keep the tag handlers small

| Tag | Output | Handler |
| --- | --- | --- |
| `[b]`, `[i]`, `[u]`, `[s]` | `span.bbcode-b`, `span.bbcode-i`, `span.bbcode-u`, `span.bbcode-s` | wrap |
| `[url]` | `a` with a validated URL | replace |
| `[email]` | `a` with `mailto:` | replace |
| `[img]` | `img` | replace |
| `[code]` | `code` inline or `pre > code` block | replace |
| `[quote]` | `blockquote.bbcode-quote` with an optional `.bbcode-quote-author` line | before/after |
| `[details]` | `details > summary` plus content | before/after |
| `[spoiler]` | `span.spoiler` inline or `div.spoiler` block | wrap |

The `[url]` handler parses its content with `md.inline.parse` so nested tags such as `[url][b]text[/b][/url]` keep working. URL validation reuses `md.linkify.matchAtStart` and falls back to `https://` for bare hosts. A value that linkify cannot match produces no link.

The `[quote]` handler reads the default attribute, takes the first comma-separated field as the author, and uses the `username:` field when present. It treats `topic:` as a local post ID and `post:` as a local comment ID. The author is emitted as a `user-link` to `/u/<encoded author>`, with the author text escaped by the Markdown renderer. A `bbcode-quote-source` permalink points to `/post/<topic>/<post>` when both IDs exist, `/post/<topic>` for a topic alone, and `/comment/<post>` for a comment alone.

`[details]` uses the existing `details` and `summary` tags. The default attribute becomes the summary text.

### Keep sanitize-html as the boundary

The parser runs before sanitization. The existing allowlist already covers `span`, `blockquote`, `div`, `details`, `summary`, `code`, `pre`, `a`, and `img`, and it allows `class`, `title`, and `aria-label` on every tag. No `data-*` attributes are emitted. The quote author and source are user links. Link `rel` values come from the existing `transformTags.a` rule, and `allowedSchemes` rejects non-HTTP link and image sources. The `markdownWithoutImages` policy strips `img` and `picture` from BBCode output the same way it strips Markdown images.

The spoiler control attributes (`role`, `tabindex`, `aria-expanded`, `aria-label`, `inert`, and `aria-hidden`) are added by the Vue component after sanitization. They do not need allowlist entries.

### Render spoilers through a Vue component

`MarkdownContent.vue` already walks the sanitized HTML tree. When it sees a `span` or `div` with class `spoiler`, it renders `SpoilerContent.vue` with the original children and an `inline` flag.

`SpoilerContent` keeps a `revealed` ref. The hidden state renders the wrapper with `role="button"`, `tabindex="0"`, `aria-expanded="false"`, an `aria-label` from the existing `spoiler` translation, and the `spoiler-blurred` class. The content wrapper receives `inert` and `aria-hidden="true"` so links and images inside the spoiler cannot take focus or be read by assistive technology. The revealed state removes `role`, `inert`, and `aria-hidden`, sets `aria-expanded="true"`, and removes the blur class.

Click and Enter toggle the state. Space is also accepted because the wrapper has button semantics. While the spoiler is blurred, a click anywhere in the control reveals the content and prevents a child link from navigating. When the spoiler is revealed, a click on an interactive child such as a link or image does not hide it. A click with a text selection also leaves it visible. This follows Discourse's behavior and keeps a reader from losing their place.

When `MarkdownContent` is already inside an anchor, the inline spoiler renders as a blurred `span` without the button role or tabindex. The link stays the only focusable control, and a click on the link reveals the spoiler. This avoids a button nested inside a link.

Alternative: render block spoilers as `details` and `summary`. Rejected because inline spoilers are common, and `details` is block level. The blur and reveal behavior works for both forms.

### Style the new markup in the shared Markdown styles

Add the `bbcode-b`, `bbcode-i`, `bbcode-u`, and `bbcode-s` rules to `vue-app/src/styles/global.css`. Add `spoiler-blurred` with `filter: blur(0.5em)`, a pointer cursor, and `transform: translateZ(0)` for Safari. Blur images at `1em`, and reduce the blur on hover and focus. The quote author line uses the existing caption type role and muted text color.

No transition is required. The state change is immediate, and there is no motion that needs a reduced-motion override.

### Test at the service and component layers

Extend `vue-app/src/services/services.test.ts` with renderer cases for each tag, nested tags, unclosed tags, escaped tags, fenced code, `[url]` with nested `[b]`, quote authors, details, image removal, and sanitization. Add `vue-app/src/components/MarkdownContent.test.ts` with a Vue `createApp` mount for the spoiler click, Enter, re-hide, interactive child, and link wrapper cases. The existing tests use `createApp`, and this file does the same.

## Risks / Trade-offs

- Registered tags can collide with literal square brackets or Markdown reference labels. Tests will record the precedence, and authors can escape a tag with a backslash. The tag set stays small to limit the collisions.
- The inline rule runs after the Markdown link rule, so a reference definition that uses a registered tag name can win over BBCode. Moving the rule earlier would risk consuming normal Markdown links. The chosen order follows Discourse.
- Inline spoilers inside links use a reduced interaction to avoid nested buttons. They reveal on a link click but cannot be toggled from the keyboard as a separate control. This is a rare content shape, and the alternative is invalid interactive nesting.
- `[details]` without a title renders an empty summary. This matches Discourse. Authors can supply a title with `[details=Title]`.
- The port adds several hundred lines of parser code. The tag registry and the service tests keep the surface bounded, and the code follows an implementation that already handles nested and unclosed tags.
- `html: true` means a raw `<span class="spoiler">` in post text also receives the reveal interaction. That is consistent with the renderer's existing raw HTML policy and stays inside the sanitizer allowlist.
- The blur effect does not hide the text from the DOM. The `inert` attribute removes it from the accessibility tree and the tab order while hidden. A reader can still reveal it with a click or a key press.

## Migration Plan

This change has no persisted data, route, or API change. Deploying the updated Vue bundle enables BBCode rendering for existing content. Rollback is a revert of the renderer and component changes. There is no feature flag or staged rollout.
