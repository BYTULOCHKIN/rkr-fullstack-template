import { renderWithProviders } from '@/test/render';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import Home from './index';

it('increments and validates email locally', async () => {
    const view = renderWithProviders(<Home />);
    const user = userEvent.setup();
    await user.click(view.getByLabelText('Increase'));
    expect(view.getByLabelText('Count').textContent).toBe('1');
    const email = view.getByRole('textbox', { name: 'Email' }) as HTMLInputElement;
    expect(email.checkValidity()).toBe(false);
    await user.type(email, 'dev@example.org');
    expect(email.checkValidity()).toBe(true);
});
