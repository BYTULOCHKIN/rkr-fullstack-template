# 14. Create and list private projects

## What to build

Create and list private projects. AFK. Covers stories 26, 27, 32.

26. As a member, I want a form to create a project, so that I can save a first record.
27. As a member, I want a list limited to my projects with an empty state, so that I can find my work.
32. As a member, I want server-enforced ownership, so that another account cannot read or mutate my projects.

## Acceptance criteria

- [x] Validate name and description on both sides.
- [x] Empty and populated states work.
- [x] Owner derives from session and lists are isolated.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/06-sessions.issue.md
