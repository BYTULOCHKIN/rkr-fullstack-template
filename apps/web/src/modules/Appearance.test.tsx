import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { AppearanceSettings } from './Appearance';

afterEach(() => {
    vi.restoreAllMocks();
    delete document.documentElement.dataset.palette;
    delete document.documentElement.dataset.theme;
    localStorage.removeItem('rkr-theme');
    localStorage.removeItem('rkr-palette');
});

it('saves each palette independently of the chosen mode and resets both preferences', async () => {
    const user = userEvent.setup();
    const view = render(<AppearanceSettings />);
    const reset = view.getByRole('button', { name: 'Reset to defaults' });
    expect(reset.hasAttribute('disabled') || reset.getAttribute('aria-disabled') === 'true').toBe(true);
    await user.click(view.getByRole('radio', { name: /^dark$/i }));
    for (const palette of ['orange', 'blue', 'emerald', 'violet', 'rose']) {
        await user.click(view.getByRole('radio', { name: new RegExp('^' + palette + '$', 'i') }));
        expect(document.documentElement.dataset.palette).toBe(palette);
        expect(localStorage.getItem('rkr-palette')).toBe(palette);
        expect(localStorage.getItem('rkr-theme')).toBe('dark');
    }
    await user.click(reset);
    expect(localStorage.getItem('rkr-palette')).toBeNull();
    expect(localStorage.getItem('rkr-theme')).toBeNull();
    expect(document.documentElement.dataset.palette).toBeUndefined();
    expect(document.documentElement.dataset.theme).toBeUndefined();
});

it('keeps the current page usable when the browser blocks saving', async () => {
    const user = userEvent.setup();
    const view = render(<AppearanceSettings />);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Unavailable');
    });
    await user.click(view.getByRole('radio', { name: /orange/i }));
    expect(document.documentElement.dataset.palette).toBe('orange');
    expect(view.getByRole('status').textContent).toContain('only to this page');
});
