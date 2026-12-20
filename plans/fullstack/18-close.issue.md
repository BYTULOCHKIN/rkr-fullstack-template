# 18. Close an account with fresh proof

## What to build

Close an account with fresh proof. AFK. Covers stories 23, 25, 32.

23. As a member, I want confirmed account deletion, so that I can remove my account and owned data.
25. As an administrator, I want guarded role changes, so that I can delegate administration without losing the last admin.
32. As a member, I want server-enforced ownership, so that another account cannot read or mutate my projects.

## Acceptance criteria

- [x] Require explicit confirmation and fresh credentials.
- [x] Remove sessions and owned records only.
- [x] Protect the final administrator.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/11-devices.issue.md
- Blocked by #plans/fullstack/13-roles.issue.md
- Blocked by #plans/fullstack/17-delete.issue.md
