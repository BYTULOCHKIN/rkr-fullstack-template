# 7. Recover a forgotten password and rotate it from settings

## What to build

Recover a forgotten password and rotate it from settings. AFK. Covers stories 17, 18.

17. As a member, I want a password reset email with a single-use link, so that I can recover access.
18. As a member, I want a password change with reauthentication, so that I can replace compromised credentials.

## Acceptance criteria

- [x] Reset responses avoid enumeration.
- [x] Expired and replayed links fail.
- [x] Changing password checks current credentials and sends notice.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/06-sessions.issue.md
