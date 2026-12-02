# legal-information-ui Specification

## Purpose

Gives visitors access to the legal information configured by the site administrator.

## Requirements

### Requirement: Display site legal information
The frontend SHALL display the site's configured legal information at the legal route and present loading, empty, and error states.

#### Scenario: Open legal information
- **WHEN** a visitor opens the legal route on a site with legal information
- **THEN** the frontend renders the configured information
