# 16. Open and edit a project with optimistic feedback

## What to build

Open and edit a project with optimistic feedback. AFK. Covers stories 29, 30, 32.

29. As a member, I want a reloadable detail page, so that I can return to one project.
30. As a member, I want optimistic edits with recovery on failure, so that I can see changes immediately and trust saved data.
32. As a member, I want server-enforced ownership, so that another account cannot read or mutate my projects.

## Acceptance criteria

- [x] Deep links reload correctly.
- [x] Failed edits restore valid cached data.
- [x] Foreign reads and writes behave like missing IDs.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/14-projects.issue.md
