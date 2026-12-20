# Release review

Automated checks exercise keyboard navigation, focus return, mobile layout, reduced motion, themes, missing pages, registration and the full private project lifecycle. Review axe attachments in the Playwright HTML report. Automated checks do not replace screen reader, touch device or high zoom testing. Follow the accessibility guide before publishing.

The server treats the application origin as the only trusted browser writer. Private routes check the current verified session. Resource queries include the authenticated owner, even for administrators. Integration tests cover wrong-origin writes, role and owner injection, cross-account access, session termination, single-use password resets, two-mailbox changes and last-admin concurrency. Production must terminate TLS, use a trusted reverse proxy, provision separate secrets and restrict database access. Rate limits are per process. Configure shared enforcement before running replicas. Logs deliberately omit headers, query strings and bodies.

Test authenticator enrollment, backup code recovery, trusted devices and the optional admin policy using the [2FA checklist](two-factor.md). Review the Google challenge hook when updating Better Auth.

Google authorization is simulated at the provider boundary. Captured links verify application behavior. A loopback SMTP fixture separately checks HTML and plain text delivery. Validate real OAuth consent, SMTP deliverability, proxy addresses, backups and recovery against staging before launch.

The Mono entry artwork is decorative. With the default brand, the lowest sampled contrast of white text against the artwork was 6.2:1 across nine Chromium viewport sizes from 320 to 2560 CSS pixels, at rest and on hover. Check again when replacing the artwork or changing the brand. Test keyboard toggling, saved light and dark modes and reduced motion.
