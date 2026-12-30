# Setup API handoff

The demo setup is an in-memory draft. It collects a warehouse name, location, simulated data choice, crop name and finite positive starting weight in kg. No creation or pairing requests are sent.

Developer A must confirm the following before integration.

- Warehouse creation payload, location representation, ownership, validation and returned warehouse ID.
- Device registration and pairing flow, identifiers, authorization, warehouse association and registration status.
- Lot creation payload, warehouse/device associations, crop representation, kg precision, validation and returned lot ID.
- Authentication/session requirements, error responses and retry/idempotency behavior for each operation.
- How simulated readings are provisioned and which identifiers replace the single-lot v1 examples.

Existing v1 contracts stay in use for the current demo. Agree on future API examples before enabling setup submission.
