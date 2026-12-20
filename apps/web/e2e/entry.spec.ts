import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('entry, password visibility and persistent theme at narrow widths', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320);
    const password = page.getByLabel('Password', { exact: true });
    await password.fill('sample-password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(password).toHaveAttribute('type', 'password');
    await expect(password).toHaveValue('sample-password');
    for (const mode of ['light', 'dark']) {
        if (mode === 'dark') await page.getByRole('button', { name: 'Toggle theme' }).click();
        await expect(page.locator('html')).toHaveCSS('color-scheme', mode);
        const results = await new AxeBuilder({ page }).analyze();
        console.log(
            mode,
            results.incomplete.map((check) => [check.id, check.nodes.map((n) => n.target)])
        );
        expect(results.violations.flatMap((v) => v.nodes.map((n) => [v.id, n.target, n.failureSummary]))).toEqual([]);
    }
    await page.reload();
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
    await page.getByRole('link', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});
test('art rests until hover and respects reduced motion', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Check fine pointer motion in Chromium');
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    await page.goto('/');
    const cover = page.getByTestId('artwork');
    const art = cover.locator('[aria-hidden=true]').first();
    const resting = 'none';
    await expect(art).toHaveCSS('transform', resting);
    await cover.hover();
    await expect(art).not.toHaveCSS('transform', resting);
    await page.mouse.move(0, 0);
    await expect(art).toHaveCSS('transform', resting);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await cover.hover();
    await expect(art).toHaveCSS('transform', resting);
    await page.keyboard.press('Control+Shift+d');
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

test('an invitation survives a Google sign-in and authenticator challenge', async ({ page }) => {
    const token = 'ab'.repeat(32);
    let signedIn = false;
    const user = { id: 'invited', email: 'invited@example.test', name: 'Invited', emailVerified: true };
    await page.route('**/api/auth/get-session**', (route) =>
        route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify(signedIn ? { user, session: { id: 'session' } } : null),
        })
    );
    await page.route('**/api/v1/providers', (route) =>
        route.fulfill({ json: { google: true, adminRequires2FA: false } })
    );
    await page.route('**/api/auth/sign-in/social', (route) => route.fulfill({ json: { redirect: false } }));
    await page.route('**/api/auth/two-factor/verify-totp', (route) => {
        signedIn = true;
        return route.fulfill({ json: { user, token: 'fixture' } });
    });
    await page.route('**/api/v1/join/preview', (route) =>
        route.fulfill({ json: { id: 'd661313a-12fa-4364-8c15-715da3bc5ae3', role: 'member', name: 'North studio' } })
    );
    await page.goto('/join#' + token);
    await page.getByRole('link', { name: 'Sign in' }).click();
    const social = page.waitForRequest('**/api/auth/sign-in/social');
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    const body = (await social).postDataJSON();
    expect(body).toMatchObject({ provider: 'google', callbackURL: '/join' });
    expect(JSON.stringify(body)).not.toContain(token);
    await page.goto('/sign-in?twoFactor=1');
    await page.getByLabel('Authenticator code').fill('123456');
    const review = page.waitForRequest('**/api/v1/join/preview');
    await page.getByRole('button', { name: 'Verify and sign in' }).click();
    await expect(page.getByRole('button', { name: 'Join organization' })).toBeVisible();
    expect((await review).postDataJSON()).toEqual({ token });
    await expect(page).toHaveURL(/\/join$/);
});
