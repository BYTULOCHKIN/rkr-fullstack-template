# Operations

Use Docker BuildKit targets api and web. Start an isolated PostgreSQL 18 instance with persistent storage. Provide the API container with DATABASE_URL, APP_URL (HTTPS origin without trailing slash), BETTER_AUTH_SECRET, MAIL_FROM and the selected mail credentials via a secret store. Use MAIL_PROVIDER=smtp with SMTP_URL or MAIL_PROVIDER=resend with RESEND_API_KEY. Follow the [email deployment checklist](email.md). Use separate production and migration database users. Run the api image once with node packages/database/cli.js migrate before switching traffic. Do not seed production.

Name the API service api on a private network. Expose web on port 8080 behind TLS termination. Limit direct access to API port 3000. Set TRUST_PROXY=1 only if the sole immediate proxy overwrites forwarded client addresses. Forward the real client address to the nginx edge according to your platform. Keep secrets and query strings out of proxy logs. Confirm readiness at /api/health/ready and liveness at /api/health/live. Roll back the app only to a release compatible with the deployed schema.

## Organization upgrade

Migration 0008 adds private avatar storage and allows an empty creator reference when a member leaves. Back up the database and run the migration before starting the updated API. Install optional dependencies for the deployment platform so Sharp can load its native image decoder. Allow 3 MiB request bodies at the reverse proxy for a 2 MiB file plus multipart headers. Include the organization_avatars table in backups.

Back up before applying migrations 0006 and 0007. Drain the old API and coordinate the web and API rollout. Existing accounts each receive one organization and an admin membership. Existing client and project IDs stay stable. Compare row counts before and after migration and check that every record references a membership in the same organization. The previous API cannot insert rows without an organization.

Forward the X-Organization request header. Keep invitation fragments intact in email links and serve /join through the SPA fallback. Disable link rewriting that discards fragments. Avoid logging request bodies, including invitation acceptance, and limit access to organization events. See the [workspace guide](organizations.md).

## Recovery drill

Back up from a trusted environment with PostgreSQL 18 tools. Keep encrypted copies outside the cluster and restrict access. Never restore over the source database. Set PGHOST, PGUSER and a protected password file, then run:

```sh
pg_dump --format=custom --file=backup.dump rkr
createdb rkr_recovery
pg_restore --exit-on-error --no-owner --dbname=rkr_recovery backup.dump
psql -d rkr_recovery -c 'select count(*) from roles'
```

Check migration history, table counts, permissions and readiness on the restored instance before any cutover. Invalidate old sessions and tokens when restoring a previous point in time. The recovery CI job exercises a separate disposable Compose project.
