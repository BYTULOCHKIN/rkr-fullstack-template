# RKR Full-stack Template

React 19 and NestJS 11 on Node 24. PostgreSQL 18 stores Better Auth sessions, organization memberships, clients and projects. npm workspaces share Zod contracts and the Drizzle schema.

## First start

### Without Docker on Windows

Run `npm ci`, then `npm run dev:local` from the root. This starts embedded PostgreSQL on 127.0.0.1:55439, runs migrations and launches Mailpit and both applications. The first run needs GitHub access and system tar for the pinned Mailpit download. Register at [the web app](http://localhost:9777/sign-up), open [Mailpit](http://localhost:8025) and click Verify email. This mode always captures mail locally, including when Resend is configured. Keep .local-data private. This mode uses a separate database from Docker. To promote a verified user, stop local dev, run `npm run dev:local -- --admin email@example.com` and restart.

### With Docker

Use Node 24, npm 11 and Docker Compose v2. Run from the repository root.

```sh
npm ci
npm run init -- my-studio
npm run init -- my-studio --apply
npm run setup
npm run dev
```

The two init commands are optional. Preview first. Apply updates the root name, lockfile and default browser name. Setup generates local secrets on first use, preserves existing values, starts PostgreSQL and Mailpit, migrates and seeds roles. Leave the example file untouched. If you maintain your own local services, supply a dedicated local DATABASE_URL and SMTP_URL in .env and run `npm run setup -- --external`. Use only a development database.

Open [the web app](http://localhost:9777), register and follow the confirmation in [Mailpit](http://localhost:8025). Sign in and open Projects. The command palette opens with Ctrl+K or Cmd+K. The home page opens sign-in, or the dashboard for a verified session. Visit [/examples](http://localhost:9777/examples) for the component gallery. [Appearance](http://localhost:9777/settings/appearance) offers six palettes and System, Light or Dark mode. The browser remembers both settings independently. The brightness button and Ctrl/⌘+Shift+D switch modes without changing the palette. Reset to defaults restores Mono and System. Private pages search workspace destinations. Promote an existing verified account once with `npm run admin:bootstrap -- email@example.com`. Further changes go through the admin panel.

Use the exact origin configured as APP_URL. The browser sends same-origin requests via the Vite proxy. The API binds to loopback port 3000 by default. See [development API docs](http://127.0.0.1:3000/api/docs). Authentication is handled separately at /api/auth. Session identifiers live in HttpOnly cookies. The browser does not need a client secret.

## Organizations

Use the sidebar to switch workspaces. Organization administrators can invite members, set permissions, edit private member metadata and review changes in Team. See the [organization guide in Ukrainian](docs/organizations.md) for onboarding, migration and API details.

## Two-factor authentication

Open [Security](http://localhost:9777/settings/security) to enroll an authenticator and save ten single-use backup codes. See the [setup and recovery guide](docs/two-factor.md) before requiring enrollment for administrators.

## Google sign-in

Start with the [Google sign-in walkthrough in Ukrainian](docs/google-sign-in.md) to choose the project owner and configure local login. Use the [OAuth deployment checklist](docs/google-oauth.md) for each new environment. The local redirect URI is `http://localhost:9777/api/auth/callback/google`.

## Development settings

| Variable | Purpose |
| --- | --- |
| APP_URL | Web origin including scheme and port, no trailing slash |
| BETTER_AUTH_SECRET | Per-environment random secret, at least 32 characters |
| POSTGRES_PASSWORD | Local Compose database password, generated once |
| DATABASE_URL | PostgreSQL connection string for the API and migrations |
| MAIL_PROVIDER | smtp (default) or resend. See the [email guide](docs/email.md) for local mail and deployment. |
| MAIL_FROM, MAIL_BRAND | Server sender address and optional display brand for the Mono templates |
| SMTP_URL | Server-only SMTP URL in smtp mode |
| RESEND_API_KEY | Server secret required in resend mode |
| ADMIN_REQUIRE_2FA | Set true to require enrollment for admins. Defaults to false. |
| TOTP_ISSUER | Name in the authenticator app. Defaults to MAIL_BRAND or RKR Studio. |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | Supply both to enable Google. Register APP_URL followed by /api/auth/callback/google with Google. |
| PORT, HOST | API port and bind address. If changing the port export PORT to both dev processes. |
| TRUST_PROXY | Only set to 1 behind a single trusted proxy |
| VITE_APP_NAME | Optional public label in the web workspace |

Server settings go in the root .env. Never expose credentials through VITE variables. Use separate secrets for each deployment. The development database listens on 127.0.0.1:5434 and Mailpit SMTP on 1025.

## Commands

| Command | Result |
| --- | --- |
| npm run dev:web / dev:api | Run just one application |
| npm run infra:up / infra:down | Control local infrastructure while preserving volumes |
| npm run db:generate | Generate SQL after editing the schema. Review and commit migration files. |
| npm run db:migrate / db:seed | Apply SQL or add missing local roles |
| npm run db:studio | Inspect the development database |
| npm run check | Types, lint, unit tests, CLI tests, production builds, web dependency and gzip checks |
| npm run test:integration | Disposable PostgreSQL and HTTP integration scenarios |
| npm run e2e | Test the built applications and captured emails in three browser engines |
| npm run smoke | Initialize, install, set up twice, build and probe a clean copy |
| npm run build | Produce both production builds |

Run `npx playwright install --only-shell chromium firefox webkit` and `npm run build` before browser tests. Integration, browser and clean-copy checks run with temporary embedded PostgreSQL locally and Testcontainers in CI. They do not use your development database. The browser tests intercept mail in a temporary directory. The web budget is 280,000 bytes of gzipped JavaScript across all chunks and 20,000 bytes of gzipped CSS.

## Repository guide

- The web workspace contains route files, UI primitives, feature modules and typed clients. Router construction and providers stay under app.
- The API workspace contains Nest controllers, access checks, error mapping, logs and Better Auth configuration. Express dispatches Better Auth requests directly to its Node handler.
- The contracts package exposes browser-safe request and response schemas. The database package owns Drizzle tables, migration history, connection management and the admin bootstrap.
- [Product requirements](plans/fullstack.prd.md) and [implementation issues](plans/fullstack/) track the approved scope.
- Read [operations](docs/operations.md), [release checks](docs/review.md) and [accessibility](docs/accessibility.md) before publishing.
