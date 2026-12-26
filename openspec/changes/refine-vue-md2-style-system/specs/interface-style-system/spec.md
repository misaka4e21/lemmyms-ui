# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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

