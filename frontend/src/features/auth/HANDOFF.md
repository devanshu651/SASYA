# Account access handoff

Phase 2C uses preview forms. No confirmed authentication contract was found in the workspace. Submissions are disabled and form submit events are prevented. Email and password stay in uncontrolled DOM inputs, which reset when the route unmounts.

Developer A must confirm the following before integration.

- Login and registration endpoints, methods, request fields and response examples.
- Validation rules, duplicate-account behavior and the shared error format.
- Session mechanism, expiration, renewal, logout and CORS requirements.
- Email verification and password recovery flow.
- The authenticated destination and account fields required for onboarding.

Integrate the confirmed contract through the central API client after agreement. Preview mode currently has no authentication network calls or credential persistence.
