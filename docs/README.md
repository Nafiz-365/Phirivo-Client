# Phirivo documentation

Phirivo is maintained as two applications: a Next.js client and an Express API. This documentation describes the current implementation in both repositories.

## Architecture guides

- [System overview](./architecture/system-overview.md) — product boundaries, core flows, and cross-repository responsibilities.
- [Frontend architecture](./architecture/frontend.md) — Next.js routes, auth, data fetching, UI, and client configuration.
- [Client/API integration](./architecture/client-server-contract.md) — request paths, auth token flow, uploads, and integration settings.

The server repository contains its own detailed guides under `phirivo-server/docs/architecture/`:

- Backend architecture and route ownership
- API reference and authorization expectations
- MongoDB collections and domain invariants
- Local development, configuration, and deployment notes

## Scope

These are implementation guides based on repository source and configuration. They are not a threat model, deployment certification, or guarantee that external services are configured.
