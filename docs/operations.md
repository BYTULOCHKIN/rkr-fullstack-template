# Operations

Use Docker BuildKit targets api and web. Start an isolated PostgreSQL 18 instance with persistent storage. Provide the API container with DATABASE_URL, APP_URL (HTTPS origin without trailing slash), BETTER_AUTH_SECRET, MAIL_FROM and the selected mail credentials via a secret store. Use MAIL_PROVIDER=smtp with SMTP_URL or MAIL_PROVIDER=resend with RESEND_API_KEY. Follow the [email deployment checklist](email.md). Use separate production and migration database users. Run the api image once with node packages/database/cli.js migrate before switching traffic. Do not seed production.

Name the API service api on a private network. Expose web on port 8080 behind TLS termination. Limit direct access to API port 3000. Set TRUST_PROXY=1 only if the sole immediate proxy overwrites forwarded client addresses. Forward the real client address to the nginx edge according to your platform. Keep secrets and query strings out of proxy logs. Confirm readiness at /api/health/ready and liveness at /api/health/live. Roll back the app only to a release compatible with the deployed schema.

## Recovery drill

Back up from a trusted environment with PostgreSQL 18 tools. Keep encrypted copies outside the cluster and restrict access. Never restore over the source database. Set PGHOST, PGUSER and a protected password file, then run:

```sh
pg_dump --format=custom --file=backup.dump rkr
createdb rkr_recovery
pg_restore --exit-on-error --no-owner --dbname=rkr_recovery backup.dump
psql -d rkr_recovery -c 'select count(*) from roles'
```

Check migration history, table counts, permissions and readiness on the restored instance before any cutover. Invalidate old sessions and tokens when restoring a previous point in time. The recovery CI job exercises a separate disposable Compose project.
