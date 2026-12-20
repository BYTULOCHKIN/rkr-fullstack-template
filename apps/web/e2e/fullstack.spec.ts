import type { Page } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { base32 } from '@better-auth/utils/base32';
import { createOTP } from '@better-auth/utils/otp';
import { expect, test } from '@playwright/test';

async function verifiedMember(page: Page) {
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
            result.incomplete.map((c) => [c.id, c.nodes.map((n) => n.target.join(' ')).join(', ')])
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
    return { email, password, link, click, fill, audit };
}

test('verified member manages the workspace and account security', async ({ page }) => {
    test.setTimeout(60000);
    const { email, password, link, click, fill, audit } = await test.step('Verify a new member', () =>
        verifiedMember(page));
    await test.step('Explore the dashboard and manage a private project', async () => {
        await expect(
            page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Users' })
        ).toHaveCount(0);
        const modifier = (await page.locator('kbd').textContent())?.includes('Ctrl') ? 'Control' : 'Meta';
        await page.keyboard.press(modifier + '+b');
        await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
        await page.reload();
        await click('Expand sidebar');
        await page.setViewportSize({ width: 320, height: 720 });
        await expect(page.getByRole('img', { name: /^0 projects created/ })).toBeVisible();
        await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
        await click('View example');
        await expect(page.getByText('Example data')).toBeVisible();
        await click('7 days');
        await expect(page.getByRole('img', { name: /^[1-9].*last 7 days/ })).toBeVisible();
        await expect(page.getByRole('region', { name: 'Last activity' })).toBeVisible();
        expect(await page.evaluate<number>('document.documentElement.scrollWidth')).toBeLessThanOrEqual(320);
        await audit();
        await click('Show daily values');
        await expect(page.getByRole('rowheader')).toHaveCount(7);
        await click('Show chart');
        await click('Show my data');
        await click('Toggle theme');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await expect(page.getByRole('img', { name: /^0 projects created/ })).toBeVisible();
        await click('Open navigation');
        const drawer = page.getByRole('dialog', { name: 'Navigation' });
        const account = drawer.getByRole('button', { name: /Account menu/ });
        await account.click();
        await expect(
            page.getByRole('dialog', { name: 'Account' }).getByRole('link', { name: 'Profile' })
        ).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(account).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(drawer.getByRole('button', { name: /^Switch organization/ })).toBeFocused();
        await page.keyboard.press('Shift+Tab');
        await expect(account).toBeFocused();
        await expect(drawer.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
        await audit();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused();
        await page.setViewportSize({ width: 1280, height: 840 });
        await page.getByRole('link', { name: 'Projects' }).waitFor();
        await page.keyboard.press(modifier + '+k');
        const search = page.getByRole('combobox', { name: 'Search pages' });
        await expect(search).toBeFocused();
        await search.fill('Projects');
        await page.keyboard.press('Enter');
        await expect(page.getByText('No projects yet.')).toBeVisible();
        await fill('Project name', 'Website');
        await click('Create project');
        await expect(page.getByRole('link', { name: 'Website' })).toBeVisible();
        await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Dashboard' }).click();
        await expect(page.getByRole('img', { name: /^1 project created/ })).toBeVisible();
        await expect(page.getByRole('button', { name: 'View example' })).toHaveCount(0);
        await audit();
        await page.getByRole('link', { name: 'New project' }).click();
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
    });
    await test.step('Manage clients and verify the empty address book', async () => {
        await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Clients' }).click();
        const empty = page.getByRole('heading', { name: 'No clients yet' });
        await expect(empty).toBeVisible();
        const art = page.locator('svg:has([data-part="card"])');
        const card = art.locator('[data-part="card"]');
        const root = await art.boundingBox();
        const y = async () => (await card.boundingBox())!.y;
        const initial = await y();
        await art.hover();
        await expect(card).toHaveCSS('transform', 'none');
        await audit();
        if (await page.evaluate<boolean>("matchMedia('(hover: hover) and (pointer: fine)').matches")) {
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await expect.poll(y).toBeLessThan(initial - 5);
            expect(await art.boundingBox()).toEqual(root);
            await page.mouse.move(0, 0);
            await art.hover();
            await expect.poll(y).toBeLessThan(initial - 5);
            await page.mouse.move(0, 0);
            await expect.poll(y).toBeCloseTo(initial, 1);
            expect(await art.boundingBox()).toEqual(root);
            await page.emulateMedia({ reducedMotion: 'reduce' });
        }
        await click('Add client');
        await click('Save client');
        await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
        await expect(page.getByText('Enter a name.')).toBeVisible();
        await fill('Name', 'Alex Cole');
        await fill('Company', 'Field Studio');
        await fill('Email', 'alex@example.test');
        await fill('Phone', '+380 50 123 4567');
        await click('Save client');
        const table = page.getByRole('table', { name: 'Clients' });
        await expect(table).toContainText('Field Studio');
        await expect(empty).toHaveCount(0);
        await page.reload();
        await expect(table).toContainText('Alex Cole');
        await page.setViewportSize({ width: 320, height: 700 });
        await click('Toggle theme');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        expect(await page.evaluate<number>('document.documentElement.scrollWidth')).toBeLessThanOrEqual(320);
        await audit();
        await click('Edit Alex Cole');
        await fill('Name', 'Alex Gray');
        await click('Save changes');
        await expect(table).toContainText('Alex Gray');
        await fill('Search clients', 'unmatched');
        await click('Search');
        await expect(page.getByText('No matching clients.')).toBeVisible();
        await expect(empty).toHaveCount(0);
        await click('Clear search');
        await click('Delete Alex Gray');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Delete Alex Gray' })).toBeFocused();
        await click('Delete Alex Gray');
        await click('Delete client');
        await expect(empty).toBeVisible();
        await audit();
        await click('Toggle theme');
        await page.setViewportSize({ width: 1280, height: 840 });
    });
    await test.step('Choose a palette independently of light or dark mode', async () => {
        await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Appearance' }).click();
        const radio = (name: RegExp) => page.getByRole('radio', { name });
        const html = page.locator('html');
        await expect(radio(/^mono$/i)).toBeChecked();
        await radio(/^mono$/i).press('ArrowRight');
        await expect(radio(/^orange$/i)).toBeChecked();
        await expect(html).toHaveCSS('--accent', '#ff660a');
        await expect(html).toHaveCSS('color-scheme', 'light');
        await audit();
        await click('Toggle theme');
        await expect(radio(/^dark$/i)).toBeChecked();
        await page.reload();
        await expect(radio(/^orange$/i)).toBeChecked();
        await expect(radio(/^dark$/i)).toBeChecked();
        await page.setViewportSize({ width: 320, height: 700 });
        await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 320);
        await audit();
        await page.goto('/clients');
        await expect(page.getByRole('button', { name: 'Add client' })).toHaveCSS(
            'background-color',
            'rgb(255, 102, 10)'
        );
        const art = page.locator('svg:has([data-part="card"])');
        await expect(art.locator('[data-part="west"]')).toHaveCSS('stroke', 'rgb(255, 102, 10)');
        await expect(art.locator('[data-part="add"] circle').last()).toHaveCSS('fill', 'rgb(255, 102, 10)');
        await expect(art.locator('[data-part="add"] path')).toHaveCSS('stroke', 'rgb(25, 16, 8)');
        await page.goto('/settings/appearance');
        await click('Reset to defaults');
        await expect(radio(/^mono$/i)).toBeChecked();
        await expect(radio(/^system$/i)).toBeChecked();
        await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
        await expect(html).toHaveCSS('color-scheme', 'light');
        await page.setViewportSize({ width: 1280, height: 840 });
    });
    await test.step('Set up two-factor authentication and recover access', async () => {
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
        await page.getByRole('button', { name: /Account menu/ }).click();
        await page.getByRole('button', { name: 'Sign out' }).click();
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
        await page.getByRole('button', { name: /Account menu/ }).click();
        await page.getByRole('button', { name: 'Sign out' }).click();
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
});

test('organization administrators invite members and control record visibility', async ({ page, browser }) => {
    test.setTimeout(90000);
    const { click, fill, audit } = await verifiedMember(page);
    await page.setViewportSize({ width: 320, height: 720 });
    await click('Open navigation');
    const switcher = page.getByRole('button', { name: /^Switch organization,/ });
    const picker = page.getByRole('dialog', { name: 'Organizations', exact: true });
    await switcher.click();
    await expect(picker).toBeVisible();
    await expect(picker).toHaveCSS('opacity', '1');
    await expect(picker.getByRole('button', { name: 'Test Owner workspace' })).toHaveAttribute('aria-current', 'true');
    await expect
        .poll(async () => (await picker.boundingBox())!.y - (await switcher.boundingBox())!.y)
        .toBeGreaterThan(40);
    await audit();
    await click('Add organization');
    await click('Cancel');
    await expect(switcher).toBeFocused();
    await switcher.click();
    await click('Add organization');
    await fill('Organization name', 'North studio');
    await Promise.all([
        page.waitForEvent('framenavigated', (frame) => frame === page.mainFrame()),
        click('Create organization'),
    ]);
    await expect(page.getByText('Welcome, Test Owner.')).toBeVisible();
    await page.reload();
    await page.setViewportSize({ width: 1280, height: 840 });
    await expect(switcher).toContainText('North studio');
    await switcher.press('Enter');
    await expect(picker.getByRole('button', { name: 'North studio' })).toHaveAttribute('aria-current', 'true');
    await expect
        .poll(async () => (await picker.boundingBox())!.x - (await switcher.boundingBox())!.x)
        .toBeGreaterThan(200);
    await page.keyboard.press('ArrowDown');
    await expect(picker.getByRole('button', { name: 'North studio' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(switcher).toBeFocused();
    await expect(picker).toBeHidden();
    await click('Collapse sidebar');
    await switcher.click();
    await expect(picker.getByRole('button', { name: 'Test Owner workspace' })).toBeFocused();
    await page.keyboard.press('1');
    await expect(switcher).toContainText('Test Owner workspace');
    await switcher.click();
    await picker.getByRole('button', { name: 'North studio' }).click();
    await expect(switcher).toContainText('North studio');
    await click('Expand sidebar');
    await page.setViewportSize({ width: 320, height: 720 });
    await click('Open navigation');
    await expect(switcher).toContainText('North studio');
    await page.getByRole('link', { name: 'Team', exact: true }).click();
    await click('Metadata Test Owner');
    await click('Add field');
    await fill('Key', 'Position');
    await fill('Value', 'Manager');
    await audit();
    await click('Save metadata');
    await expect(page.getByRole('button', { name: 'Metadata Test Owner' })).toBeFocused();
    await click('Metadata Test Owner');
    await expect(page.getByLabel('Value', { exact: true })).toHaveValue('Manager');
    await page.keyboard.press('Escape');
    await click('Permissions');
    const clients = page.getByRole('group', { name: 'Clients', exact: true });
    await clients.getByRole('checkbox', { name: 'View' }).uncheck();
    await audit();
    expect(await page.evaluate<number>('document.documentElement.scrollWidth')).toBeLessThanOrEqual(320);
    await click('Save permissions');
    await expect(page.getByText('Permissions saved.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Permissions', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true'
    );
    await expect(clients.getByRole('checkbox', { name: 'View' })).not.toBeChecked();
    await click('Invitations');
    const email = randomUUID() + '@example.test',
        password = randomUUID();
    const link = join(process.env.TEST_MAILBOX!, createHash('sha256').update(email).digest('hex'));
    await fill('Invitation email', email);
    await click('Send invitation');
    await expect(page.getByText('Invitation sent.')).toBeVisible();
    await page.emulateMedia({ colorScheme: 'dark' });
    await audit();
    const context = await browser.newContext({ baseURL: new URL(page.url()).origin });
    const guest = await context.newPage();
    try {
        await guest.goto(await readFile(link, 'utf8'));
        await guest.getByRole('link', { name: 'Create account' }).click();
        await guest.getByLabel('Full name', { exact: true }).fill('New teammate');
        await guest.getByLabel('Email', { exact: true }).fill(email);
        await guest.getByLabel('New password', { exact: true }).fill(password);
        await guest.getByRole('button', { name: 'Sign up' }).click();
        await expect(guest.getByText('Check your email for a verification link.')).toBeVisible();
        await guest.goto(await readFile(link, 'utf8'));
        await guest.getByLabel('Email', { exact: true }).fill(email);
        await guest.getByLabel('Password', { exact: true }).fill(password);
        await guest.getByRole('button', { name: 'Sign in', exact: true }).click();
        await guest.getByRole('button', { name: 'Join organization' }).click();
        await expect(guest.getByText('Welcome, New teammate.')).toBeVisible();
        await expect(guest.getByRole('link', { name: 'Clients' })).toHaveCount(0);
        await expect(guest.getByRole('link', { name: 'Team' })).toHaveCount(0);
        await guest.goto('/clients');
        await expect(guest.getByText('Access denied')).toBeVisible();
        await page.goto('/projects');
        await fill('Project name', 'Team record');
        await click('Create project');
        await click('Assign Team record');
        await page.getByRole('combobox', { name: 'Assignee', exact: true }).selectOption({ label: 'New teammate' });
        await click('Save assignment');
        await expect(page.getByText('Assigned to New teammate')).toBeVisible();
        await guest.goto('/projects');
        await guest.getByRole('link', { name: 'Team record' }).click();
        await expect(guest.getByRole('heading', { name: 'Team record' })).toBeVisible();
        await expect(guest.getByRole('button', { name: 'Delete project' })).toHaveCount(0);
        await expect(guest.getByRole('button', { name: 'Assign Team record' })).toHaveCount(0);
        const scan = await new AxeBuilder({ page: guest }).analyze();
        console.log(
            'Review member',
            scan.incomplete.map((rule) => rule.id)
        );
        expect(scan.violations.map((rule) => rule.id)).toEqual([]);
        await page.goto('/team');
        await click('History');
        await expect(page.getByText('Invitation accepted')).toBeVisible();
        await expect(page.getByText('Permissions changed')).toBeVisible();
        await audit();
        await click('Open navigation');
        await switcher.click();
        await picker.getByRole('link', { name: 'Organization settings' }).click();
        const members = page.getByRole('list', { name: 'Organization members' });
        await expect(members.getByRole('listitem')).toHaveCount(2);
        await expect(members).toContainText('Test Owner (you)');
        await expect(members).toContainText('New teammate');
        await expect(page.getByRole('button', { name: 'Leave organization' })).toBeDisabled();
        const upload = page.getByLabel('Organization avatar file');
        await upload.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('invalid') });
        await expect(page.getByText(/Could not update avatar/)).toBeVisible();
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await upload.setInputFiles({
            name: 'team.gif',
            mimeType: 'image/gif',
            buffer: Buffer.from(
                '47494638396101000100800000ff660a0000ff21f904000a0000002c000000000100010000020244010021f904000a0000002c00000000010001000002024c01003b',
                'hex'
            ),
        });
        await expect(page.getByText('Avatar updated.')).toBeVisible();
        const photo = page.getByRole('img', { name: 'Organization avatar' }).locator('img');
        await expect(photo).toHaveJSProperty('naturalWidth', 192);
        await expect(photo).toHaveJSProperty('currentSrc', (await photo.getAttribute('src')) + '?still=1');
        await audit();
        expect(await page.evaluate<number>('document.documentElement.scrollWidth')).toBeLessThanOrEqual(320);
        await click('Remove avatar');
        await expect(page.getByText('Avatar removed.')).toBeVisible();

        await guest
            .getByRole('navigation', { name: 'Workspace' })
            .getByRole('link', { name: 'Organization', exact: true })
            .click();
        await expect(guest.getByRole('list', { name: 'Organization members' })).toContainText('New teammate (you)');
        await expect(guest.getByRole('link', { name: 'Manage team' })).toHaveCount(0);
        await expect(guest.getByRole('button', { name: /avatar|Delete organization/i })).toHaveCount(0);
        await guest.getByRole('button', { name: 'Leave organization' }).click();
        await guest.getByRole('button', { name: 'Confirm leaving' }).click();
        await expect(guest.getByRole('button', { name: /^Switch organization,/ })).toContainText(
            'New teammate workspace'
        );

        await click('Delete organization');
        const confirm = page.getByRole('button', { name: 'Delete permanently' });
        await fill('Type the organization name to confirm', 'Other');
        await expect(confirm).toBeDisabled();
        await fill('Type the organization name to confirm', 'North studio');
        await audit();
        await confirm.click();
        await expect(page).toHaveURL(/\/dashboard$/);
        await click('Open navigation');
        await expect(switcher).toContainText('Test Owner workspace');
    } finally {
        await context.close();
    }
});
