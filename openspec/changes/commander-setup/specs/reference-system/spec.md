## ADDED Requirements

### Requirement: REF-04

The API SHALL let pages from its configured site origins read its responses across origins, for GET requests without credentials, and SHALL grant no other origin that access.

#### Scenario: The site asks for suggestions

- **WHEN** a page on a configured site origin requests system suggestions from the API
- **THEN** the response names that origin as allowed, so the browser lets the page read it.

#### Scenario: Another origin asks

- **WHEN** a page on an origin that is not configured requests any API endpoint
- **THEN** the response grants that origin no cross-origin access.

#### Scenario: A request carries credentials or another method

- **WHEN** a cross-origin request from a configured origin asks to send credentials, or uses a method other than GET
- **THEN** the API's preflight response does not allow it.
