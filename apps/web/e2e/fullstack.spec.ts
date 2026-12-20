import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { base32 } from '@better-auth/utils/base32';
import { createOTP } from '@better-auth/utils/otp';
import { expect, test } from '@playwright/test';

test('verified member manages a private project', async ({ page }) => {
    test.setTimeout(60000);
    const email = randomUUID() + '@example.test',
        password = randomUUID();
    const link = join(process.env.TEST_MAILBOX!, createHash('sha256').update(email).digest('hex'));
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    const fill = (name: string, value: string) => page.getByLabel(name, { exact: true }).fill(value);
    const audit = async () => {
        const result = await new AxeBuilder({ page }).analyze();
        console.log(
            'Review',
            new URL(page.url()).pathname,
            result.incomplete.map((c) => c.id)
        );
        expect(result.violations.flatMap((v) => v.nodes.map((n) => [v.id, n.target, n.failureSummary]))).toEqual([]);
    };
    await page.goto('/sign-up');
    await fill('Full name', 'Test Owner');
    await fill('Email', email);
    await fill('New password', password);
    await audit();
    await click('Sign up');
    await expect(page.getByText('Check your email for a verification link.')).toBeVisible();
    await page.goto(await readFile(link, 'utf8'));
    await fill('Email', email);
    await fill('Password', password);
    await click('Sign in');
    await expect(page.getByText('Welcome, Test Owner.')).toBeVisible();
    await page.reload();
    await page.getByRole('link', { name: 'Projects' }).waitFor();
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox', { name: 'Search pages' }).fill('Projects');
    await page.keyboard.press('Enter');
    await expect(page.getByText('No projects yet.')).toBeVisible();
    await fill('Project name', 'Website');
    await click('Create project');
    await page.getByRole('link', { name: 'Website' }).click();
    await fill('Project name', 'Website update');
    await click('Save changes');
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.route('**/api/v1/projects/*', (route) =>
        route.request().method() === 'PATCH'
            ? route.fulfill({ status: 503, json: { message: 'Unavailable' } })
            : route.continue()
    );
    await fill('Project name', 'Rejected change');
    await click('Save changes');
    await expect(page.getByRole('alert')).toContainText('Save failed');
    await expect(page.getByRole('heading', { name: 'Website update' })).toBeVisible();
    await click('Delete project');
    await click('Cancel');
    await audit();
    await click('Delete project');
    await click('Confirm deletion');
    await expect(page.getByText('No projects yet.')).toBeVisible();
    await page.goto('/admin/users');
    await expect(page.getByText('Access denied')).toBeVisible();
    await page.goto('/settings/sessions');
    await expect(page.getByText('This device')).toBeVisible();
    await page.goto('/settings/security');
    await click('Set up authenticator');
    await fill('Current password', password);
    await click('Continue');
    await expect(page.getByRole('img', { name: 'Authenticator setup QR code' })).toBeVisible();
    await page.getByText('Enter a setup key instead').click();
    const secret = await page.locator('details code').innerText();
    await audit();
    await fill('Authenticator code', await createOTP(base32.decode(secret)).totp());
    await click('Verify and enable');
    const codes = page.locator('li code');
    await expect(codes).toHaveCount(10);
    const backup = await codes.first().innerText();
    await click('I saved my codes');
    await expect(page.getByRole('button', { name: 'Replace backup codes' })).toBeVisible();
    await click('Sign out');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.goto('/projects');
    await fill('Email', email);
    await fill('Password', password);
    await click('Sign in');
    await expect(page.getByLabel('Authenticator code')).toBeVisible();
    await audit();
    await click('Use a backup code');
    await fill('Backup code', backup);
    await click('Verify and sign in');
    await expect(page.getByText('No projects yet.')).toBeVisible();
    await click('Sign out');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.goto('/forgot-password');
    await fill('Email', email);
    await click('Send reset link');
    await expect(page.getByText('If this address is registered, check your inbox.')).toBeVisible();
    await page.goto(await readFile(link, 'utf8'));
    await fill('New password', randomUUID());
    await click('Save password');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});
