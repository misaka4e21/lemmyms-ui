# Tasks

## 1. Parser and rule registration

- [x] 1.1 Add `vue-app/src/services/bbcode.ts` with `parseBBCodeTag` for opening tags, closing tags, attributes with and without quotation marks, case-insensitive tags, and multiline trailing whitespace. Verify `pnpm test:vue -- bbcode.test.ts` covers each form.
- [x] 1.2 Add the `md.block.bbcode` and `md.inline.bbcode` registries, the block rule after `fence` with the paragraph, reference, blockquote, and list alternatives, and the inline tokenizer with the delimiter pairing pass before `fragments_join`. Verify `bbcode.test.ts` renders `[b]text[/b]` as a span and leaves an unclosed tag as text.
- [x] 1.3 Apply the plugin to both Markdown instances in `createMarkdown()` and verify `pnpm test:vue -- services.test.ts` shows formatted output for `[b]` and no change to the no-image policy.
- [x] 1.4 Document the supported tags and the spoiler reveal behavior in `docs/vue3-application.md`, and verify the documented tag list matches the rules registered in `bbcode.ts`.

## 2. Formatting, link, code, and quote handlers

- [x] 2.1 Register the `[b]`, `[i]`, `[u]`, and `[s]` wrap handlers and verify `services.test.ts` covers each tag and a nested pair.
- [x] 2.2 Register the `[url]` and `[email]` replace handlers with linkify validation, nested inline parsing, and the existing `rel` treatment. Verify `services.test.ts` covers a bare URL, a named URL, a URL containing `[b]`, an invalid URL, and an email address.
- [x] 2.3 Register the `[img]` replace handler and verify `renderMarkdown` emits an image while `renderMarkdownWithoutImages` removes the image.
- [x] 2.4 Register the `[code]` inline and block handlers and verify `services.test.ts` covers inline code, a multiline code block, and BBCode inside a Markdown code fence remaining verbatim.
- [x] 2.5 Register the `[quote]` before/after handler with author parsing, profile links for local and remote authors, `topic:` and `post:` permalinks, and multiline content. Verify `services.test.ts` covers an anonymous quote, a linked authored quote, topic-only and comment-only sources, and a nested quote.
- [x] 2.6 Register the `[details]` before/after handler and verify `services.test.ts` covers a titled summary and the content inside the disclosure.
- [x] 2.7 Add sanitization cases for a script element in quote content or an attribute and for a `javascript:` URL. Verify the rendered output contains no script element and no `javascript:` link.

## 3. Spoiler rendering and styles

- [x] 3.1 Register the `[spoiler]` wrap handlers for inline and block forms and verify `services.test.ts` renders `span.spoiler` for an inline pair and `div.spoiler` for a block pair.
- [x] 3.2 Add `vue-app/src/components/SpoilerContent.vue` with the hidden and revealed states, the button role, tab order, expanded state, localized label, `inert` and `aria-hidden` on hidden content, and click and keyboard toggles. Verify `pnpm test:vue -- MarkdownContent.test.ts` covers click reveal, Enter reveal, Space reveal, re-hide, and an interactive child that stays open.
- [x] 3.3 Update `MarkdownContent.vue` to render `SpoilerContent` for `span.spoiler` and `div.spoiler`, pass the inline flag, and use the reduced interaction when the spoiler is inside an anchor. Verify the component test covers inline, block, and link-wrapped spoilers.
- [x] 3.4 Add the `bbcode-b`, `bbcode-i`, `bbcode-u`, `bbcode-s`, and `spoiler-blurred` styles to `vue-app/src/styles/global.css`. Verify `pnpm build:vue` succeeds and `rg -n "spoiler-blurred" dist-vue` finds the compiled rule.

## 4. Integration checks

- [x] 4.1 Add regression cases to `services.test.ts` for instance links, local user mentions, the `::: spoiler` container, tables, task lists, and Markdown images. Verify `pnpm test:vue -- services.test.ts` passes.
- [x] 4.2 Run `pnpm test:vue`, `pnpm typecheck:vue`, and `pnpm build:vue`. Verify all three commands pass.
- [x] 4.3 Review a post that mixes Markdown, BBCode formatting, a quote, a details block, and an inline and block spoiler at 375px and 1280px in light and dark themes. Verify there is no horizontal overflow, the spoiler reveal works with pointer and keyboard input, and images still follow the media preference and adult consent state.
- [x] 4.4 Run `openspec validate render-discourse-bbcode --strict`. Verify the change validates.
