# 13. Manage roles under a last-admin constraint

## What to build

Manage roles under a last-admin constraint. AFK. Covers stories 25.

25. As an administrator, I want guarded role changes, so that I can delegate administration without losing the last admin.

## Acceptance criteria

- [x] Reject unauthorized changes.
- [x] Role changes apply to existing sessions.
- [x] Concurrent changes preserve an administrator.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/12-admin.issue.md
