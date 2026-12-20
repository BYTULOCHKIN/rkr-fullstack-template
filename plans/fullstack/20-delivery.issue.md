# 20. Deliver production builds and automation

## What to build

Deliver production builds and automation. AFK. Covers stories 35, 36, 38.

35. As an operator, I want container builds and shutdown handling, so that I can deploy and stop services reliably.
36. As a maintainer, I want CI checks and dependency updates, so that I can review changes with evidence.
38. As an operator, I want configuration, backup and restore instructions, so that I can recover a deployment.

## Acceptance criteria

- [ ] Containers expose health and terminate cleanly.
- [x] CI checks workspaces, integration and browsers.
- [ ] Document and exercise backup and recovery.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/19-audit.issue.md

Local checks passed for builds, API shutdown and readiness. Container and dump/restore checks are implemented in CI and await a Docker host.
