# 3. Expose typed health responses and traceable failures

## What to build

Expose typed health responses and traceable failures. AFK. Covers stories 7, 8.

7. As a API consumer, I want a documented versioned API with typed errors, so that I can handle invalid input consistently.
8. As an operator, I want redacted logs with request IDs, so that I can trace a failed request safely.

## Acceptance criteria

- [x] OpenAPI and Zod agree.
- [x] Invalid input returns safe structured errors.
- [x] Logs correlate with requests and omit secrets.
- [x] Verify behavior with automated checks, type checking and linting.

## Blocked by

- Blocked by #plans/fullstack/01-workspace.issue.md
