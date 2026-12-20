# Repository conventions

Use Node 24, npm 11 workspaces and the root lock. Keep LF endings. Read README and docs/review.md first. Never commit .env, local data, log files or browser artifacts.

- Keep web providers and router construction in app. Keep route files thin. Regenerate the route tree by running Vite. Use semantic tokens, CSS Modules, Base UI, visible focus, accessible labels, keyboard controls and reduced motion. Read docs/accessibility.md before UI work.
- Public contracts live in packages/contracts. Keep browser code independent of the database and server. Use Ky with cancellation and TanStack Query keys scoped to user and filters.
- Check session, origin and resource ownership on the server. Do not trust roles or IDs from a browser. Match existing Better Auth settings, keep credentials private and avoid logging personal data.
- Change Drizzle tables in packages/database, generate SQL, review constraints and verify upgrades. Use a fresh isolated database for tests.
- Run npm run check, npm run test:integration and npm run e2e for full-stack changes. Exercise npm run smoke after changing setup or build tooling. Document deployment changes in docs/operations.md.
