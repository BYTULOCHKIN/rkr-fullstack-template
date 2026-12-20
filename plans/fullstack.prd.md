# RKR Full-stack Template

## Problem Statement

A developer starting a commercial application from the React starter must still choose the server architecture, replace sample authentication, coordinate types, provision data services and prove the result works in production. Repeating these decisions makes security, accessibility and delivery inconsistent across projects.

## Solution

Deliver an independent template for small teams. A clean checkout starts a working web client, API, database and development mailbox. A new user verifies an account and manages private projects. Teams can copy that complete feature as a reference, remove demo data and deploy both applications together.

## User Stories

1. As a developer, I want a single reproducible install and dev command, so that I can run React and Nest together.
2. As a developer, I want a browser-visible API health check, so that I can distinguish API failures from UI failures.
3. As a developer, I want validated public and private settings, so that I can correct mistakes without exposing secrets.
4. As a developer, I want local PostgreSQL and captured email, so that I can develop without cloud accounts.
5. As an operator, I want versioned migrations and repeatable seeds, so that I can reproduce and upgrade a database safely.
6. As an operator, I want separate liveness and readiness checks, so that I can detect database outages.
7. As a API consumer, I want a documented versioned API with typed errors, so that I can handle invalid input consistently.
8. As an operator, I want redacted logs with request IDs, so that I can trace a failed request safely.
9. As a visitor, I want a responsive landing page with theme controls, so that I can comfortably explore on any device.
10. As a keyboard user, I want a searchable command palette and visible focus, so that I can move between screens quickly.
11. As a visitor, I want useful forbidden, missing and failed page states, so that I can recover without losing my way.
12. As a visitor, I want email and password registration, so that I can create an account.
13. As a registrant, I want verification and resend emails, so that I can prove ownership of my address.
14. As a member, I want sign-in and a private dashboard, so that I can return to my account.
15. As a member, I want persistent sessions and safe return navigation, so that I can resume my work after reload.
16. As a member, I want logout and cache cleanup, so that another user cannot see my data.
17. As a member, I want a password reset email with a single-use link, so that I can recover access.
18. As a member, I want a password change with reauthentication, so that I can replace compromised credentials.
19. As a visitor, I want Google sign-in when enabled, so that I can use an existing identity.
20. As a member, I want editable profile and appearance preferences, so that I can personalize my account.
21. As a member, I want verified email changes, so that I can move to a new address safely.
22. As a member, I want a list of active sessions and revocation, so that I can sign out other devices.
23. As a member, I want confirmed account deletion, so that I can remove my account and owned data.
24. As an administrator, I want a restricted user directory, so that I can inspect accounts and roles.
25. As an administrator, I want guarded role changes, so that I can delegate administration without losing the last admin.
26. As a member, I want a form to create a project, so that I can save a first record.
27. As a member, I want a list limited to my projects with an empty state, so that I can find my work.
28. As a member, I want search, ordering and pagination, so that I can navigate large lists.
29. As a member, I want a reloadable detail page, so that I can return to one project.
30. As a member, I want optimistic edits with recovery on failure, so that I can see changes immediately and trust saved data.
31. As a member, I want confirmed project deletion, so that I can remove obsolete work.
32. As a member, I want server-enforced ownership, so that another account cannot read or mutate my projects.
33. As a maintainer, I want browser and accessibility checks, so that I can catch regressions in critical flows.
34. As a maintainer, I want a security review and automated negative tests, so that I can verify trust boundaries.
35. As an operator, I want container builds and shutdown handling, so that I can deploy and stop services reliably.
36. As a maintainer, I want CI checks and dependency updates, so that I can review changes with evidence.
37. As a developer, I want an idempotent setup command and template initializer, so that I can start a named project without manual cleanup.
38. As an operator, I want configuration, backup and restore instructions, so that I can recover a deployment.
39. As a developer, I want a clean-copy smoke test and agent guidelines, so that I can reuse the template without inherited credentials or history.

## Implementation Decisions

1. **Workspace and onboarding.** Node 24, npm 11 workspaces and one lockfile. Separate web and API applications share contracts, database tooling and lint and TypeScript presets. The browser never imports server code. Setup validates prerequisites, creates missing local settings with fresh secrets, starts PostgreSQL and Mailpit with Compose, waits with a deadline, migrates and seeds development data. Repeated runs preserve custom settings and records. Support explicitly supplied services. Initialization validates names and previews edits before writing. Never copy local credentials, dependencies or Git history.
2. **React experience.** Reuse the React 19, Vite, Compiler and TypeScript starter. Preserve TanStack Router, Query, Form and Hotkeys, Base UI, CSS Modules, semantic tokens, Motion, Hookz, Sonner, Ky and Zod. Keep feature logic beside features. Use a responsive shell, light, dark and system appearance, accessible search, keyboard shortcuts, route feedback illustrations and reduced motion. Support loading, empty, busy, validation, network and retry states.
3. **API and observability.** Modular NestJS with Express. Serve first-party traffic on one origin using development proxying and production routing. Separate Better Auth endpoints from versioned REST resources. Validate query, path and body at the server boundary. Reuse public Zod contracts for form validation, response parsing and OpenAPI. Keep the auth protocol intact. Application failures carry HTTP status, machine code, safe message, optional field errors and request ID. Use Pino, redact credentials, limit payloads, restrict documentation exposure, enable Helmet, rate limits, trusted origins and CSRF protections. Liveness checks the process, readiness checks dependencies with timeouts. Drain requests and close connections during shutdown.
4. **Persistence.** PostgreSQL and Drizzle with one migration history for Better Auth and application tables. Review generated SQL and run migrations as a deployment step. No automatic schema pushes. Pool connections, enforce foreign keys, unique identities and role constraints, use transactions for multi-record changes and index owner and ordering fields. Development-only seeds are opt-in outside local setup. Include Studio access and recovery procedures.
5. **Identity and email.** Better Auth with Drizzle storage and React client replaces the starter token example. Server-side sessions use HttpOnly cookies with production Secure settings. Validate origins and redirects. Require verified email for password access, enforce expiration and replay protection and avoid account enumeration. React Email templates use SMTP through Nodemailer and Mailpit locally. Include verification, password recovery and change notifications. Google OAuth requires explicit credentials. Clear scoped Query data on identity changes or loss of access. Do not automatically replay mutations.
6. **Accounts and administration.** Protect API routes by default. Public exceptions are explicit. Members can manage profile, email, password, sessions and deletion. Require fresh proof for sensitive operations. Confirm the new email and notify the old address. Deletion removes owned projects and sessions after explicit confirmation. Roles are member and admin. Provide an explicit first-admin provisioning procedure. Never accept a role from registration. Serialize last-admin checks across demotion and deletion. An administrator manages accounts without implicit access to private projects.
7. **Projects.** Authenticated collection reads and creation plus detail reads, edits and deletion. Each project has a UUID, owner derived from the session, trimmed name of 3–100 characters, optional description up to 500 characters and timestamps. Filter by owner in every database operation. Return the same missing-resource response for absent and foreign IDs. Validate pagination bounds and allowlisted sorts, use deterministic tie breaking and keep search state in the URL. Forward cancellation signals. Isolate query keys by identity and filters. Roll back failed optimistic edits without losing newer edits.
8. **Delivery.** Provide production containers, example routing, migration and rollback guidance, CI for pull requests and main, dependency updates and local Git checks. Validate both apps, contracts and a clean generated copy. Record bundle sizes, security findings and accessibility results. Publishing and account provisioning require operator action.

## Testing Decisions

- Assert public behavior and observable outcomes. Reuse the React starter's isolated Query clients, MSW, role-based assertions, CLI fixtures, Playwright and axe patterns. Add Vitest, Supertest and real PostgreSQL integration suites. Use Testcontainers in CI and allow an explicitly isolated test database locally. Reject production targets. Avoid shared mutable fixtures.
- Check fresh and incremental migrations, repeat seeds, rollback, unique constraints, concurrent administrator changes, unavailable database and recovery.
- Exercise real cookies and captured mail through registration, resend, verification, reset, replay, expiry, email change, logout and session revocation. Stub external OAuth only at the provider boundary. Test disabled configuration, failed callbacks, hostile origins, redirects, rate limits, redaction and privilege escalation.
- Use two independent accounts for all project operations. Check invalid input, duplicate sort keys, empty pages, stale queries, failed optimistic writes and cache isolation across logout.
- Cover first start, navigation, account recovery, projects and restricted administration in browsers. Check keyboard order, focus restoration, small screens, themes, reduced motion and error states. Review incomplete axe results manually. Document any checks that require real credentials.
- Run setup twice on a clean fixture. Verify failed prerequisites, occupied ports, secret preservation, generated app builds, container readiness and graceful termination. Require type checks, lint, unit and integration tests, browser checks and builds in CI.

## Out of Scope

Multi-tenancy, invitations, billing, object storage, Redis, queues, WebSockets, translations, two-factor authentication, passkeys, magic links, GitHub OAuth, impersonation, Sentry, OpenTelemetry, microservices, Turborepo and a selectable feature installer. No public deployment or remote repository creation in this iteration.

## Further Notes

Keep the two existing templates independent. A release candidate must demonstrate a clean local start, a verified user completing the private project lifecycle and reproducible checks from a separate checkout. Record the difference between simulated provider tests and live-provider validation.
