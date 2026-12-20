# Accessibility guide

Target WCAG 2.2 AA. The examples are regression fixtures. Passing automated checks is only part of the review.

## Components

- Start each page with one main landmark with id main and tabIndex -1. Give it an informative h1. The skip link focuses main. The route announcer reads the heading on path changes.
- Use Button for actions, a real link for navigation and IconButton with an accessible name for a symbol. Direct render overrides such as a div get Base UI keyboard support. When a custom component renders a non-button tag, set nativeButton to false. Preserve its forwarded ref and event props.
- Use disabled for unavailable actions. Add focusableWhenDisabled if the current control must retain focus. Use loading while an operation is running and announce the outcome with a status message.
- Compose Dialog.Root, Trigger, Content, Title, Description and Close. Keep an operable close button. Confirm Escape returns focus, and tabbing stays inside while open.
- Use TextField with a visible label, name, autocomplete and appropriate input type. Supply a description and meaningful error. Focus the first invalid field on submit. Avoid moving the submit button between pointer down and click.
- Keep combobox input, active item, controls and expanded state synchronized. Verify empty results, arrow keys, Enter, Escape, touch, outside click and focus after selection.
- Use the semantic colors in the global stylesheet. Check both themes, focus rings, forced colors and zoom. Keep targets at least 32 CSS pixels in the starter. Use reduced-motion preferences for every animation.

## Verification

Run npm run tsc, npm run lint and npm test. Install Playwright browsers with npx playwright install chromium firefox webkit --only-shell. Build with npm run build before npm run e2e. The browser suite runs in Chromium, Firefox and WebKit. Forced colors are emulated in Chromium. Review axe incomplete findings in the Playwright report, especially contrast against gradients.

Check the following manually with NVDA and Firefox or Chrome on Windows, and VoiceOver with Safari on macOS or iOS.

1. Navigate by headings and landmarks. Verify the skip link and page change announcements.
2. Open search using the displayed keyboard shortcut. Verify result count, active option and selection announcements. Try a query with no matches.
3. On /examples, change the counter to zero. Confirm focus stays on Decrease and the unavailable state and count are announced.
4. Submit an invalid email. Check the label, error and description, correct the value and confirm success.
5. Open a dialog, confirm its title and description, and close it using both Escape and the close button.
6. Check text at 200% zoom and reflow at 320 CSS pixels. Verify each theme and motion preference.

Reference the [WCAG 2.2 criteria](https://www.w3.org/TR/WCAG22/) and [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) when introducing new interaction patterns.
