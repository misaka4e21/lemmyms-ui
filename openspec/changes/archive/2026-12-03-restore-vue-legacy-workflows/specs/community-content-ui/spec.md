## ADDED Requirements

### Requirement: Post editing preserves available fields and moderator authority
The frontend SHALL expose legacy post edit fields permitted to the current user and submit moderator edits through the backend's moderator operation.

#### Scenario: Moderator edits another person's post
- **WHEN** an authorized moderator edits and saves another person's post
- **THEN** the frontend submits the moderator edit and displays the saved post or the backend error

#### Scenario: Owner edits post attributes
- **WHEN** an owner edits supported attributes including language, tags, or adult-content status
- **THEN** the frontend retains unchanged attributes and persists the requested changes

### Requirement: Discussion supports comment views and context
The frontend SHALL support the legacy tree and flat comment views, contextual comment permalinks, and loading additional replies for a comment.

#### Scenario: Open a comment permalink
- **WHEN** a user opens a comment permalink
- **THEN** the selected comment and its available discussion context are displayed and identified

#### Scenario: Load replies
- **WHEN** a user requests more replies under a comment
- **THEN** the frontend adds the returned replies to that comment without duplicating existing entries or discarding the current discussion

#### Scenario: Change comment view
- **WHEN** a user switches between tree and flat views
- **THEN** the discussion uses the chosen view and preserves it in the URL

### Requirement: Users choose comment language
The frontend SHALL allow users to select an available language when creating or editing a comment and retain the existing selection when editing.

#### Scenario: Submit a comment language
- **WHEN** a user chooses a language and saves a comment
- **THEN** the chosen language is submitted with the comment and the saved result or error is shown

### Requirement: Markdown composition supports inline media and emoji
Supported Markdown editors SHALL provide emoji selection and inline image or video upload, including pasting media where the legacy editor supports it.

#### Scenario: Insert uploaded media
- **WHEN** a user uploads or pastes a supported file into an enabled editor
- **THEN** the resulting media reference is inserted at the editing position, or an upload error is shown without losing the text

#### Scenario: Insert emoji
- **WHEN** a user selects an available standard or site custom emoji
- **THEN** the editor inserts its corresponding text or media reference at the editing position

### Requirement: Post composition offers link assistance
The frontend SHALL provide legacy link metadata suggestions, related posts, and archive links while composing a post.

#### Scenario: Enter a valid post URL
- **WHEN** a user enters a valid URL
- **THEN** the frontend offers an available suggested title and related posts, and presents the supported archive links

#### Scenario: Metadata lookup fails
- **WHEN** metadata or related-post lookup fails
- **THEN** the user can continue composing and submit the post without losing entered content
