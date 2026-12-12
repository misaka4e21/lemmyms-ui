# Spec Delta

## MODIFIED Requirements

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
