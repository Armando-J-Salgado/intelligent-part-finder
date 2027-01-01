# Kardo: Foundation

Kardo is a platform and AI agent that helps car owners find auto parts and check, with evidence, that a part fits
their vehicle. This page is the short vision for someone who reads the project for the first time. The detailed
design is in the [architecture document](architecture/ADR.md). If the two differ, the architecture document wins.

**Project type:** Software engineering capstone project.
**Status:** Phase 1 of 6, design and foundations, is done. No product features exist yet.

---

## The problem

Buying a car part means matching a code to a specific vehicle. Two similar codes can be two different parts. A
wrong part costs money and can affect safety. Owners often search several shops and cannot tell whether a listing
fits their car.

## What Kardo does

A user searches for a part by name, code or description. Kardo shows whether the part fits a vehicle, the evidence
behind that answer, and equivalent codes from other brands. It also links to shop pages, without prices.

The AI agent helps the user describe and discover parts. It never states that a part fits without a stored source.

**Core principle:** the AI helps to discover; the stored data verifies.

## Goals

### Product goals

- Search parts without an account.
- Show compatibility with its evidence: source, edition and page.
- Save vehicles and parts in an account.
- Chat with the Kardo agent, which searches parts and keeps previous conversations.

### Technical goals of the project

- Design independent services, each with its own database, and show how they work as one system.
- Communicate between services only through events.
- Deploy each service on its own, with automatic checks and simulated publishing.
- Run a canary release in a local Kubernetes cluster, with rollback.

## Who it is for

Spanish-speaking car owners. The first market is El Salvador; this is still pending validation. The site is in
Spanish and uses «vos» (see the [voice guide](brand/voice.md)).

## How the AI is used

- The agent interprets questions and descriptions, and searches the catalog and shop links.
- The agent never sends names, emails or VINs to the AI model. The AI model receives make, model, year and engine.
- Search by meaning only helps to understand descriptions. Compatibility and equivalences come from stored records.
- Every compatibility result has one of four states: Verified compatible, Potentially compatible, Not verified or
  Incompatible. A result without evidence is never shown as a fit.

## Data sources today

| Source | What it gives | Status |
| --- | --- | --- |
| NHTSA | Vehicle data, from its API and its database | Planned for phase 3 |
| MAHLE filters 2025 (PDF) | Compatibility and equivalences for filters | Planned for phase 3 |
| Wagner brakes 2023 (PDF) | Compatibility for brakes | Planned for phase 3 |
| Tavily, limited to amazon.com | Shop links, found by part code | Planned for phase 4 |
| Gemini | Agent answers and search by meaning | Planned for phases 3 and 5 |

The PDFs are loaded by a team script. They are not committed to the repository, for copyright reasons.

## How it is built

- **Site:** Next.js.
- **Services:** six NestJS services (identity, vehicle, catalog, marketplace, AI and library). Each one has its own
  PostgreSQL database, and no service reads another service's database.
- **Gateway:** Kong receives the site's HTTP requests and routes them to the services.
- **Events:** RabbitMQ carries the events between services. Each service writes its events to an outbox table, in the
  same transaction as its data.
- **Other data:** Redis for counters and short-lived links, and MinIO for the catalog PDFs.
- **Personal data:** encrypted with one key per user. When a person asks to be forgotten, the key is destroyed.
- **Daily development:** Docker Compose.
- **Production simulation:** a local kind cluster, with Helm and Argo Rollouts.

The [container diagram](architecture/diagrams/c4/containers.png) shows the parts together.

## Phases

| Phase | Content |
| --- | --- |
| 1. Design and foundations | Diagrams, architecture document, brand and SEO. Seven applications with CI and CD. |
| 2. Accounts and vehicles | Registration, log in, password recovery, profile and vehicles. Kong, RabbitMQ, outbox. |
| 3. Catalog | Import of filter catalogs, then brake catalogs. Search, compatibility and equivalences. |
| 4. Offers and library | Shop links through a search provider. Saved parts. |
| 5. Agent and landing | Conversational agent with tools and history. Landing page. |
| 6. Production simulation | Kubernetes with Helm and observability. Canary update with rollback. This closes the MVP. |

The current plan and its tasks are in the [implementation ledger](IMPLEMENTATION_LEDGER.md).

## Out of scope for the MVP

These are not part of the MVP, and no phase plans them:

- Photographs to identify parts.
- Lights.
- Shared links.
- National shops.
- WhatsApp.
- Prices. No approved source provides them.
- Mechanical assistance.

## Adding a data source

A new source needs development. Uploading a file is not enough: a PDF with a different layout, or a new website, needs
its own adapter.

1. Pick the contract for the data the source provides: `VehicleSource`, `FitmentSource`, `EquivalenceSource`,
   `EmbeddingModel`, `OfferSource` or `LanguageModel`. The table is in the
   [architecture document](architecture/ADR.md#extensibility).
2. Create one folder for the source in the feature that reads it. Catalog sources go in catalog import, and offer
   sources go in offer search.
3. Write the adapter. It translates the source into the format the contract expects, and implements each contract the
   source supports.
4. Enable the source in configuration. Nothing else changes.
5. Run the contract tests that every source must pass. They arrive with the first sources, in phase 3.

A source that is disabled in configuration does not run. Each stored row keeps its source, edition and page.
