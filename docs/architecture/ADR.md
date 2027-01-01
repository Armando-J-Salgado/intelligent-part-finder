# Kardo Architecture Document

This document records the architecture of Kardo, a platform and AI agent that helps car owners find automotive
parts and verify that they fit their vehicle. It is the formal reference for the design of the MVP.

**Status:** Approved. Phase 1 is built: the applications start and report their health, with no product features yet.
Statements in the future tense, or in the present tense about the design, describe what the system will do. This
document is the reference for product scope and architecture. Agreements about how the team works are in `.claude/DECISIONS.md`.

## Purpose and scope

### Problem and objective

Buying a car part means matching a code to a specific vehicle. A similar code can be a different part, and a wrong part
costs money and can affect safety. Owners often search several shops and cannot tell whether a listing fits their car.

Kardo lets a user search for a part by name, code or description, see whether it fits a vehicle and what evidence
supports that, and find shops that sell it. The AI agent helps the user describe and discover parts. Stored, sourced
data verifies compatibility.

The MVP has two goals. The first is the product flow above. The second is to show how independent services can be
designed, deployed and evaluated as one distributed system. The audience is Spanish-speaking car owners. The first
market, El Salvador, is still pending validation.

### Terms used in this document

| Term | Meaning |
| --- | --- |
| Event | A message that announces a change, so that other services can react to it. |
| Outbox (transactional outbox) | A table where a service writes its events in the same transaction as its data. A publisher sends them later, so an event is not lost if sending fails. |
| Idempotent | Processing the same event twice has the same effect as processing it once. |
| Canary release | Sending a new version to a small share of traffic first, then increasing it if it behaves well, or rolling it back. |
| Adapter | The code that translates an external source into the format its contract expects. |
| Contract | The interface that every source of one data type must implement. |
| Embedding (vector) | A list of numbers that represents the meaning of a text. It is used to find similar descriptions. |
| Kong | The API gateway that receives HTTP requests, checks access tokens and routes requests to services. |
| RabbitMQ | The message broker that carries events between services. |
| Redis | An in-memory data store, used for request counters and short-lived data. |
| PostgreSQL with pgvector | The relational database used by every service. The pgvector extension adds a vector column type. |
| MinIO | Object storage that keeps the catalog PDF files. |
| Personal data | Information about an identified person: name, email, password, nickname and VIN of a vehicle, notes and messages. |
| ARCO-POL rights | The rights that the Personal Data Protection Law of El Salvador gives to each person: access, rectification, cancellation, opposition, portability, erasure (*olvido*) and limitation. |
| User key and master key | Each user's data is encrypted with a key of their own. That key is stored encrypted with the master key, a secret of the application that is never in the database. |
| Keyed fingerprint (HMAC) | A value computed from a text and a secret. The same text always gives the same value, but the text cannot be read from it. |
| Soft delete | Marking a row as deleted with a date, instead of removing it. |
| Core folder | The code of a service that two or more of its features share. |
| Argon2id | A password hashing algorithm designed to resist brute-force attacks. |
| Helm | A package manager for Kubernetes configuration. |
| kind | "Kubernetes in Docker", a local Kubernetes cluster used to simulate production. |
| Argo Rollouts | A Kubernetes controller that runs canary releases and rollbacks. |
| Tavily | A web search service. Kardo uses it, limited to amazon.com, to find shop pages. |
| Gemini | Google's language and embedding models. |
| CI and CD | Continuous integration (automatic checks before a change is accepted) and continuous delivery (automatic publishing after acceptance). |
| SBOM | Software bill of materials: a list of every component inside a container image. |
| Security gate | The final CI check that blocks a merge if any earlier job failed. |
| C4 model | A way to draw software at four levels: context, containers, components and code. |
| ER diagram | Entity relationship diagram: tables, their columns and how they relate. |
| WCAG 2.1 AA | The Web Content Accessibility Guidelines, level AA. |

### In scope for the MVP

- Accounts: registration with email, log in, password recovery, password change, email change, profile and
  account deletion.
- Vehicles: create, edit and delete a vehicle, using vehicle data from NHTSA and from the catalog PDFs.
- Parts: search by name, code or description, compatibility with its evidence, and equivalent codes.
- Shop links: links to Amazon found through Tavily, with no prices.
- Saved parts: save, list and remove parts.
- Agent: a conversation with the Kardo agent, with tools and history.
- Catalog import: a team member imports one source at a time. The MVP covers filters and then brakes for Toyota,
  Mazda, Nissan, Honda and Kia.
- Both environments running, and a simulated canary update with rollback.

### Out of scope for the MVP

Photographs for part identification, lights, shared links, national shops, WhatsApp, prices, and mechanical
assistance. The MVP has no price column because no approved source provides prices.

### Delivery phases

| Phase | Content |
| --- | --- |
| 1. Design and foundations | Entity relationship, flow, C4 and cloud diagrams. This document, the brand and SEO. Applications that start on their own, with CI and CD. |
| 2. Accounts and vehicles | Registration, log in, password recovery, profile and vehicle management. Kong, RabbitMQ, outbox and idempotency. |
| 3. Catalog | Import of filter catalogs, then brake catalogs. Search by name, code or description, compatibility and equivalences. |
| 4. Offers and library | Shop links through a search provider. Saved parts. |
| 5. Agent and landing | Conversational agent with tools and history. Landing page. |
| 6. Production simulation | Kubernetes with Helm and observability. Canary update with rollback. This closes the MVP. |

## Functional requirements

The requirements are written as user stories. Each story has acceptance criteria, which are checks that show it works,
including the error cases. The exact wording of each message is in the
[voice guide](../brand/voice.md).

### Account

#### Register with an email

As a visitor, I want to create an account with my name, email and password, so that I can use the private features.

Acceptance criteria:

- A new user is saved with a unique email, a display name and a password, which is kept only as an Argon2id hash.
- Name, email and password hash are stored encrypted with a key created for that user.
- If the email already has an account, the form shows "That email already has an account" and no user is created.
- The user can log in after a successful registration.

#### Log in

As a registered user, I want to log in with my email and password, so that I can open my private pages.

Acceptance criteria:

- Correct credentials open a session and return an access token, valid for 15 minutes, and a refresh token.
- Kong checks the access token without calling Identity. A missing or invalid token receives 401.
- A wrong password is refused with a message that does not reveal whether the email has an account.

#### Recover a forgotten password

As a visitor, I want a reset link sent to my email, so that I can choose a new password.

Acceptance criteria:

- The request gets the same answer whether or not the email has an account.
- An email is sent only when the account exists. It contains a single-use link.
- A link that has expired, or was already used, is rejected as not valid.
- A valid link saves the new password hash and marks the token as used.

#### Log out

As a registered user, I want to log out, so that my session stops working.

Acceptance criteria:

- The session is marked as revoked, so it cannot be renewed.

#### Edit profile and change password

As a registered user, I want to change my display name and my password, so that my profile stays current.

Acceptance criteria:

- The display name can be changed.
- A password change stores a new password hash.

#### Change my email

As a registered user, I want to change the email of my account, so that my data stays correct.

Acceptance criteria:

- The user writes the new email and their password. A wrong password changes nothing.
- If the new email already has an account, the form shows "That email already has an account".
- Kardo sends a single-use link to the new email. The previous email stays in use until the link is opened.
- A link that has expired, or was already used, is rejected as not valid.
- After the change, the previous email receives a notice, and older password recovery links stop working.

#### Delete my account and be forgotten

As a registered user, I want to delete my account, so that nobody can read my data again.

Acceptance criteria:

- The user confirms with their password. A wrong password deletes nothing.
- Identity destroys the user's key, clears the fingerprint of the email and revokes every session.
- Vehicle, AI and Library destroy their own key of that user when they receive `identity.user.forgotten.v1`.
- The rows stay in the databases, but no service can read their personal data.
- An access token issued before the deletion lasts up to 15 minutes. A service that has destroyed the user's key refuses
  it, even if Kong accepts it.
- The site warns that this cannot be undone. The same email can be used again to open a new, empty account.

### Vehicles

#### Add a vehicle

As a registered user, I want to add a vehicle by choosing its make, model, year and engine, so that searches and the
agent use it.

Acceptance criteria:

- The options come from the vehicle variants that Catalog publishes. The vehicle keeps a reference to its variant.
- Only a signed-in user can save a vehicle. The nickname and the VIN are optional and stored encrypted.
- Saving publishes `vehicle.vehicle.created.v1` through the outbox, in the same transaction as the change. The AI
  service then adds its copy of the vehicle.

#### Edit a vehicle

As a registered user, I want to edit the details of a vehicle, so that it stays accurate.

Acceptance criteria:

- Saving publishes `vehicle.vehicle.updated.v1` through the outbox.
- The AI service updates its copy of the vehicle.

#### Delete a vehicle

As a registered user, I want to delete a vehicle, so that I no longer see it.

Acceptance criteria:

- Deleting publishes `vehicle.vehicle.deleted.v1` through the outbox.
- The AI service forgets its copy of the vehicle.
- Saved parts stay. Their reference to the deleted vehicle is cleared.

### Parts

#### Search by name, code or description

As a visitor, I want to search for parts by name, code or description, so that I can find them without an account.

Acceptance criteria:

- The search works without an account. A visitor chooses make, model, year and engine from the vehicles in the catalog.
  That choice stays in the browser and is not saved.
- A search by code matches the normalized code of the part. A similar code that differs does not match.
- A search by description asks Gemini for the embedding of the text. If that call fails, or no model is configured, the
  search matches the text only.
- Each result shows its source, edition and page.
- With no results, the site shows that nothing was found and starts no shop search.

#### See compatibility and its evidence

As a visitor, I want to know whether a part fits my vehicle and why, so that I can decide with confidence.

Acceptance criteria:

- Each result has exactly one class: Verified compatible, Potentially compatible, Not verified or Incompatible.
- A result is shown as Verified compatible only when a stored record gives its source, edition, page and retrieval date.
- The agent never states that a part fits without such a record.

#### See equivalent codes

As a visitor, I want to see codes from other brands that replace a part, so that I can find the same part under
another code.

Acceptance criteria:

- Each equivalence shows its source.
- An equivalence with status `agreed` is shown as an equivalent code.
- An equivalence with status `disputed` is never shown as verified, because two sources disagree.

#### Find shop links

As a visitor, I want links to shops that sell a part, so that I can buy it.

Acceptance criteria:

- Links come from Amazon, through Tavily, limited to amazon.com.
- A link is shown only if the product title contains the searched code or an agreed equivalent.
- Links appear as they arrive. The search ends as `completed`, `partial` (the provider answered for some codes only)
  or `failed`.
- Kardo never calls Amazon. The user's browser opens Amazon only when the user clicks a link.
- No prices are shown.

#### Keep parts visible when the link provider fails

As a visitor, I want the parts to stay visible when the link provider fails, so that I still get results.

Acceptance criteria:

- If Tavily returns an error, or its usage quota is used up, the search is marked `failed`. The parts stay visible,
  with a notice in place of links.
- If the provider fails, or takes more than 10 seconds, the user still sees the remaining results.

#### Limit requests by address

As a visitor, I want a clear wait time when I make too many requests, so that I know when to try again.

Acceptance criteria:

- Kong counts requests per address in Redis.
- A request above the limit receives `429` with the time to wait.
- The first limit is 10 searches a minute and 100 a day for each address. It can be changed by configuration.

### Saved parts

#### Save a part

As a registered user, I want to save a part, with an optional vehicle and note, so that I can find it later.

Acceptance criteria:

- Only a signed-in user can save a part. The note is stored encrypted.
- Library keeps its own copy of the part, so saving never calls Catalog.
- Saving the same part for the same vehicle twice leaves one row.
- If the part was already saved without a vehicle, saving it again without one leaves one row.

#### View saved parts

As a registered user, I want to see my saved parts with their shop links, so that I can compare them later.

Acceptance criteria:

- The list is built only from Library's data.
- The links shown are the ones Library has received.

#### Remove a saved part

As a registered user, I want to remove a saved part, so that my list stays useful.

Acceptance criteria:

- Removing a saved part marks only that saved entry as deleted. The part can be saved again. The part data kept by
  Library is not changed.

### Agent

#### Chat with the agent

As a registered user, I want to ask the agent in plain language, so that I get parts and explanations without knowing
catalog terms.

Acceptance criteria:

- The conversation needs a signed-in account. A request without a valid access token receives 401.
- The message and the conversation are stored encrypted, and the user can read them later.
- Gemini receives the text and the make, model, year and engine of the chosen vehicle. It never receives a name, an
  email or a VIN.
- Emails and VINs typed in the text are removed before the text is sent to Gemini.

#### Choose a vehicle for a conversation

As a registered user, I want to choose one of my vehicles for a conversation, so that the answers fit my car.

Acceptance criteria:

- The conversation keeps a reference to the AI copy of the chosen vehicle.
- A conversation can have no vehicle. The reference is optional.

#### Get parts from the agent

As a registered user, I want the agent to search the catalog and the shops when I ask for a part, so that I get verified
results.

Acceptance criteria:

- The agent publishes `ai.part-search.requested.v1` through the outbox. It does not call Catalog directly.
- The agent waits up to 10 seconds for each answer, then replies with what has arrived.
- An answer that arrives after that wait is not included in that reply.
- Parts are presented with their compatibility class and evidence.

#### Read previous conversations

As a registered user, I want to see my earlier conversations, so that I can continue them.

Acceptance criteria:

- The list and the messages show only the user's own conversations.

### Catalog import

#### Import one catalog source

As a team member, I want to import one source, a PDF or NHTSA, with a command, so that the catalog holds verified data.

Acceptance criteria:

- A command runs one source. A disabled source does not run.
- Each row is normalized and validated. An invalid row is rejected and listed in the import summary.
- Each stored row keeps its source, edition and locator (page and row).
- Importing the same file twice does not duplicate rows. The unique constraints enforce this.
- Catalog publishes `catalog.vehicle-variant.published.v1` and `catalog.part.published.v1` through the outbox.
- The PDF is kept in MinIO. No PDF is committed to the repository.

## Non-functional requirements

The values below are the ones set in the implementation plan. They will be measured on the development machine. No
measurement exists yet.

| Quality | Requirement | How it will be met |
| --- | --- | --- |
| Performance | 95 % of catalog searches answer in under 500 ms, without counting external providers | Catalog reads its own database. External calls, such as the Gemini call for descriptions, are excluded by the requirement. |
| Resilience | If an external provider fails or takes over 10 s, the user still sees the remaining results | Links arrive as a separate stream. A failed provider marks the search as failed and leaves the parts visible. |
| Consistency | A duplicated event has no second effect; a stopped consumer loses no events | Consumers record handled event IDs in `processed_events`. Producers write events to the outbox first. RabbitMQ acknowledgments keep unconfirmed messages. |
| Traceability | Every compatibility result shows source, edition and page | Source records keep the source, edition and locator of each row. |
| Security | Passwords hashed with Argon2id; no known critical or high vulnerability with a fix available | Argon2id in Identity. CI runs Trivy, which ignores unfixed findings, and CodeQL. |
| Privacy | No name, email or VIN is sent to Gemini or Tavily; emails and VINs typed in a text are removed before sending it. Stored personal data is encrypted with one key per user | Gemini receives make, model, year and engine. Tavily receives part codes only. AES-256-GCM, with each key protected by the master key of its service. |
| Right to be forgotten | Within one minute of the request, and with the services running, no service can read that person's data | Destroying the user's key leaves every encrypted value unreadable. An event tells the other services to destroy theirs. |
| Extensibility | A new source adds one folder and one configuration entry, and changes no other source | One adapter per source, behind its contract, enabled by configuration. |
| Deployment | A faulty version is rolled back automatically during a canary release | Argo Rollouts runs canary releases in the local cluster (phase 6). |
| Accessibility | The site meets WCAG 2.1 AA | Text and background pairs with at least 4.5:1 contrast. Status is never shown by color alone. |

### Extensibility

Adding a source takes development. Each PDF or website needs its own adapter, which translates that source into the
contract of its data type. Uploading a file is not enough: a PDF with a different layout needs its own adapter, and a
new website needs one too. Once the adapter exists, the source is enabled by configuration and must pass the same
contract tests as the others.

The six contracts, and their first adapters, are:

| Contract | Service | First adapters |
| --- | --- | --- |
| `VehicleSource` | Catalog | NHTSA, MAHLE filters 2025 |
| `FitmentSource` | Catalog | MAHLE filters 2025, Wagner brakes 2023 |
| `EquivalenceSource` | Catalog | MAHLE filters 2025 |
| `EmbeddingModel` | Catalog | Gemini. Without it, search falls back to text. |
| `OfferSource` | Marketplace | Tavily, limited to amazon.com |
| `LanguageModel` | AI | Gemini |

## Use cases

The use case diagrams show who uses Kardo and what each actor can do. People are on the outside of the system boundary.
External systems are shown as rectangles.

### Account

![Use case diagram of the account actions. A visitor can register, log in and recover a password. A registered user can also log out, change the password, edit the profile, change the email, manage vehicles and delete the account. The email server receives the recovery and email change messages.](diagrams/use-case/account.png)

A registered user is a kind of visitor. Visitors can register, log in and ask for a password recovery, which sends a
message through the email server. Registered users can also log out, change their password, edit their profile, manage
their vehicles, delete their account and change their email, which also sends a message.

### Parts

![Use case diagram of the parts actions. A visitor can search parts, view compatibility and its evidence, view equivalent codes and open a shop link. A registered user can also save, list and remove parts. A team member imports catalogs. Amazon receives the user only when a shop link is opened.](diagrams/use-case/parts.png)

Visitors search parts, see their compatibility and evidence, see equivalent codes and open shop links. Registered users
can also save parts, list them and remove them. A team member imports catalogs. Amazon appears only as the destination
of a link that the user opens.

### Agent

![Use case diagram of the agent actions. A registered user chats with the agent, asks for parts, chooses a vehicle and views previous conversations. The agent uses Gemini.](diagrams/use-case/agent.png)

A registered user chats with the agent, asks it for parts, chooses the vehicle the conversation is about and reviews
earlier conversations. The agent uses Gemini as its language model.

## Data model

Each service has its own PostgreSQL database and no service reads another's database. The diagrams use these
conventions:

- Primary keys (`PK`) are `uuid` values named `id`. The exception is `processed_events`, whose key is the event ID.
- A `_ref` column is an identifier owned by another service. It has no foreign key, because the table it points to is in
  another database.
- A `*_copy` table holds data from another service. It is filled only by events, and it is drawn in gray.
- A foreign key (`FK`) links two tables in the same database.
- `UK` marks a single column that must be unique.
- `UK*` marks columns that are unique together. The combination must not repeat, so importing the same PDF twice does not
  duplicate rows. Where one of those columns can be null, the constraint is `UNIQUE NULLS NOT DISTINCT`, a PostgreSQL
  option that treats two nulls as equal, so that rows with a null cannot repeat either.
- `outbox_messages` holds the events waiting to be sent. Its `published_at` column stays empty until the event is sent.
- `processed_events` holds the IDs of the events that a service has already handled, so that a repeated event has no
  second effect.
- `timestamptz` is a timestamp that stores its time zone.
- Every table has `created_at`, `updated_at` and `deleted_at`. A row is deleted by setting `deleted_at`. Unique
  constraints ignore deleted rows, so the same value can be saved again. The user key is the exception: there is only one
  per user, for ever.
- A column of type `encrypted` holds personal data, encrypted with the key of its user.

### Personal data

Identity, Vehicle, AI and Library store personal data. Each one has a `user_keys` table with one key per user, and a
master key of its own that encrypts those keys. The master key is a secret of the application: it is given to the service
when it starts and is never written to the database. Two keys are needed to read a value, and a copy of the database
holds only one of them.

Identifiers are not encrypted, because services need them to relate their data. They say nothing about the person once
the key is destroyed. Two more values stay readable because the service has to search by them: the fingerprint of the
email, which is cleared when the person is forgotten, and the fingerprints of session, recovery and email change tokens,
which come from random values.

To forget a person, the service overwrites `wrapped_key` with null and sets `destroyed_at`. The row of the key stays as a
mark, so a message that arrives late cannot create a new key for that person. Events carry identifiers, catalog data and
search terms only, so no copy of personal data is left in the outbox or in the broker.

### Identity

![Entity relationship diagram of the Identity service: users, their keys, sessions, password reset tokens, email change tokens and the outbox.](diagrams/entity-relationship/identity.png)

Identity owns accounts, sessions and password recovery. The email, the name and the password hash are encrypted.
`email_lookup` holds the fingerprint of the email, used to find the account and to keep emails unique. Sessions store
only a hash of the refresh token, and they can be revoked. Reset tokens and email change tokens
store only a hash, are single-use and expire. The new email waits encrypted until its owner confirms it.
There is no `processed_events`, because Identity publishes events but consumes none.

### Vehicle

![Entity relationship diagram of the Vehicle service: user vehicles, user keys, a gray copy of the vehicle variants, the outbox and processed events.](diagrams/entity-relationship/vehicle.png)

Vehicle owns the vehicles of each user. It keeps a gray copy of the vehicle variants (make, model, year and engine),
which Catalog publishes. A vehicle points to one variant. Its nickname and VIN are optional and encrypted.

### Catalog

![Entity relationship diagram of the Catalog service: makes, models, vehicle variants, brands, parts, categories, data sources, source records, fitments and equivalences, with the outbox and processed events.](diagrams/entity-relationship/catalog.png)

Catalog is the authority for parts and compatibility. A `fitment` records that a part fits a vehicle variant, and it
points to the source record that proves it. A `part_equivalence` links two parts and records whether the equivalence is
`agreed` or `disputed`. A `source_record` keeps the locator (page and row) and the retrieval date of each row. Car maker
numbers (OEM numbers) are rows of `parts` whose brand is the car maker. There is no separate table for them. The
`embedding` column of `parts` holds the vector used for descriptions.

### Marketplace

![Entity relationship diagram of the Marketplace service: stores, offer searches, offers, provider usage, the outbox and processed events.](diagrams/entity-relationship/marketplace.png)

Marketplace records each search for shop links, with its status and a correlation ID that identifies it. An `offer`
belongs to one search and one store, and it stores the matched code, the product title, the URL and its expiry time.
`provider_usage` counts the requests made to each provider in each month. The table has no price column.

### AI

![Entity relationship diagram of the AI service: conversations, messages, agent runs, tool calls, user keys, the gray copies of vehicles and vehicle variants, the outbox and processed events.](diagrams/entity-relationship/ai.png)

AI owns conversations and their messages. Each message can trigger agent runs, which record the model, the token counts
and the status. Each run can make tool calls, and each tool call has a unique correlation ID. Titles, messages and
the arguments and results of the tools are encrypted. The gray `vehicle_copy` table says which vehicles a user has, and
`vehicle_variant_copy` gives their make, model, year and engine.

### Library

![Entity relationship diagram of the Library service: saved parts, user keys, a gray copy of parts, a gray copy of offers, and processed events.](diagrams/entity-relationship/library.png)

Library owns saved parts. It keeps two gray copies: `part_copy`, filled by the catalog event, and `offer_copy`, filled by
the offer event. A saved part is unique for the combination of user, part copy and vehicle. Its
note is encrypted. The diagram has no
`outbox_messages`, because Library publishes no event in the MVP.

## Flows

The flow diagrams show the steps of each scenario. Lanes from top to bottom are User, Site, Gateway (Kong), Services,
Broker (RabbitMQ), Data and External. Solid arrows are requests, arrows marked back are answers, and asynchronous arrows
are events. The numbers give the order. No arrow joins two services directly.

### Account access

![Flow diagram of account access. Registration sends the name, email and password through Kong to Identity, which saves the user if the email is free. Login returns tokens. Kong checks the access token on each private request without calling Identity.](diagrams/flow/account-access.png)

Registration goes through Kong, which needs no token, to Identity. Identity looks for the fingerprint of the email. If
it is free, it creates the user's key, hashes the password and saves the data encrypted. A repeated email gets "That
email already has an account". Login returns an access token and a refresh token. For a private request, Kong checks the
access token by itself, without calling Identity, and forwards the request only if the token is valid.

### Password recovery

![Flow diagram of password recovery. The request gets the same answer whether or not the email exists. A reset link is sent only when the account exists. The new password is saved if the token is unused and not expired.](diagrams/flow/password-recovery.png)

The recovery request always gets the same answer. Identity sends a single-use reset link by email only when the account
exists. When the user opens the link and chooses a new password, Identity checks that the token is unused and not
expired, saves the new hash and marks the token as used. Otherwise it answers that the link is not valid.

### Email change

The steps are the same as in password recovery, so there is no separate diagram. The signed-in user sends the new email
and their password. Identity checks the password, checks that the fingerprint of the new email is free, saves the new
email encrypted and sends a single-use link to it. When the link is opened, Identity checks again that the email is free.
In one transaction, it replaces the email and its fingerprint and cancels the pending recovery links. It then notifies
the previous email. No event is published, because no other service has the email.

### Account deletion

![Flow diagram of account deletion. The user confirms with a password. Identity destroys the key of the user and publishes an event. Vehicle, AI and Library destroy their own keys. The rows stay, unreadable.](diagrams/flow/account-deletion.png)

The user confirms with their password. In one transaction, Identity destroys the key, clears the fingerprint of the
email, revokes the sessions and saves `identity.user.forgotten.v1`, which carries only the identifier. Vehicle, AI and
Library receive it and destroy their own keys. If one of them is stopped, RabbitMQ keeps the event until it returns.
From then on nobody can read the person's data, although the rows stay.

Kong checks tokens without calling Identity, so an access token issued before the deletion stays valid for up to 15
minutes. Each service that stores personal data checks its own key first and refuses a user whose key is destroyed. If a
service never had a key for that person, it saves one already destroyed, as a mark.

### Vehicle management

![Flow diagram of vehicle management. A change is saved with its event in the Vehicle database. The events created, updated and deleted go through RabbitMQ. The AI service updates its copy, and Library forgets the deleted vehicle.](diagrams/flow/vehicle-management.png)

Vehicle applies the change and writes its event to the outbox in the same transaction. The broker then carries
`vehicle.vehicle.created.v1`, `vehicle.vehicle.updated.v1` or `vehicle.vehicle.deleted.v1`. The AI service updates its
copy of the vehicle for each of them. The events carry identifiers only: the nickname and the VIN never leave Vehicle.
On deletion, Library clears the vehicle reference in its saved parts and keeps the parts.

### Part search

![Flow diagram of part search. The site shows the parts at once, then adds the shop links as they arrive. Marketplace checks Redis first and then asks Tavily, limited to amazon.com. The search always ends with a published result.](diagrams/flow/part-search.png)

The user searches without an account. The site sends the search through Kong, which counts the request in Redis and
routes it to Catalog. Catalog returns the parts at once, each with its evidence, and publishes
`catalog.part-search.completed.v1`. Marketplace then looks for links to those codes in Redis, where links are kept for
24 hours. Only when none are kept does it ask Tavily, with the codes alone, for pages on amazon.com. It keeps the titles
that contain a searched code, streams the links to the site, saves the offers and publishes
`marketplace.offer-search.completed.v1` with the status `completed`, `partial` or `failed`. If Tavily fails or its quota
is used up, the search is marked `failed`, and the parts stay visible without links.

When the search is by description, Catalog first asks Gemini for the embedding of the text. If that call fails, the
search uses text matching only. This branch is not drawn in the diagram.

### Agent conversation

![Flow diagram of an agent conversation. The message goes through Kong to the AI service, which asks Gemini for a tool. The AI service publishes a request, waits up to 10 seconds for each answer, and then replies with the results that arrived.](diagrams/flow/agent-conversation.png)

The signed-in user sends a message through Kong, which checks the access token. The AI service saves the message
encrypted, reads its copies of the vehicle, removes emails and VINs from the text and sends it with the make, model,
year and engine to Gemini. Gemini chooses a tool. For a parts search, the AI service publishes
`ai.part-search.requested.v1` through its outbox. Catalog answers with `catalog.part-search.completed.v1`, and
Marketplace then searches for links. The AI service waits up to 10 seconds for each answer. It then asks Gemini for the
reply text and returns the parts and links that arrived.

### Saved parts

![Flow diagram of saved parts. Library keeps its own copies of parts and of offers, filled by events, and saves, lists or removes entries without calling other services.](diagrams/flow/saved-parts.png)

Catalog publishes `catalog.part.published.v1`, and Marketplace publishes `marketplace.offer-search.completed.v1`.
Library receives both and fills its own copies. The signed-in user then saves, lists or removes parts. Each action goes
through Kong to Library, which reads and writes its own database. Library never calls another service.

### Catalog import

![Flow diagram of catalog import. A team member runs the import of one source. Catalog extracts, normalizes and validates the rows, rejects the invalid ones, stores the valid ones with their source and page, and publishes the events. Vehicle, AI and Library update their copies.](diagrams/flow/catalog-import.png)

A team member runs the import of one source, which is a PDF or NHTSA. Catalog extracts the rows and where each one came
from. For a PDF it keeps the file in MinIO. For NHTSA it asks for the vehicles. It normalizes the vehicles and part
codes, then validates each row. Invalid rows are rejected and listed for the team member. Valid rows are saved with their
source and page, together with the events, in one transaction. Vehicle, AI and Library then update their copies.

Before saving, Catalog also asks Gemini for the vector of each part description. If that call fails, the part is saved
without a vector and is still found by text.

### Events

The table lists every event of the MVP. The name of each event is also its routing key in RabbitMQ.

| Event | Producer | Consumers | Purpose |
| --- | --- | --- | --- |
| `identity.user.forgotten.v1` | Identity | Vehicle, AI, Library | Destroy the key of that user |
| `catalog.vehicle-variant.published.v1` | Catalog | Vehicle, AI | Know which vehicles exist |
| `catalog.part.published.v1` | Catalog | Library | Show saved parts without asking Catalog |
| `vehicle.vehicle.created.v1` | Vehicle | AI | Let the agent know the user's vehicles |
| `vehicle.vehicle.updated.v1` | Vehicle | AI | Keep the agent's vehicle copy current |
| `vehicle.vehicle.deleted.v1` | Vehicle | AI, Library | Forget the vehicle; the saved part stays |
| `ai.part-search.requested.v1` | AI | Catalog | The agent needs parts |
| `catalog.part-search.completed.v1` | Catalog | Marketplace, AI | Parts found, with their equivalent codes |
| `marketplace.offer-search.completed.v1` | Marketplace | AI, Library | Links found for those codes |

## C4 model

The C4 model draws the system at four levels: context, containers, components and code. This document includes the
context and container levels and one component diagram per service. The code level is not drawn in the MVP.

Inside a service, each feature has its own folder. What two or more features need lives in the `Core`, which any feature
can use. A feature never uses another feature, and the core never uses a feature. What only one feature needs stays
inside it. That includes its data sources: each one is a folder of the feature that reads it, with its own adapter.

### Context

![C4 context diagram of Kardo. A user searches parts and a team member imports catalogs. Kardo uses NHTSA, Tavily, Gemini and an email server. The user opens Amazon links directly.](diagrams/c4/context.png)

A user searches for parts, manages vehicles and chats with the agent. A team member imports catalogs. Kardo calls NHTSA
for vehicle data, Tavily for shop pages with part codes, Gemini for text and vehicle data, with no personal information,
and an email server for account messages. Amazon is shown only as the destination of a link that the user opens. Kardo
never calls it.

### Containers

![C4 container diagram of Kardo. The site calls Kong, which routes to six services. Each service has its own PostgreSQL database. Services exchange events through RabbitMQ. Redis, MinIO and the external systems are shown with their roles.](diagrams/c4/containers.png)

The site, built with Next.js, calls the API through Kong. Kong routes each request to one of six NestJS services:
Identity, Vehicle, Catalog, Marketplace, AI and Library. Each service has its own PostgreSQL database. Services exchange
events only through RabbitMQ. Kong counts requests in Redis, and Marketplace keeps links in Redis. Catalog keeps the
PDFs in MinIO.

### Identity components

![C4 component diagram of the Identity service. The features are registration, sessions, password recovery, profile and account deletion. The core has the cipher for personal data, the password hasher, the user repository and the email sender.](diagrams/c4/identity-components.png)

Each account action is a feature; profile includes the password and email changes. All of them use the core: the cipher
that encrypts and decrypts with the user's key, the Argon2id password hasher, the user repository and the `EmailSender`
contract, which separates a message from the server that delivers it. Password recovery and profile both send messages. Account deletion saves `identity.user.forgotten.v1` and has the outbox publisher that
sends it, because no other feature publishes events.

### Vehicle components

![C4 component diagram of the Vehicle service. The features are vehicle management, vehicle options, variant synchronization and user forgetting. The core has the cipher for personal data and the repository.](diagrams/c4/vehicle-components.png)

Vehicle management creates, edits and deletes the user's vehicles. Vehicle options offers the makes, models, years and
engines to choose from, read from the local copy that variant synchronization keeps current. User forgetting destroys the
key of a person when Identity announces it.

### Catalog components

![C4 component diagram of the Catalog service. The part search feature answers requests. The catalog import feature has the contracts of the sources and the adapters of NHTSA, MAHLE filters 2025 and Wagner brakes 2023. The core has the embedding model with its Gemini adapter, the repository and the outbox publisher.](diagrams/c4/catalog-components.png)

The Catalog service has two features: part search and catalog import. Each source is a folder inside catalog import. The
import use case reads each source through three contracts: `VehicleSource`, `FitmentSource` and `EquivalenceSource`.
Each source adapter implements the contracts it supports. Search and import both turn descriptions into vectors, so the
`EmbeddingModel` contract and its Gemini adapter are in the core. The repository saves parts, sources and outbox events
in one transaction, and the outbox publisher sends them to RabbitMQ.

### Marketplace components

![C4 component diagram of the Marketplace service. Its only feature, offer search, has the OfferSource contract, the Tavily adapter that implements it, a link cache in Redis, and an outbox publisher that sends the result events.](diagrams/c4/marketplace-components.png)

The offer search feature starts a search for each part-search result. It looks up the codes in the link cache first, then
asks the `OfferSource` contract, which the Tavily adapter implements. Tavily is limited to amazon.com. The results are
saved with the usage count and an outbox event, and the outbox publisher sends `marketplace.offer-search.completed.v1`.
Marketplace has one feature, so it has no core.

### AI components

![C4 component diagram of the AI service. Its controller and event consumers call use cases. The use case for answering a message uses the LanguageModel contract, implemented by the Gemini adapter, and the repositories for conversations and the vehicle copy.](diagrams/c4/ai-components.png)

The conversations controller serves the messages and the history. The results consumer receives the part and link
results, and the answer use case waits up to 10 seconds for each. The `LanguageModel` contract separates the agent from
the model. The Gemini adapter implements it, and it sends no personal data. Conversations are encrypted by the cipher in
the core. Other consumers keep the vehicle copies current and destroy the key of a forgotten user. The repositories
write to the AI database, and the outbox publisher sends `ai.part-search.requested.v1`.

### Library components

![C4 component diagram of the Library service. The features are saved parts, catalog and offer synchronization, vehicle removal and user forgetting. The core has the cipher for personal data and the repository.](diagrams/c4/library-components.png)

Saved parts serves the user's list from Library's own data. Synchronization fills the copies of parts and offers. Vehicle
removal clears the reference to a deleted vehicle and keeps the part. User forgetting destroys the key of a person.
Library publishes no event, so it has no outbox publisher.

## Hypothetical cloud deployment

This deployment is hypothetical. Kardo is not deployed to AWS, and no AWS resource is created or priced here. The daily
environment runs on Docker Compose on the developer's machine. The production simulation runs on a local kind cluster,
managed with Helm and Argo Rollouts. The diagram below shows how a real cloud deployment could be organized.

![Hypothetical AWS deployment diagram. Users reach the site through Route 53, then AWS WAF, then CloudFront. An Application Load Balancer spans two availability zones and sends traffic to Amazon EKS in private subnets. RDS for PostgreSQL, ElastiCache for Redis and Amazon MQ for RabbitMQ sit in private data subnets. S3, SES, Secrets Manager, ECR and CloudWatch serve the cluster.](diagrams/cloud/aws.png)

Route 53 gives the address of the site. AWS WAF then inspects each request, and only the accepted ones reach CloudFront,
which delivers the content. In the AWS console, the WAF rules are attached to the CloudFront distribution. An
Application Load Balancer in the public subnets of two availability zones receives the rest. Amazon EKS runs Kong, the
six services and the site in private application subnets. The data services (RDS for PostgreSQL, ElastiCache for Redis
and Amazon MQ for RabbitMQ) run in private data subnets. NAT gateways let the cluster reach NHTSA, Tavily and Gemini.
Amazon S3 stores the catalog PDFs, Amazon SES sends account emails, and Secrets Manager, Amazon ECR and CloudWatch cover
secrets, images and logs. The master keys would live in Secrets Manager.

## Decision records

Each record has the same fields: Status, Context, Decision, Alternatives and Consequences. Where no
alternative was considered, the record says "None recorded". A decision is never deleted: if it changes, a new
record replaces it and both say so.

### Kardo as the name of the product and the agent

**Status:** Accepted, 2026-12-30

**Context:** The product needed a name that sounds like a proper name and is pronounced the same in Spanish and English.
The name comes from *cardán*, the shaft that carries the engine's force to the wheels.

**Decision:** The brand is the agent. The tagline is "Vos conocés tu carro. Kardo, las piezas." In code, the name is
written only in one configuration file of the site, so a rename stays in one place.

**Alternatives:** Calza, Cranker (slang for a drug) and Clanker (an insult against AI) were discarded.

**Consequences:** Domain names and trademark registration must be checked before any commercial use.

### The MVP covers filters and brakes for five brands

**Status:** Accepted, 2026-12-30

**Context:** Filters and brakes are the categories with usable PDF catalogs.

**Decision:** Filters come first and brakes after, for Toyota, Mazda, Nissan, Honda and Kia. The MVP includes accounts,
vehicles, search, compatibility, equivalences, saved parts and the agent conversation.

**Alternatives:** Lights were discarded. The reviewed catalog is European and does not include common models in the
country.

**Consequences:** Photographs, lights, shared links, national shops, WhatsApp, prices and mechanical assistance are out
of the MVP.

### Initial data sources

**Status:** Accepted, 2026-12-30

**Context:** Vehicles come from NHTSA and from PDFs. Compatibility comes from the MAHLE 2025 filters PDF and the Wagner
2023 brakes PDF. Equivalences come from the MAHLE PDF. Shop links come from a search through Tavily. Several shop sites
block or prohibit automatic reading, and no permission will be requested from them.

**Decision:** Use these sources. Shop links come from Tavily, limited to amazon.com.

**Alternatives:** eBay, which requires approval and a contract. Super Repuestos, RockAuto, PartSouq, Amayama, K&N and
other sites that block or prohibit automatic reading.

**Consequences:** No blocks are bypassed. A link is shown only if the product title contains the searched code or an
equivalent. If two sources disagree, the equivalence is not presented as verified.

### One adapter and one folder per data source

**Status:** Accepted, 2026-12-30

**Context:** Sources differ in format and reliability. Replacing one of them must not affect the others.

**Decision:** Each source meets the contract of its data type: vehicles, compatibility, equivalences, offers or the AI
model. It is enabled by configuration. All sources pass the same contract tests.

**Alternatives:** None recorded.

**Consequences:** Adding a source takes development. Uploading a file is not enough.

### Tables verify and vectors only interpret

**Status:** Accepted, 2026-12-30

**Context:** A similar code can be a different part.

**Decision:** Compatibility and equivalences from the PDFs are stored as exact data, with their source and page.
Search by meaning is used only to understand descriptions.

**Alternatives:** Letting the AI answer from the PDFs alone, by searching for similar passages. Discarded because it can
return a similar code that is a different part.

**Consequences:** The team loads the PDFs with a script. The PDFs are not committed to the public repository, for
copyright reasons.

### Services communicate only through events

**Status:** Accepted, 2026-12-30. Replaces, in part, the record "Microservices with choreographed events".

**Context:** The project aims to simulate a large real system, with decoupled services.

**Decision:** Services use only RabbitMQ to communicate with each other. The site reaches each service over HTTP through
Kong.

**Alternatives:** HTTP calls between services, which the first vision allowed. Discarded because a service that is down
would stop the ones that call it.

**Consequences:** Each service keeps copies of the external data it needs and updates them with events. Search results
arrive in parts, as they are found.

### Gemini on its free plan

**Status:** Accepted, 2026-12-30

**Context:** The project has no budget for AI services.

**Decision:** The agent uses Gemini models within their free limits. No local models are used.

**Alternatives:** Local models, which the decision excludes.

**Consequences:** Searching by name or code works without AI. No personal data is sent, because Google uses data from
the free plan to improve its products.

### Accounts with email and password

**Status:** Accepted, 2026-12-30

**Context:** Registration, log in, recovery and profile are the minimum that covers the full account journey.

**Decision:** Registration uses only an email. The user can change it later, by confirming a link sent to the new email.
Mailtrap is used for tests and Gmail SMTP for production.

**Alternatives:** An email that never changes, which was discarded because the Personal Data Protection Law of El
Salvador gives each person the right to correct their data (article 9).

**Consequences:** Before phase 2, the project owner must set up both email services. Registration tells the person when
an email already has an account. This is clearer, but it lets someone check whether an email is registered; the limit
per address reduces that risk.

### One repository with separate deployments

**Status:** Accepted, 2026-12-30

**Context:** Deployment concerns are separate from each service.

**Decision:** Each service lives in its own top-level folder, divided by feature, with its own Dockerfile. Docker Compose
and Helm live in the `infrastructure` folder.

**Alternatives:** One repository per service, and a shared `services` folder. Discarded in favor of one top-level folder
per service in a single repository.

**Consequences:** No service folder contains deployment configuration.

### CI with one security gate and simulated CD

**Status:** Accepted, 2026-12-30

**Context:** The pipeline should save CI minutes and prevent unsafe merges.

**Decision:** CI runs only on pull requests to `main` or `development`. Fast checks run first: secret scanning, linters
and unit tests. Then come the slower jobs: CodeQL, image builds, Trivy and the SBOM. A single security gate decides
whether the change can be merged. CD runs when changes reach `main`. It publishes only the applications that
changed since their last version, each with its own package, tag and version.

**Alternatives:** None recorded.

**Consequences:** If a fast check fails, the slower jobs do not run. The security gate must be required in the GitHub
branch rules for `main` and `development`.

### Public search with a limit per address

**Status:** Accepted, 2026-12-30

**Context:** Search is the entry point of the product, so it should not require an account. Abuse still needs to be
limited without accounts.

**Decision:** Search is public, with a limit on requests per address. The agent, vehicles and saved parts require an
active account.

**Alternatives:** Requiring an account for every search. It protects the search quota better, but people could not try
Kardo before signing up, and search engines could not show the search page.

**Consequences:** The first limit is 10 searches a minute and 100 a day for each address, set by configuration. The
gateway needs Redis to count requests. People who share an address also share the limit. The vehicle that a visitor
chooses is not saved.

### Microservices with choreographed events

**Status:** Partially superseded by "Services communicate only through events".

**Context:** Demonstrating distributed-system concepts is part of the academic goal.

**Decision:** Independent services, each owning its data, communicate over HTTP and through RabbitMQ events. No service
queries another service's database.

**Alternatives:** None recorded.

**Consequences:** No service reads another service's database. The HTTP communication between services was later
removed, and the events remain.

### Base technologies

**Status:** Accepted, 2026-12-30

**Context:** TypeScript across the whole system, and mature tools with free local use.

**Decision:** Next.js for the site, NestJS for the services, PostgreSQL with pgvector, Redis, MinIO and Kong as the
gateway.

**Alternatives:** None recorded.

**Consequences:** One language covers the services and the site.

### Docker Compose for daily work and kind for production simulation

**Status:** Accepted, 2026-12-30

**Context:** Compose starts faster and uses fewer resources. Kubernetes is used to practice real operations without cloud
cost.

**Decision:** Daily development runs on Docker Compose. The production simulation runs on a local kind cluster, with Helm
and canary releases managed by Argo Rollouts.

**Alternatives:** k3d, not chosen because kind was already installed. Helm in both environments, which was replaced: Helm
is used only in the simulation.

**Consequences:** The first vision proposed Helm in both environments. Now only the simulation uses it.

### The AI helps discover and the data verifies

**Status:** Accepted, 2026-12-30

**Context:** A wrong part costs money and can affect safety.

**Decision:** The agent never states compatibility without a recorded source and date. Every result is classified as
Verified compatible, Potentially compatible, Not verified or Incompatible.

**Alternatives:** None recorded.

**Consequences:** A result without evidence is shown as Not verified, never as a fit.

### Shop links kept for 24 hours in Redis to protect the search quota

**Status:** Accepted, 2026-12-30

**Context:** Tavily's free plan includes 1000 searches a month. Searching the same codes again would use that quota
again.

**Decision:** Marketplace looks up the codes in Redis first and keeps the links for 24 hours. It calls Tavily only when
no links are kept. The usage of each provider in each month is recorded in the Marketplace database.

**Alternatives:** None recorded.

**Consequences:** A shown link can be up to 24 hours old. The monthly usage is recorded, so the quota can be tracked.

### TypeScript 6.0 instead of 7

**Status:** Accepted, 2026-12-30

**Context:** Tested on 2026-12-30. Prettier works with TypeScript 7.1, but `typescript-eslint` stops with an error. The
NestJS CLI also uses TypeScript 6.0.

**Decision:** Stay on TypeScript `~6.0`.

**Alternatives:** TypeScript 7.1, which was rejected because `typescript-eslint` does not support it yet.

**Consequences:** The version is reviewed when `typescript-eslint` and the NestJS CLI support TypeScript 7.

### Catalog computes vectors behind the EmbeddingModel contract, with text search as fallback

**Status:** Accepted, 2026-12-30

**Context:** Searching by description needs to match meaning. Vectors must not decide compatibility.

**Decision:** Catalog computes the embeddings through the `EmbeddingModel` contract. The Gemini adapter implements it.
Without a model, search falls back to text.

**Alternatives:** Asking the AI service for the vectors through events, which would make every search by description wait
for another service. Searching by text only, which misses parts described with other words.

**Consequences:** Description search depends on the model. Compatibility and equivalences still come from the stored
records.

### Personal data is encrypted with one key per user

**Status:** Accepted, 2026-12-30

**Context:** The Personal Data Protection Law of El Salvador gives each person the right to have their data removed
(article 10). It does not require removal when the data has been dissociated from the person by an irreversible procedure
(articles 4 and 10).

**Decision:** All personal data is stored encrypted with a key that belongs to the user. That key is stored encrypted
with a master key, a secret of the application. When a person asks to be forgotten, only the key is destroyed. The rows
stay. Identifiers are not encrypted. Each service that stores personal data keeps its own keys and its own master key.

**Alternatives:** Deleting the rows, which breaks the relations between services and the history. One key per user
shared by all services, which would have to travel in events and could be left in a queue. One key for everybody, which
cannot forget a single person.

**Consequences:** Encrypted columns cannot be searched or sorted by the database. The email needs a fingerprint to be
found. Losing a master key makes all the data of that service unreadable, so it must be backed up apart from the
database. An old backup of the database still holds the destroyed keys, so backups need an expiry date. Text already
sent to Gemini is outside this protection, which is why personal data is removed first. A lawyer should confirm this
reading of the law before a commercial launch.

### Rows keep their dates and are deleted softly

**Status:** Accepted, 2026-12-30

**Context:** The history of the data must survive a deletion, and a mistake must be reversible.

**Decision:** Every table has `created_at`, `updated_at` and `deleted_at`. Deleting a row sets `deleted_at`.

**Alternatives:** Columns that say who made each change. Not needed now, because only the application writes to the
databases.

**Consequences:** Every query must leave out deleted rows, and the repositories do it in one place. Tables only grow.
Soft deletion alone does not forget a person: destroying the key does.

### Shared code lives in the core of each service

**Status:** Accepted, 2026-12-30

**Context:** Some pieces, such as the embedding model or the encryption, are used by several features of a service.

**Decision:** Code used by two or more features lives in `src/core/`. Features use the core and never each other. The
core never uses a feature. An automatic check in the linter enforces it.

**Alternatives:** Leaving the shared piece inside one feature and using it from the other, which ties both together. One
library shared by all services, which would tie together services that must be independent.

**Consequences:** Small pieces, such as the encryption, are repeated in the services that need them. Code that only one
feature uses stays in it, and moves to the core when a second feature needs it.

### Each service is self-sufficient and shared tools live in workspace

**Status:** Accepted, 2027-01-01

**Context:** Services must be deployed independently, and only the ones that changed are published. With one list of
dependencies in the root, adding a dependency to one service would count as a change in all of them.

**Decision:** Each application keeps its dependency versions, lockfile, TypeScript settings and Dockerfile in its own
folder, and its image is built from that folder alone. The `workspace` folder holds the commands that cover every
application, ESLint and Prettier. No image depends on it.

**Alternatives:** The shared files in the root, or all of them moved to `workspace` with a single lockfile. Both tie the
builds of all the services together.

**Consequences:** A few small files and the dependency versions are repeated in each application, and versions may differ
between services. An update that affects all of them changes one lockfile per application.
