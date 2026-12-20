# Release review

Automated checks exercise keyboard navigation, focus return, mobile layout, reduced motion, themes, missing pages, registration and the full private project lifecycle. Review axe attachments in the Playwright HTML report. Automated checks do not replace screen reader, touch device or high zoom testing. Follow the accessibility guide before publishing.

The server treats the application origin as the only trusted browser writer. Private routes check the current verified session. Resource queries include the authenticated owner, even for administrators. Integration tests cover wrong-origin writes, role and owner injection, cross-account access, session termination, single-use password resets, two-mailbox changes and last-admin concurrency. Production must terminate TLS, use a trusted reverse proxy, provision separate secrets and restrict database access. Rate limits are per process. Configure shared enforcement before running replicas. Logs deliberately omit headers, query strings and bodies.

Google authorization is simulated at the provider boundary. Captured links verify application behavior. A loopback SMTP fixture separately checks HTML and plain text delivery. Validate real OAuth consent, SMTP deliverability, proxy addresses, backups and recovery against staging before launch.

Axe marked text over gradients for manual contrast review. At the darkest light-theme and lightest dark-theme gradient stops, accent on tint is 6.00 and 6.66. Muted text on subtle is 6.78 and 8.66. Primary action contrast is 7.05 and 8.38. Check rendered results again when changing artwork or tokens.
