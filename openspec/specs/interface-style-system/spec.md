# interface-style-system Specification

## Purpose

Defines the shared visual system that keeps the Vue client's Material Design 2 hierarchy, spacing, surfaces, controls, and themes consistent across pages and viewports.

## Requirements

### Requirement: Shared design tokens define the interface scale
The interface SHALL take typography, line height, spacing, corner radius, layout width, and semantic color values from a shared design-token layer, and each such value SHALL have a single owning definition. A semantic color alias SHALL be declared in exactly one place, and page and component styles SHALL NOT redefine a token that the shared layer already owns. Page and component styles SHALL NOT introduce one-off values for a role that already has a token.

#### Scenario: Equivalent elements share a token
- **WHEN** two pages render the same role, such as a page title, caption, card, or form control
- **THEN** both use the same token values for size, spacing, radius, and color

#### Scenario: A new page uses an existing role
- **WHEN** a page adds a title, section heading, panel, or form field
- **THEN** it selects an existing role instead of defining a new local size or radius

#### Scenario: A semantic alias is defined once
- **WHEN** a semantic surface or text alias is needed by both the palette and the shared style layer
- **THEN** the alias is declared in a single owning file and other styles reference that declaration rather than restating it

### Requirement: Typography hierarchy is consistent across page types
The interface SHALL use one MD2 type scale for page titles, section headings, body text, captions, and overlines. Equivalent elements SHALL share font size, weight, line height, and spacing at each viewport. The interface SHALL use the device default font stack for all interface text.

#### Scenario: Compare two feed pages
- **WHEN** a user opens Home, Communities, or another feed page
- **THEN** the page title, eyebrow, and section headings use the same typography and spacing

#### Scenario: Compare a feed and a settings page
- **WHEN** a user moves between a feed and a settings page
- **THEN** the page title uses the shared title role and section headings use the shared heading role, with responsive sizes applied uniformly

#### Scenario: Use the device default font
- **WHEN** a page renders interface text under any theme
- **THEN** the text uses the device default font stack and no bundled webfont is loaded

### Requirement: Form controls share one label and alignment model
The interface SHALL use one label model for text fields, selects, date and time pickers, and other form controls. It SHALL align controls in a row on a common baseline and use consistent label, hint, and error spacing.

#### Scenario: Mixed text and select fields
- **WHEN** a form places a text field beside a select or date field
- **THEN** their labels, control bodies, hints, and error text align on the same rows and gaps

#### Scenario: Empty and focused text field
- **WHEN** a text field is empty, focused, or filled
- **THEN** its label and placeholder behavior matches the other controls and does not leave unused label space

#### Scenario: Narrow form
- **WHEN** a form is shown on a narrow viewport
- **THEN** controls stack without losing labels, hints, or error messages

### Requirement: Standard controls and surfaces use the component library
The interface SHALL use the installed VarletJS component for every standard button, input, select, checkbox, uploader, date or time picker, dialog, card, paper, tab, menu, badge, loading indicator, and pagination control. A custom implementation SHALL be used only when the library has no suitable component, and its exception SHALL be documented.

#### Scenario: Render a standard action
- **WHEN** a page presents a button, icon button, or form control
- **THEN** it uses the matching library component with the shared tokens, accessible label, and consistent size

#### Scenario: Render a panel or content surface
- **WHEN** a page presents a filter panel, profile header, card, or content surface
- **THEN** it uses the library's card or paper component instead of a locally drawn surface

#### Scenario: New custom control
- **WHEN** an interaction has no suitable library component
- **THEN** the custom control follows the shared tokens and accessibility behavior, and the exception is recorded

### Requirement: Surfaces follow one elevation and radius scale
Cards, panels, dialogs, menus, and other raised surfaces SHALL use a small shared radius and elevation scale. Content cards and interactive surfaces SHALL use the MD2 small radius. Feed posts, contextual-rail cards, and community or profile hero surfaces SHALL use MD2 elevation 1. Larger radii SHALL be limited to dialogs or intentionally round controls such as chips and avatars.

#### Scenario: Compare cards across pages
- **WHEN** a user opens feeds, discussions, profiles, and settings
- **THEN** content cards use the same corner radius and elevation treatment

#### Scenario: Open a dialog or menu
- **WHEN** a dialog, popup, or menu appears
- **THEN** its surface uses the shared surface role and its radius matches the shared large-surface role

#### Scenario: Render a pill-shaped control
- **WHEN** a control is a chip, badge, or avatar
- **THEN** its round shape is intentional and does not change the radius of buttons or cards

#### Scenario: Open a feed or contextual rail
- **WHEN** a feed post or contextual-rail card renders
- **THEN** it uses the MD2 small radius and elevation 1

### Requirement: Page layout uses a small set of width roles and breakpoints
The interface SHALL assign every page to a documented width role such as wide, standard, feed, discussion, directory, form, auth, or reading. Equivalent page types SHALL share a role. The social shell SHALL use shared navigation, rail, and content tokens, and responsive behavior SHALL use the shared breakpoint set.

#### Scenario: Open two pages with the same role
- **WHEN** a user opens two feed pages or two form pages
- **THEN** both use the same content width role and outer padding

#### Scenario: Read long-form content
- **WHEN** a discussion or legal page presents a long text column
- **THEN** the text is limited to the reading measure while the surrounding page keeps its layout role

#### Scenario: Resize the viewport
- **WHEN** the viewport crosses a shared breakpoint
- **THEN** navigation, filters, forms, and content reflow at that breakpoint instead of page-specific widths

#### Scenario: Open a feed beside the contextual rail
- **WHEN** a feed is shown at 75rem or wider
- **THEN** the feed uses its bounded content role between navigation and the contextual rail

#### Scenario: Open a directory page
- **WHEN** a search, community, multi-community, instance, or notification page is shown at 75rem or wider
- **THEN** the content uses the 720px directory role beside the contextual rail

#### Scenario: Collapse navigation at 80rem
- **WHEN** the viewport is below 80rem and at least 48rem
- **THEN** primary navigation uses the icon-rail role

### Requirement: Light and dark themes expose complete color tokens
Every color token used by shared styles and components SHALL resolve in both light and dark themes and in every named theme the frontend can select. The selectable theme set SHALL match the themes the Vue build actually loads, and the interface SHALL NOT offer or bundle a theme that is not resolved by that set. Theme changes SHALL update page surfaces, cards, panels, borders, text, and the browser theme color without leaving light-only fallbacks visible.

#### Scenario: Switch to dark theme
- **WHEN** a user selects a dark theme
- **THEN** page background, cards, panels, dialogs, borders, and text use dark-theme values with readable contrast

#### Scenario: Use an error or status surface
- **WHEN** the interface shows an error, warning, success, or informational surface
- **THEN** its background and text use the matching semantic theme tokens in both themes

#### Scenario: Browser chrome follows the theme
- **WHEN** the active theme changes
- **THEN** the document theme color matches the active palette

#### Scenario: Select a named theme
- **WHEN** a user selects a supported named theme
- **THEN** every semantic surface, text, and status token resolves through that theme with no light-only fallback visible

#### Scenario: Theme set matches loaded assets
- **WHEN** the theme selector lists available themes
- **THEN** each listed theme has a matching theme definition the Vue build loads, and no unloaded theme is offered

### Requirement: Style changes preserve interaction and accessibility
Visual normalization SHALL keep every existing action, localized label, keyboard path, focus indicator, and responsive behavior. Styling SHALL NOT hide or disable a control that was available before the change.

#### Scenario: Keyboard navigation
- **WHEN** a user tabs through a page after the style update
- **THEN** focus remains visible and reaches the same actions in a usable order

#### Scenario: Localized labels
- **WHEN** the interface language changes
- **THEN** labels, hints, errors, and buttons still fit their controls and remain readable

#### Scenario: Narrow viewport
- **WHEN** a page is used at a mobile width
- **THEN** all existing actions remain reachable and text does not overflow its surface

### Requirement: Interactive controls give consistent Material feedback
Every standard interactive Varlet surface that represents a primary action or a selectable row SHALL provide Material press feedback, and the interface SHALL present a consistent focus indicator for those controls. Ripple, press, hover, and focus states SHALL behave the same for equivalent controls across pages.

#### Scenario: Activate a card or primary action
- **WHEN** a user presses a selectable card or a primary Varlet action
- **THEN** the control shows Material press feedback rather than a bare color change

#### Scenario: Compare equivalent controls across pages
- **WHEN** the same kind of interactive control appears on two pages
- **THEN** its press and focus feedback matches between the pages

#### Scenario: Keyboard reaches an interactive control
- **WHEN** a user tabs to a standard interactive control
- **THEN** the control shows the shared focus indicator and remains operable

### Requirement: The shared style layer owns repeated visual patterns
Repeated visual patterns, such as divider rules, status text colors, and elevation shadows, SHALL be expressed through shared tokens or shared style helpers rather than restated with literal values in individual component styles. Component styles SHALL NOT hardcode hex colors, corner radii, or shadows for a role the shared layer already defines.

#### Scenario: A page draws a divider or status color
- **WHEN** a component renders a row divider, an error, warning, or success label
- **THEN** it uses the shared token or helper instead of a literal hex value with a fallback

#### Scenario: A themed surface must follow the active theme
- **WHEN** a route such as an embed renders a background, text, or accent color
- **THEN** those colors resolve through the semantic theme tokens so the surface follows light, dark, and named themes

#### Scenario: A pattern repeats across components
- **WHEN** the same border, shadow, or radius rule appears in several component styles
- **THEN** it is factored into a shared class, mixin, or token and the component styles reference it

### Requirement: Loading and pending controls are visible and usable
The interface SHALL show a visible loading indicator for startup, client navigation, and paginated list requests. Loading indicators SHALL use the installed component library and localized accessible text. Pagination controls SHALL be disabled while their request is pending and re-enabled after success or failure.

#### Scenario: Startup or navigation is pending
- **WHEN** the client is starting or waiting for a route
- **THEN** a visible loading indicator is shown and announced as a status

#### Scenario: Pagination request is pending
- **WHEN** the user requests another page
- **THEN** the pagination controls are disabled and show a loading state
- **AND** they become usable after the request resolves or fails

#### Scenario: Loading indicator runs with reduced motion
- **WHEN** the user has enabled reduced motion
- **THEN** loading feedback remains visible without relying on animation
