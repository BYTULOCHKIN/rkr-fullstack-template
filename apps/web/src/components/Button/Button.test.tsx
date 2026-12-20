import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Button } from './Button';

it('supports keyboard activation without submitting an enclosing form', async () => {
    const submit = vi.fn();
    const click = vi.fn();
    const user = userEvent.setup();
    render(
        <form onSubmit={submit}>
            <Button onClick={click}>Apply</Button>
        </form>
    );
    await user.tab();
    await user.keyboard('{Enter}');
    expect(click).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
});
