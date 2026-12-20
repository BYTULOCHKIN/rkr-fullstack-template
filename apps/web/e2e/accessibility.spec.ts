import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

async function audit(page: Page, state: string) {
    const { violations, incomplete } = await new AxeBuilder({ page }).analyze();
    if (incomplete.length)
        console.log(
            state,
            incomplete.map((c) => [c.id, c.nodes.map((n) => n.target)])
        );
    await test.info().attach(state + '-manual-review', {
        body: JSON.stringify(incomplete.map((check) => ({ id: check.id, nodes: check.nodes.map((n) => n.target) }))),
        contentType: 'application/json',
    });
    expect(violations.flatMap((v) => v.nodes.map((n) => [v.id, n.target, n.failureSummary]))).toEqual([]);
}
test('theme, narrow reflow, form messages and button variants', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('./');
    const theme = page.getByLabel('Color theme');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(19, 17, 29)');
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320);
    await expect(page.getByRole('button', { name: 'Saving' })).toHaveAttribute('aria-busy', 'true');
    await audit(page, 'dark');
    await theme.selectOption('light');
    await page.reload();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    const email = page.getByRole('textbox', { name: 'Email' });
    await email.fill('invalid');
    await page.getByRole('button', { name: 'Check email' }).click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(/Enter a valid email address/);
    await audit(page, 'form-error');
    await email.fill('user@example.org');
    await email.press('Enter');
    await expect(page.getByText('Valid email.')).toBeVisible();
    await expect(page.getByText('Enter a valid email address.')).toBeHidden();
});
test('skip link, stable disabled focus, modal containment and return', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('main').waitFor();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await skip.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    const minus = page.getByLabel('Decrease');
    await page.getByLabel('Increase').press('Space');
    await minus.press('Enter');
    await expect(minus).toBeFocused();
    await expect(minus).toBeDisabled();
    await minus.press('Space');
    await expect(page.getByLabel('Count', { exact: true })).toHaveText('0');
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    await trigger.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Example dialog' });
    await expect(dialog).toHaveAccessibleDescription(/Press Escape/);
    const close = dialog.getByRole('button', { name: 'Close' });
    await expect(close).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    await audit(page, 'dialog');
    await close.press('Enter');
    await expect(trigger).toBeFocused();
});
async function checkIllustrationMotion(page: Page) {
    const art = page.locator('main svg[viewBox="0 0 320 212"]');
    const dot = art.locator('circle').first();
    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(dot).toHaveCSS('transform', 'none');
    await art.hover();
    await expect(dot).not.toHaveCSS('transform', 'none');
    await page.mouse.move(0, 0);
    await expect(dot).toHaveCSS('transform', 'none');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await art.hover();
    await expect(dot).toHaveCSS('transform', 'none');
    await page.mouse.move(0, 0);
}

test('unknown page has a way back', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('./missing');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page).toHaveTitle(/^Page not found/);
    await checkIllustrationMotion(page);
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320);
    await audit(page, 'missing');
    await page.emulateMedia({ colorScheme: 'dark' });
    await audit(page, 'missing-dark');
    await page.getByRole('link', { name: 'Go home' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Project');
    await expect(page.locator('div[role=status].sr-only')).toHaveText('Project workspace.');
});
test('route error offers a keyboard retry without revealing internal details', async ({ page }) => {
    // Simulate a failed page render in the lazy route without a production test URL.
    await page.route('**/index.lazy-*.js', (route) =>
        route.fulfill({
            contentType: 'application/javascript',
            body: `export const Route = { options: { component() {
            if (!sessionStorage.getItem('retry')) throw new Error('Internal failure details');
            return 'Page recovered';
        } } };`,
        })
    );
    await page.goto('./');
    const retry = page.getByRole('button', { name: 'Try again' });
    await expect(page.getByRole('alert')).toContainText('Something went wrong');
    await checkIllustrationMotion(page);
    await expect(page.getByText('Internal failure details')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', new URL(page.url()).pathname);
    await audit(page, 'route-error');
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320);
    await audit(page, 'route-error-dark');
    await page.evaluate(() => sessionStorage.setItem('retry', 'yes'));
    await retry.press('Enter');
    await expect(page.getByText('Page recovered')).toBeVisible();
});
test('keyboard focus in forced colors', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Forced colors emulation in Chromium');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('./');
    const button = page.getByLabel('Increase');
    await button.focus();
    await expect(button).toHaveCSS('outline-style', 'solid');
    await expect(button).not.toHaveCSS('outline-color', 'transparent');
});
