# 21. Initialize a clean project from the template

## What to build

Initialize a clean project from the template. AFK. Covers stories 37, 38, 39.

37. As a developer, I want an idempotent setup command and template initializer, so that I can start a named project without manual cleanup.
38. As an operator, I want configuration, backup and restore instructions, so that I can recover a deployment.
39. As a developer, I want a clean-copy smoke test and agent guidelines, so that I can reuse the template without inherited credentials or history.

## Acceptance criteria

- [x] Validate names and preserve existing files and secrets.
- [x] Setup twice and run a clean-copy smoke test.
- [x] Document local and production operations and agent conventions.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/20-delivery.issue.md
