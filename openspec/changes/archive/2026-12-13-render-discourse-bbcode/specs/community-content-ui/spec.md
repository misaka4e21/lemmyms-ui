# Spec Delta

## ADDED Requirements

### Requirement: Markdown content renders supported BBCode
The client MUST render the supported BBCode tags in Markdown content, including `[b]`, `[i]`, `[u]`, `[s]`, `[url]`, `[email]`, `[img]`, `[code]`, `[quote]`, and `[details]`. Unsupported tags SHALL not be interpreted as BBCode, unmatched open tags SHALL remain visible as text, and the existing sanitization policy SHALL remain the security boundary.

#### Scenario: Render inline formatting
- **WHEN** content contains `[b]text[/b]`, `[i]text[/i]`, `[u]text[/u]`, or `[s]text[/s]`
- **THEN** the client displays the formatted text without the surrounding tags

#### Scenario: Render links and images
- **WHEN** content contains `[url]...[/url]`, `[url=...]...[/url]`, `[email]...[/email]`, or `[img]...[/img]`
- **THEN** the client displays a link or image subject to the existing link and image policy

#### Scenario: Render a quote block
- **WHEN** content contains `[quote="author"]...[/quote]`
- **THEN** the client displays a blockquote without the surrounding tags, with an optional author line that links to the author's profile and to the quoted post or comment when `topic:` or `post:` metadata is present

#### Scenario: Leave unmatched tags literal
- **WHEN** content contains a BBCode open tag without a matching close tag
- **THEN** the client shows the tag text and does not create the formatted element

#### Scenario: Keep code blocks verbatim
- **WHEN** a code fence or inline code span contains BBCode tags
- **THEN** the client displays the code content without parsing those tags

#### Scenario: Sanitize BBCode output
- **WHEN** BBCode content or attributes contain disallowed markup such as a script element
- **THEN** the client removes the disallowed markup before rendering

### Requirement: BBCode spoilers reveal on activation
The client MUST render inline and block `[spoiler]` content as hidden content that reveals on click or Enter. A revealed spoiler SHALL remain readable text, and its control MUST expose its expanded state to assistive technology.

#### Scenario: Reveal an inline spoiler
- **WHEN** a user activates an inline `[spoiler]` control
- **THEN** the hidden content becomes visible and the control reports that it is expanded

#### Scenario: Reveal a block spoiler with the keyboard
- **WHEN** focus is on a block `[spoiler]` control and the user presses Enter
- **THEN** the hidden content becomes visible

#### Scenario: Hide a revealed spoiler
- **WHEN** a user activates a revealed spoiler outside an interactive child element and without a text selection
- **THEN** the content becomes hidden again
