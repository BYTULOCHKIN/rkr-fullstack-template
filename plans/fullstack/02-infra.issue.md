# 2. Provision local database and SMTP capture and report readiness

## What to build

Provision local database and SMTP capture and report readiness. AFK. Covers stories 4, 5, 6.

4. As a developer, I want local PostgreSQL and captured email, so that I can develop without cloud accounts.
5. As an operator, I want versioned migrations and repeatable seeds, so that I can reproduce and upgrade a database safely.
6. As an operator, I want separate liveness and readiness checks, so that I can detect database outages.

## Acceptance criteria

- [x] Compose services have bounded startup checks.
- [x] Fresh migrations and repeated development seeds succeed.
- [x] Unavailable PostgreSQL changes readiness without killing liveness.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/01-workspace.issue.md
