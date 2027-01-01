# Kardo

An AI agent and website that helps car owners find auto parts and verify, with evidence, that they fit their vehicle.

> «Vos conocés tu carro. Kardo, las piezas.»
> (You know your car. Kardo knows the parts.)

Buying a car part means matching a code to a specific vehicle. A similar code can be a different part, and a wrong part
costs money and can affect safety. In Kardo, **the AI helps to discover; the stored data verifies**. Each compatible
result shows the catalog, edition and page that support it.

**Status:** the design is complete and approved. The seven applications start and report their health, but they have no
product features yet.

Kardo is a software engineering capstone project. Besides the product, it shows how a distributed system is designed,
deployed and evaluated. The site is in Spanish, for car owners in El Salvador.

## What the MVP will do

- Search parts by name, code or description, without an account.
- Show whether a part fits a vehicle, the evidence, and equivalent codes from other brands.
- Link to shop pages on Amazon, without prices.
- Save vehicles and parts in an account.
- Chat with the Kardo agent, which searches parts and keeps previous conversations.

It covers filters first and then brakes, for Toyota, Mazda, Nissan, Honda and Kia. Photographs, prices, national shops
and mechanical assistance are out of scope.

## Architecture

Six independent services, each with its own database. Between services there are only events, never HTTP calls.

![Container diagram: the site calls the Kong gateway, which routes to six services that exchange events through RabbitMQ](docs/architecture/diagrams/c4/containers.png)

| Layer | Technology |
| --- | --- |
| Site | Next.js |
| Gateway | Kong |
| Services | NestJS: identity, vehicle, catalog, marketplace, AI and library |
| Events | RabbitMQ, with the outbox pattern |
| Data | PostgreSQL with pgvector, Redis and MinIO |
| AI | Gemini, for the agent and for search by meaning |
| Daily development | Docker Compose |
| Production simulation | Local Kubernetes with kind, Helm and Argo Rollouts |

Personal data is encrypted with one key per user. When a person asks to be forgotten, that key is destroyed and nobody
can read their data again.

The [architecture document](docs/architecture/ADR.md), also [as a PDF](docs/architecture/ADR.pdf), has the user stories,
data model, flows and decision records.

## Roadmap

| Phase | Content | Status |
| --- | --- | --- |
| 1. Design and foundations | Architecture, brand, applications that start, CI and CD | In progress |
| 2. Accounts and vehicles | Registration, sessions, profile and vehicles | Pending |
| 3. Catalog | Import of catalogs, search, compatibility and equivalences | Pending |
| 4. Offers and library | Shop links and saved parts | Pending |
| 5. Agent and landing | Conversational agent and landing page | Pending |
| 6. Production simulation | Kubernetes, observability and canary releases | Pending |

## Repository

| Path | Content |
| --- | --- |
| `<name>-service/` | The six services: identity, vehicle, catalog, marketplace, ai and library |
| [frontend/](frontend/) | The site |
| [workspace/](workspace/) | Commands that cover every application, ESLint and Prettier |
| [infrastructure/](infrastructure/README.md) | Everything about deployment |
| [docs/architecture/](docs/architecture/) | Architecture document and its diagrams |
| [docs/brand/](docs/brand/) | Voice, colors, fonts, interface and SEO |
| [docs/plans/](docs/plans/) | Implementation plans |
| [docs/FOUNDATION.md](docs/FOUNDATION.md) | Short vision of the project. The architecture document wins |
| [.tools/](.tools/README.md) | Scripts for daily use |
| [.claude/](.claude/) | Rules, agents and skills for Claude Code, in Spanish |

The team works in Spanish. These files record the current state: the [task board](docs/IMPLEMENTATION_LEDGER.md) and the
[handoff](docs/HANDOFF.md).

## Checks and publishing

Every pull request to `main` or `development` runs the CI. Fast checks go first: secret scanning, linters, type checks
and unit tests. Then come CodeQL, the image builds, the vulnerability scan and the component list (SBOM). A security
gate decides whether the pull request can be merged.

When a change reaches `main`, the CD publishes each application that changed. It pushes its image to GitHub Container
Registry and creates a release with its SBOM. It deploys nothing: deployment arrives in phase 6.

## Adding a data source

A new catalog or shop source needs its own adapter, in the feature that reads it, enabled by configuration. Uploading a
file is not enough. The steps are in [FOUNDATION.md](docs/FOUNDATION.md#adding-a-data-source).

## Running the system

You need Docker and Python 3.11 or later.

```bash
python .tools/start-development.py     # starts everything; Ctrl+C stops it
```

The site opens at <http://127.0.0.1:3000>. The ports of the services are in the
[infrastructure guide](infrastructure/README.md).

## Working on the project

You also need Git, Node.js 24 and pnpm 10.24. These commands run from `workspace/`:

```bash
pnpm install          # installs the dependencies of every application
pnpm lint             # finds code errors and imports that break the boundaries between features
pnpm format           # fixes the format; format:check only reports it
pnpm typecheck
pnpm test
pnpm build
```

The project is developed with [Claude Code](https://code.claude.com/docs). From the root:

```bash
npm ci --prefix .claude/skills/diagrams     # installs the diagram generator
python .tools/build-architecture-pdf.py     # rebuilds docs/architecture/ADR.pdf
claude                                      # opens Claude Code with the project's agents and skills
```

Each task has its own branch, `feature/<task-name>`, created from `development` and merged back with a pull request.
