import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Button, IconButton } from './Button';

it('blocks disabled and busy actions for pointer and keyboard users', async () => {
    const click = vi.fn();
    const user = userEvent.setup();
    const view = render(
        <>
            <Button aria-disabled="true" onClick={click}>
                Unavailable
            </Button>
            <Button loading onClick={click}>
                Saving
            </Button>
        </>
    );
    for (const button of view.getAllByRole('button')) {
        button.focus();
        await user.keyboard('{Enter} ');
        await user.click(button);
    }
    expect(click).not.toHaveBeenCalled();
});
it('preserves keyboard semantics for a custom tag', async () => {
    const click = vi.fn();
    const user = userEvent.setup();
    const view = render(
        <IconButton render={<div />} aria-label="Add" onClick={click}>
            +
        </IconButton>
    );
    await user.tab();
    expect(document.activeElement).toBe(view.getByRole('button', { name: 'Add' }));
    await user.keyboard('{Enter} ');
    expect(click).toHaveBeenCalledTimes(2);
});
