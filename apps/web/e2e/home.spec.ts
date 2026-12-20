import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('keyboard, motion preferences and accessible startup', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./examples');
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.locator('header img')).toHaveJSProperty('complete', true);
    expect(
        await page.locator('header img').evaluate((img) => (img as { naturalWidth: number }).naturalWidth)
    ).toBeGreaterThan(0);
    await page.getByLabel('Increase').focus();
    const shortcut = (await page.locator('kbd').textContent())?.includes('Ctrl') ? 'Control+k' : 'Meta+k';
    await page.keyboard.press(shortcut);
    const field = page.getByRole('combobox', { name: 'Search examples' });
    await expect(field).toBeFocused();
    await field.fill('not found');
    await expect(page.getByText('No matches')).toBeVisible();
    await field.press('Escape');
    await expect(page.getByLabel('Increase')).toBeFocused();
    await page.keyboard.press(shortcut);
    await field.press('ArrowDown');
    await field.press('ArrowDown');
    await field.press('Enter');
    await expect(page.getByRole('region', { name: 'Form' })).toBeFocused();
    await field.click();
    await page.getByRole('heading', { level: 1 }).click();
    await expect(page.getByRole('listbox')).toBeHidden();
    expect(
        (await new AxeBuilder({ page }).analyze()).violations.flatMap((v) =>
            v.nodes.map((n) => [v.id, n.target, n.failureSummary])
        )
    ).toEqual([]);
    await page.getByText('Open dialog').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
});
test('mobile search filters and selects a result', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('./examples');
    const input = page.getByRole('combobox', { name: 'Search examples' });
    await input.fill('dial');
    await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(1);
    expect(
        (await new AxeBuilder({ page }).analyze()).violations.flatMap((v) =>
            v.nodes.map((n) => [v.id, n.target, n.failureSummary])
        )
    ).toEqual([]);
    await page.getByRole('listbox').getByRole('option').click();
    await expect(page.getByRole('region', { name: 'Dialog' })).toBeFocused();
});
