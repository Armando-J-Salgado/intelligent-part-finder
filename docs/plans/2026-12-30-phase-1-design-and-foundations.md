# Phase 1: Design and Foundations — Implementation Plan

**Goal:** Leave the system designed (diagrams, ADR, brand, SEO) and every application starting on its own, behind a
CI pipeline that blocks unsafe merges.

**Architecture:** One repository with six NestJS services and one Next.js site. Each service owns its data. The browser
reaches services over HTTP through Kong; services talk to each other only through RabbitMQ events. Everything about
deployment lives in `infrastructure/`.

**Tech stack:** Node.js 24, pnpm 10, TypeScript 6.0, NestJS 12, Next.js 16, Vitest 5, ESLint 10, Docker Compose, GitHub
Actions.

**Spec:** [`docs/FOUNDATION.md`](../FOUNDATION.md) and [`docs/architecture/ADR.md`](../architecture/ADR.md). When they
disagree, `ADR.md` wins.

## Global constraints

- Code, comments, commits, every `README` and the documentation in `docs/architecture/` and `docs/brand/` are in
  English. Working files for the AI team (`.claude/`, `docs/HANDOFF.md`, `docs/IMPLEMENTATION_LEDGER.md`) stay in
  Spanish. The site and every text shown to its users are in Spanish, using *vos*.
- No service calls another service over HTTP or reads its database.
- No PDF catalog, API key or `.env` file is committed. The repository is public.
- TypeScript stays at `~6.0`. Tested on 2026-12-30: Prettier works with 7.1, but `typescript-eslint` stops with an
  error, and `@nestjs/cli` also uses 6.0.
- The final stage of every image applies the security fixes of Alpine and removes npm, Corepack and Yarn, because the
  application runs with `node` alone. Without this, Trivy finds high vulnerabilities in the base image.
- `packageManager` is `pnpm@10.24.0`; Node.js is `24` in `.node-version`, `engines` and Docker images.
- A service folder holds its code, tests, `Dockerfile`, `.dockerignore`, TypeScript settings, dependency versions and
  `pnpm-lock.yaml`, and nothing about deployment. It installs, tests and builds without any file from outside it, and its
  image is built from its own folder. The same applies to `frontend/`.
- `workspace/` holds only what is used to work on all the applications at once: the common commands, ESLint and Prettier.
  No application or image depends on it. `.node-version` stays in the root, because version managers look for it in the
  current folder and its parents.
- The product and its agent are called **Kardo**. In code the name is written only in `frontend/src/config/site.ts`, so a
  rename does not spread.
- Every table has `created_at`, `updated_at` and `deleted_at?` (`createdAt`, `updatedAt` and `deletedAt` in code). Rows are
  deleted softly, by setting `deleted_at`. There are no "who did it" columns.
- Personal data is stored encrypted with one key per user. Only identifiers stay readable. Details in task 1.
- Code that two or more features of a service use lives in `src/core/`. A feature may import from `core`, never from
  another feature, and `core` never imports from a feature. What only one feature uses stays in it.
- Nothing is implemented on `main` or `development`. Each task uses its own branch, `feature/<task-name>`, created from
  `development`. Commits, pushes and pull requests happen only when the user asks, so they are not steps below.

## Review focus

- **A service started without `PORT`, or with `PORT=abc`:** it must stop with a message naming the variable (task 6).
- **Closing with `Ctrl+C`:** containers must stop in seconds, not wait for Docker's forced kill (task 6).
- **A CI job skipped because an earlier one failed:** the gate must fail. GitHub treats a skipped required check as
  passed (task 9).
- **CodeQL finds a vulnerability:** its action still ends green, so the pipeline must read the results (task 9).
- **A pull request that only changes documentation:** it must be mergeable without running the long jobs (task 9).

## Repository layout

```text
frontend/                     Next.js site
<name>-service/               identity, vehicle, catalog, marketplace, ai, library
  src/config/                 environment variables
  src/core/                   what two or more features share, such as encryption
  src/features/<feature>/     one folder per feature
    sources/<source>/         the adapter of each external source, inside the feature that uses it
  test/                       tests that start the application
  Dockerfile
  package.json                its own versions, with its own pnpm-lock.yaml
workspace/                    common commands, ESLint and Prettier; never part of an image
infrastructure/
  docker/compose.yaml         daily environment
  helm/                       production simulation (phase 6)
.github/workflows/            ci.yml, cd.yml
.github/scripts/              logic used by the workflows, with tests
docs/architecture/            ADR.md, ADR.pdf, diagrams/
docs/brand/                   voice.md, colors.md, fonts.md, interface.md, SEO.md, preview.html
```

---

## Part A: Architecture

### Task 1: Entity relationship diagrams

**Files:** `docs/architecture/diagrams/entity-relationship/{identity,vehicle,catalog,marketplace,ai,library}.json`, each
with its `.svg` and `.png`.

One diagram per service, with the `diagrams` skill. `id` is always a `uuid` primary key and is omitted below. A name
ending in `_ref` is an identifier owned by another service: draw it without `FK`. Tables named `*_copy` are filled only
by events; draw them in gray. Timestamps are `timestamptz`.

Personal data and deletion:

- Columns marked `encrypted` below hold AES-256-GCM ciphertext, made with the key of that user. Table, column and row id are
  authenticated with it, so a value cannot be moved to another row.
- `user_keys` holds that key, itself encrypted ("wrapped") with the master key of the service, which is a secret of the
  application and never touches the database. Each service that stores personal data has its own `user_keys` and its own
  master key, because services do not call each other and a key must never travel in an event.
- To forget a person, `wrapped_key` is overwritten with null and `destroyed_at` is set. The rows stay, unreadable. A
  destroyed key is never created again, even if an old message arrives late. A service that never had a key for that person
  saves one already destroyed, as a mark.
- Access tokens last 15 minutes. A service refuses a user whose key is destroyed, even if Kong accepts the token.
- `email_lookup` is an HMAC-SHA-256 of the normalized email, made with a separate secret. It allows finding an account and
  keeping emails unique without decrypting. It is personal data too, so it is cleared when the person is forgotten.
- Events carry identifiers and catalog data only: never a name, email, nickname, VIN, note or message.

- [ ] **Identity**
  - `users`: `email` encrypted, `email_lookup?` UK, `password_hash` encrypted, `display_name` encrypted
  - `user_keys`: `user_id` FK UK, `wrapped_key?` bytea, `master_key_version` int, `destroyed_at?`
  - `sessions`: `user_id` FK, `refresh_token_hash` UK, `expires_at`, `revoked_at?`
  - `password_reset_tokens`: `user_id` FK, `token_hash` UK, `expires_at`, `used_at?`
  - `email_change_tokens`: `user_id` FK, `new_email` encrypted, `token_hash` UK, `expires_at`, `used_at?`
  - `outbox_messages`
- [ ] **Vehicle**
  - `vehicle_variant_copy`: `make`, `model`, `year` int, `engine?`
  - `user_vehicles`: `user_ref`, `vehicle_variant_id` FK, `nickname?` encrypted, `vin?` encrypted
  - `user_keys` (with `user_ref` UK), `outbox_messages`, `processed_events`
- [ ] **Catalog**
  - `makes`: `name` UK; `models`: `make_id` FK, `name`
  - `vehicle_variants`: `model_id` FK, `year` int, `cylinder_layout?` (`L4`), `displacement_liters?` numeric(3,1)
  - `part_categories`: `slug` UK, `name`; `brands`: `name` UK
  - `parts`: `brand_id` FK, `category_id` FK, `code`, `normalized_code`, `description?`, `embedding?` vector
  - `data_sources`: `key` UK, `name`, `edition`, `enabled`
  - `source_records`: `data_source_id` FK, `locator` (page and row), `retrieved_at`
  - `fitments`: `part_id` FK, `vehicle_variant_id` FK, `source_record_id` FK, `position?`, `result`
    (`compatible`, `incompatible`)
  - `part_equivalences`: `part_id` FK, `equivalent_part_id` FK, `source_record_id` FK, `status` (`agreed`, `disputed`)
  - `outbox_messages`, `processed_events`
  - Car makers' original numbers are rows of `parts` whose brand is the car maker. There is no separate table.
- [ ] **Marketplace**
  - `stores`: `key` UK, `name`, `domain`, `enabled`
  - `offer_searches`: `correlation_id` UK, `requested_codes` text[], `status` (`pending`, `completed`, `partial`,
    `failed`), `requested_at`, `completed_at?`
  - `offers`: `offer_search_id` FK, `store_id` FK, `matched_code`, `product_title`, `url`, `found_at`, `expires_at`
  - `provider_usage`: `provider`, `month`, `used` int
  - `outbox_messages`, `processed_events`. There is no price column: no approved source provides prices.
- [ ] **AI**
  - `conversations`: `user_ref`, `vehicle_copy_id?` FK, `title` encrypted
  - `messages`: `conversation_id` FK, `role` (`user`, `agent`), `content` encrypted
  - `agent_runs`: `message_id` FK, `model`, `status`, `input_tokens`, `output_tokens`, `started_at`, `finished_at?`
  - `tool_calls`: `agent_run_id` FK, `correlation_id` UK, `tool`, `arguments` encrypted, `result?` encrypted, `status`
  - `vehicle_variant_copy`: `make`, `model`, `year` int, `engine?`
  - `vehicle_copy`: `user_ref`, `vehicle_variant_id` FK. Identifiers only: the nickname stays in Vehicle
  - `user_keys` (with `user_ref` UK), `outbox_messages`, `processed_events`
- [ ] **Library**
  - `part_copy`: `brand`, `code`, `category`, `description?`
  - `saved_parts`: `user_ref`, `part_copy_id` FK, `vehicle_ref?`, `note?` encrypted
  - `offer_copy`: `part_copy_id` FK, `store_name`, `url`, `found_at`
  - `user_keys` (with `user_ref` UK), `processed_events`
- [ ] Services that publish events have `outbox_messages`: `event_type`, `payload` jsonb, `published_at?`. Those that consume
  them have `processed_events`: `event_id` PK. Library only consumes and Identity only publishes.
- [ ] Columns that are unique together are marked `UK*`, so importing a PDF twice does not duplicate rows. Where one of
  them can be null, the index uses `NULLS NOT DISTINCT`. Every unique index applies only to rows that are not deleted
  (`WHERE deleted_at IS NULL`), so a removed part can be saved again:
  - `models`: make, name. `parts`: brand, normalized code. `source_records`: source, locator
  - `vehicle_variants`: model, year, cylinder layout, displacement
  - `fitments`: part, variant, source record, position. `part_equivalences`: part, equivalent part, source record
  - `offers`: search, `url`. `offer_copy`: part, `url`. `provider_usage`: provider, month
  - `saved_parts`: user, part, vehicle. When a vehicle is deleted its reference is cleared; if the same part was already
    saved without a vehicle, only one row remains
- [ ] Render each file and open the `.png`: every table and relation above is present and readable.

### Task 2: Flow diagrams between services

**Files:** `docs/architecture/diagrams/flow/<name>.json`, each with its `.svg` and `.png`.

Lanes from top to bottom: User, Site, Gateway (Kong), Services, Broker (RabbitMQ), Data, External. Requests go down with
`arrow`, answers return with `"back": true`, events use `async`.

These are the only events of the MVP. The name is also the routing key:

| Event | Producer | Consumers | Purpose |
| --- | --- | --- | --- |
| `identity.user.forgotten.v1` | Identity | Vehicle, AI, Library | Destroy the key of that user |
| `catalog.vehicle-variant.published.v1` | Catalog | Vehicle, AI | Know which vehicles exist |
| `catalog.part.published.v1` | Catalog | Library | Show saved parts without asking Catalog |
| `vehicle.vehicle.created.v1`, `.updated.v1` | Vehicle | AI | Let the agent know the user's vehicles |
| `vehicle.vehicle.deleted.v1` | Vehicle | AI, Library | Forget the vehicle; the saved part stays |
| `ai.part-search.requested.v1` | AI | Catalog | The agent needs parts |
| `catalog.part-search.completed.v1` | Catalog | Marketplace, AI | Parts found, with their equivalent codes |
| `marketplace.offer-search.completed.v1` | Marketplace | AI, Library | Links found for those codes |

- [ ] `account-access.json`: registration and login. Kong checks the token by itself, without calling Identity. A repeated
  email gets a clear answer: "that email already has an account".
- [ ] `password-recovery.json`: ask for the link and change the password. The answer is the same whether or not the email
  exists.
- [ ] `account-deletion.json`: the user confirms with their password. In one transaction Identity destroys the key, clears
  `email_lookup`, revokes the sessions and saves `identity.user.forgotten.v1`. Vehicle, AI and Library destroy their own
  keys when it arrives. The rows stay, unreadable.
- [ ] `vehicle-management.json`: create, edit and delete a vehicle, and the events each one publishes.
- [ ] `part-search.json`: the site asks Catalog and gets parts with evidence at once; Catalog publishes the result;
  Marketplace searches Amazon through Tavily and streams links to the site. Include the branch where Tavily fails: the
  parts stay visible without links.
  - Marketplace looks for the codes in Redis first (links kept for 24 hours) and only then asks Tavily
  - `marketplace.offer-search.completed.v1` is always published, with status `completed`, `partial` or `failed`, so nobody
    waits for an answer that will not come. `partial` means that the provider answered for some codes only
  - searching does not need an account; Kong limits requests per address, counting them in Redis, and answers `429`
    with the time to wait
- [ ] `agent-conversation.json`: needs an account. Gemini receives make, model, year and engine, never personal data.
  Message, Gemini chooses a tool, AI publishes the request, waits up to 10 seconds for each answer, and replies with what
  arrived.
- [ ] `saved-parts.json`: save, list and remove, using only Library's copies.
- [ ] `catalog-import.json`: a team member runs the import of one source, a PDF or NHTSA. Extraction, normalization,
  validation, storage with source and page, events.
- [ ] Number the steps in the labels (`1.`, `2.`…), so the order can be followed.
- [ ] Render and open each `.png`. Every event in the table appears in at least one diagram, and no arrow joins two
  services directly.

### Task 3: C4, use cases and cloud

**Files:** under `docs/architecture/diagrams/`, each with its `.svg` and `.png`: `c4/context.json`,
`c4/containers.json`, `c4/{identity,vehicle,catalog,marketplace,ai,library}-components.json`, `use-case/{account,parts,agent}.json`,
`cloud/aws.json`.

- [ ] Context: user, platform, and the external systems NHTSA, Tavily, Gemini, email server and Amazon (reached only by a
  link the user opens).
- [ ] Containers: site, Kong, six services, one PostgreSQL database per service, RabbitMQ, Redis (cached searches and
  usage limits) and MinIO (catalog PDFs).
- [ ] Components of the six services. What two or more features use (repositories, encryption, `EmbeddingModel` with its
  Gemini adapter) is drawn in a `Core` boundary, outside the features. The contracts and adapters of the sources stay in
  the feature that uses them. Each source has one adapter behind its contract:

  | Contract | Service | First adapters |
  | --- | --- | --- |
  | `VehicleSource` | Catalog | NHTSA, MAHLE filters 2025 |
  | `FitmentSource` | Catalog | MAHLE filters 2025, Wagner brakes 2023 |
  | `EquivalenceSource` | Catalog | MAHLE filters 2025 |
  | `EmbeddingModel` | Catalog | Gemini; without it, search falls back to text |
  | `OfferSource` | Marketplace | Tavily limited to amazon.com |
  | `LanguageModel` | AI | Gemini |

- [ ] Use cases: people are stick figures; external systems are rectangles.
- [ ] Cloud: a hypothetical deployment with Route 53, then WAF, then CloudFront, Application Load Balancer, EKS in private subnets
  across two availability zones, RDS for PostgreSQL, Amazon MQ, ElastiCache, S3, SES, Secrets Manager, ECR and CloudWatch.
  Its title says "Hypothetical AWS deployment".
- [ ] Render and open each `.png`; container names match between levels.

### Task 4: Architecture document and its PDF

**Files:** `docs/architecture/ADR.md`, `docs/architecture/ADR.pdf`, `.tools/build-architecture-pdf.py`,
`.tools/README.md`, `.claude/DECISIONS.md`.

- [ ] Write `ADR.md` with these sections: purpose and scope (in and out of the MVP); functional requirements as user
  stories, each with acceptance criteria; non-functional requirements; use cases; entity relationship diagrams; flows; C4;
  hypothetical cloud; decision records.
- [ ] Non-functional requirements use these values, measured on the development machine:

  | Quality | Requirement |
  | --- | --- |
  | Performance | 95 % of catalog searches answer in under 500 ms, without counting external providers |
  | Resilience | If an external provider fails or takes over 10 s, the user still sees the remaining results |
  | Consistency | A duplicated event has no second effect; a stopped consumer loses no events |
  | Traceability | Every compatibility result shows source, edition and page |
  | Security | Passwords hashed with Argon2id; no known critical or high vulnerability with a fix available |
  | Privacy | No name, email or VIN is sent to Gemini or Tavily; emails and VINs typed in a text are removed before sending it. Stored personal data is encrypted with one key per user |
  | Right to be forgotten | Within one minute of the request, and with the services running, no service can read that person's data |
  | Extensibility | A new source adds one folder and one configuration entry, and changes no other source |
  | Deployment | A faulty version is rolled back automatically during a canary release |
  | Accessibility | The site meets WCAG 2.1 AA |

- [ ] Explain under extensibility that adding a source takes development: each PDF or site needs its own adapter. It is
  not a file upload.
- [ ] Decision records use Status, Context, Decision, Alternatives, Consequences. Move there, in English, everything
  under «Arquitectura inicial» and «Producto y arquitectura» in `DECISIONS.md`, and leave in that file only a link and the
  working agreements.
- [ ] `python .tools/build-architecture-pdf.py` runs `pandoc/typst:3.14.0.0` in Docker with the repository mounted and
  writes `ADR.pdf`. Add it to the index in `.tools/README.md`.
- [ ] Open every page of the PDF: diagrams are legible and no table is cut. Put wide diagrams on landscape pages.

**Stop here: the user approves the diagrams and `ADR.pdf` before part C.**

---

## Part B: Brand

### Task 5: Voice, colors, typography and SEO

**Files:** `docs/brand/{voice,colors,fonts,interface,SEO}.md`, `docs/brand/preview.html`.

The brand is the agent itself, as with Claude or Gemini. The name comes from *cardán*, the shaft that carries the
engine's force to the wheels.

- [ ] `voice.md`: tagline «Vos conocés tu carro. Kardo, las piezas.»; the agent speaks to the general public, not to
  mechanics, as the friend who knows about cars and makes it easy. Include a story told by Kardo that works as a reference
  for the agent, the vocabulary to use and to avoid, and pairs of "say" and "avoid" in Spanish. The four classes are shown
  as «Le queda a tu carro», «Podría quedarle», «Sin confirmar» and «No le queda». It never says a part fits without a
  source.
- [ ] `colors.md`: white, graphite and gray, plus two colors with one meaning each: racing red `#C8102E` for human
  actions and telemetry teal `#0B6478` for Kardo and the key fact. Include the measured contrast of each pair (at least
  4.5:1 in text). States and errors have no color of their own: they carry an icon and a text.
- [ ] `fonts.md`: from Google Fonts, Newsreader (serif) for titles, IBM Plex Sans for text and IBM Plex Mono for part
  codes, because it tells `0` from `O` and `1` from `I`. They are served from our own site.
- [ ] `interface.md`: minimal interface, one task and one main action per page, few words, details on request.
- [ ] `preview.html`: a local page with three screens that shows the chosen brand. It guides the design of the site.
- [ ] `SEO.md`: essential requirements for the landing page, separate from the application's home:
  - unique title and description, one `h1`, canonical URL, `lang="es-SV"`, Open Graph image
  - structured data: `Organization`, `WebSite` and `SoftwareApplication`; no `Product` or `Offer`, because we sell nothing
  - `robots.txt` allows the landing and blocks the API; private pages use `noindex`, since blocking them in `robots.txt`
    would hide that instruction from search engines
  - `sitemap.xml` lists public pages only
  - target searches in Salvadoran Spanish, by intention
  - Core Web Vitals: LCP under 2.5 s, INP under 200 ms, CLS under 0.1
  - Search Console, and a checklist to verify each item

**Stop here: the user approves the brand.**

---

## Part C: Applications

### Task 6: Workspace and the Identity service

**Files:** `.node-version`; in `workspace/`: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`,
`eslint.config.mjs`, `.prettierrc.json`; and in `identity-service/`: `package.json`, `pnpm-lock.yaml`, `tsconfig.json`,
`tsconfig.build.json`, `vitest.config.ts`, `Dockerfile`, `.dockerignore`, `src/main.ts`, `src/app.module.ts`,
`src/config/environment.ts`, `src/config/environment.test.ts`, `src/features/health/health.controller.ts`,
`src/features/health/health.module.ts`, `test/health.test.ts`.

**Produces:**

- `readEnvironment(source: NodeJS.ProcessEnv): { port: number }`
- `GET /health` answers `200` with `{ "status": "ok", "service": "identity-service" }`
- Scripts `lint`, `format:check`, `typecheck`, `test`, `build` in `workspace/`, which cover every application, and
  `format`, which fixes what `format:check` reports

- [ ] Create the workspace with packages `../*-service` and `../frontend`, and `sharedWorkspaceLockfile: false` so each
  application keeps its own lockfile. TypeScript is strict. Vitest compiles NestJS
  decorators with `unplugin-swc`.
- [ ] ESLint fails when a feature imports from another feature, or when `core` imports from a feature.
- [ ] Write the failing tests:

  ```ts
  it('reads the port', () => {
    expect(readEnvironment({ PORT: '3001' })).toEqual({ port: 3001 })
  })

  it.each([undefined, '', 'abc', '0', '70000', '3001.5'])('rejects PORT=%s', PORT => {
    expect(() => readEnvironment({ PORT })).toThrow(/PORT/)
  })

  it('reports that it is healthy', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200, { status: 'ok', service: 'identity-service' })
  })
  ```

- [ ] Run `pnpm test` in `identity-service/`: they fail because the modules do not exist.
- [ ] Implement `readEnvironment`, the health feature and `main.ts` with `enableShutdownHooks()`. Run again: they pass.
- [ ] Write a multi-stage `Dockerfile` on `node:24-alpine`, built from the service folder. The final image has only
  production dependencies, runs as user `node`, starts with `node dist/main.js` so it receives the stop signal, and has a
  `HEALTHCHECK` on `/health`.
- [ ] Verify the image: `docker build -t identity-service identity-service`, run it with `PORT=3001`, get `200`
  from `/health`, and `docker stop` ends in under 3 seconds. Without `PORT` it exits with a message naming the variable.
- [ ] In `workspace/`, `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` ends without errors.
- [ ] A copy of `identity-service/` alone, outside the repository, installs, passes its tests and builds its image.

### Task 7: The other five services and the site

**Files:** `{vehicle,catalog,marketplace,ai,library}-service/`, with the same structure as `identity-service/`; and
`frontend/` with `src/app/{layout,page}.tsx`, `src/app/health/route.ts`, `src/config/site.ts`, their tests and
`Dockerfile`.

**Consumes:** the structure and scripts of task 6.

**Produces:** ports Identity 3001, Vehicle 3002, Catalog 3003, Marketplace 3004, AI 3005, Library 3006, site 3000.
`site.ts` exports `site: { name: string; tagline: string }`.

- [ ] Repeat the tests of task 6 in each service, with its own name in the `service` field. Small repeated files are
  accepted: a shared library would tie together services that must be independent.
- [ ] Site: test that the home page renders `site.name` in its only `h1` and that `/health` answers
  `{ "status": "ok", "service": "frontend" }`. Then implement it, without styles, with `lang="es-SV"` and standalone output.
- [ ] Each application starts alone with `pnpm dev` in its folder and answers `/health` while the others are off.
- [ ] The five `workspace/` commands of task 6 end without errors, and the seven images build.

### Task 8: Daily environment

**Files:** `infrastructure/docker/compose.yaml`, `infrastructure/README.md`, `.tools/start-development.py`,
`.tools/README.md`. `.env.example` arrives in phase 2, with the first variable a person has to fill in.

**Consumes:** the seven images, their ports and `/health`.

- [ ] Compose file with the seven applications, ports bound to `127.0.0.1`. The project is named `part-finder`: without a
  name, Compose uses the folder, `docker`, and could mix with other projects. PostgreSQL, RabbitMQ and Kong arrive in phase
  2, when something uses them.
- [ ] Fill `start` with `docker compose -f infrastructure/docker/compose.yaml up --build --detach --wait`, `stop` with
  `down`, `reset` with `down --volumes`, and `urls` with the seven addresses.
- [ ] Verify: `python .tools/start-development.py` reports ready, the seven `/health` answer `200`, and `Ctrl+C` leaves no
  container running. `python -m unittest discover .tools/lib` still passes.
- [ ] `infrastructure/README.md` explains what belongs there and that `helm/` arrives in phase 6.

---

## Part D: CI/CD

### Task 9: CI with a single security gate

**Files:** `.github/workflows/ci.yml`, `.github/scripts/{changed-images,security-gate,check-sarif}.mjs`, their
`*.test.mjs`, `.gitleaks.toml` only if a real false positive appears.

The order is fixed with `needs`, from fastest to slowest. The first failure stops everything after it:

```text
1. quick          one job, one step after another:
                  Gitleaks → install → lint and format → types → unit tests (workspace and .tools) → Trivy on
                  dependencies and configuration
2. codeql         needs: quick     ┐ at the same time, so the wait
   images         needs: quick     ┘ is that of the longer one
3. security-gate  needs: quick, codeql, images     always last
```

`needs` makes the gate wait for the rest. It also needs `if: always()`: without it, GitHub skips the gate when a previous
job fails, and a skipped required check counts as passed.

CodeQL only produces a report. The next step of the same job, `check-sarif.mjs`, reads it and ends with an error if there
is any blocking finding. That fails `codeql`, and therefore the gate.

| Job | Content | Runs when |
| --- | --- | --- |
| `quick` | The steps above, in that order | Always |
| `codeql` | JavaScript/TypeScript analysis, then `check-sarif.mjs` | `quick` passed and code changed |
| `images` | Build changed images in one job, Trivy on each, SBOM in CycloneDX as an artifact | `quick` passed and an image changed |
| `security-gate` | `security-gate.mjs` with the result of the other three | Always, after all of them end |

**Produces:**

- `changedImages(files: string[]): string[]`: a change in `x-service/` returns `x-service`; in `frontend/` returns
  `frontend`; in any other place, such as `workspace/` or documentation, none
- `evaluateGate(input: { quick, codeql, images: JobResult; codeChanged, imagesChanged: boolean }): { passed: boolean; reasons: string[] }`,
  with `JobResult = 'success' | 'failure' | 'cancelled' | 'skipped'`
- `blockingFindings(sarif: object): Finding[]`: findings with `security-severity` of 7.0 or more, or level `error`

- [ ] Write the failing tests with `node --test .github/scripts/`. For `evaluateGate`:

  | quick | codeql | images | codeChanged | imagesChanged | passed |
  | --- | --- | --- | --- | --- | --- |
  | success | success | success | true | true | true |
  | success | skipped | skipped | false | false | true |
  | success | success | skipped | true | false | true |
  | failure | skipped | skipped | true | true | false |
  | success | skipped | success | true | true | false |
  | success | success | cancelled | true | true | false |

- [ ] Implement the three scripts until the tests pass, and add them to `pnpm test` in `workspace/`.
- [ ] Write `ci.yml`: only `pull_request` to `main` and `development`; cancels the previous run of the same pull request;
  `contents: read` by default and `security-events: write` only in `codeql`; a time limit per job; pnpm and Docker layer
  caches.
- [ ] Pin every action to a full commit SHA, with its version in a comment. Run Gitleaks `v8.30.1` and Trivy `0.77.0` from
  their Docker images, pinned by digest. Gitleaks scans the commits of the pull request, so the checkout needs full
  history. Trivy fails on `CRITICAL,HIGH` with `--ignore-unfixed`.
- [ ] Check the workflow with `actionlint`, and run each command of `quick` and `images` locally.

### Task 10: Simulated CD

**Files:** `.github/workflows/cd.yml`, `.github/scripts/applications-to-publish.mjs` and its test.

- [ ] Runs only on `push` to `main`, one at a time, without cancelling the one in progress. It deploys nothing.
- [ ] Publishes only the applications that changed. Each one is compared with its own latest tag, `<name>-v*`, and not with
  the previous commit, so a failed or skipped run loses nothing. An application without a tag is published.
- [ ] Builds those images and publishes them to GitHub Packages as `ghcr.io/<owner>/<repository>/<name>` with the tags
  `0.1.<run number>` and the commit SHA. The owner is converted to lowercase, as the registry requires. The others keep
  the version they had.
- [ ] Creates, for each published application, the tag `<name>-v0.1.<run number>` and a GitHub release with its SBOM. If
  nothing changed, it publishes nothing and ends green. Permissions:
  `contents: write` and `packages: write`, only in this job.
- [ ] Check it with `actionlint`. It can only be proven after the first merge to `main`.

---

## Part E: Closing

### Task 11: Documentation in English

**Files:** `README.md`, `docs/FOUNDATION.md`, `.tools/README.md`, `.tools/**/*.py`.

- [ ] Rewrite `README.md` and `FOUNDATION.md` in English with the current scope: filters and brakes, no photographs,
  phases, folders, commands and how to add a data source.
- [ ] Translate the comments and docstrings in `.tools/`. Its console messages stay in Spanish, because the user reads
  them.
- [ ] `python -m unittest discover .tools/lib` and markdownlint pass.

### Task 12: Final review

- [ ] `reviewer` runs, from a clean clone: install, the five root commands, the daily environment with its seven `/health`,
  the commands of CI, and one failing case per gate rule. This review is justified because every later phase builds on
  this base; there is no review before it.
- [ ] `coder` corrects the findings.

## What the user does

- Require the `security-gate` check in the rules for `main` and `development`.
- Create the Tavily and Gemini keys before phase 4 and phase 5. Before phase 2, prepare Mailtrap for tests and Gmail SMTP
  for production.

## Order

Tasks 1 and 2 can run at the same time; task 3 follows. Task 4 needs the three. Task 5 can run beside part A. Tasks 6 to 10 go in order, after the user
approves task 4. Tasks 11 and 12 close the phase.
