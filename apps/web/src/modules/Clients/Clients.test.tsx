import { useState } from 'react';
import { renderWithProviders } from '@/test/render';
import { InSpace } from '@/test/workspace';
import { policySchema } from '@rkr/contracts';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { SpaceContext } from '@/services/spaces';
import { Directory } from './Clients';
import { ContactArt } from './ContactArt';

const api = setupServer();
beforeAll(() => api.listen());
afterEach(() => api.resetHandlers());
afterAll(() => api.close());
const path = '*/v1/clients';
it('reserves the address book illustration for a successful empty response', async () => {
    const user = userEvent.setup();
    api.use(http.get(path, () => HttpResponse.json({}, { status: 503 })));
    const view = renderWithProviders(
        <InSpace user="member">
            <Directory userId="member" />
        </InSpace>
    );
    expect(view.getByRole('status').textContent).toContain('Loading');
    await view.findByRole('alert');
    expect(view.queryByText('No clients yet')).toBeNull();
    api.use(http.get(path, () => HttpResponse.json({ items: [], hasMore: false })));
    await user.click(view.getByRole('button', { name: 'Retry' }));
    await view.findByRole('heading', { name: 'No clients yet' });
    expect(view.queryByRole('table')).toBeNull();
});
it('distinguishes the last page and unmatched search from a new account', async () => {
    const user = userEvent.setup();
    api.use(
        http.get(path, ({ request }) => {
            const query = new URL(request.url).searchParams;
            const second = query.get('page') === '2';
            return HttpResponse.json({
                items: query.get('q')
                    ? []
                    : [
                          {
                              id: 'd661313a-12fa-4364-8c15-715da3bc5ae3',
                              name: second ? 'Last client' : 'First client',
                              email: '',
                              company: '',
                              phone: '',
                          },
                      ],
                hasMore: !second && !query.get('q'),
            });
        })
    );
    const view = renderWithProviders(
        <InSpace user="member">
            <Directory userId="member" />
        </InSpace>
    );
    await view.findByRole('rowheader', { name: /First client/ });
    await user.click(view.getByRole('button', { name: 'Next' }));
    await view.findByRole('rowheader', { name: /Last client/ });
    await user.type(view.getByRole('searchbox', { name: 'Search clients' }), 'Other{Enter}');
    await view.findByText('No matching clients.');
    expect(view.queryByText('No clients yet')).toBeNull();
    await user.click(view.getByRole('button', { name: 'Clear search' }));
    await view.findByRole('rowheader', { name: /First client/ });
});
it('keeps repeated SVG paint references local to each illustration', () => {
    const view = render(
        <>
            <ContactArt />
            <ContactArt />
        </>
    );
    const ids = new Set<string>();
    const illustrations = view.container.querySelectorAll('svg');
    expect(illustrations).toHaveLength(2);
    for (const svg of illustrations) {
        expect(svg.getAttribute('aria-hidden')).toBe('true');
        for (const paint of svg.querySelectorAll('defs [id]')) {
            expect(ids.has(paint.id)).toBe(false);
            ids.add(paint.id);
            expect(svg.querySelector('[fill="url(#' + paint.id + ')"]')).toBeTruthy();
        }
    }
});

it('isolates late responses when a member moves to another workspace', async () => {
    const user = userEvent.setup();
    let release!: () => void;
    const delayed = new Promise<void>((resolve) => {
        release = resolve;
    });
    let started!: () => void;
    const requested = new Promise<void>((resolve) => {
        started = resolve;
    });
    api.use(
        http.get(path, async ({ request }) => {
            const first = request.headers.get('X-Organization') === 'first';
            if (first) {
                started();
                await delayed;
            }
            return HttpResponse.json({
                items: [
                    {
                        id: 'd661313a-12fa-4364-8c15-715da3bc5ae3',
                        name: first ? 'Old client' : 'New client',
                        company: '',
                        phone: '',
                        email: '',
                    },
                ],
                hasMore: false,
            });
        })
    );
    function Host() {
        const [id, select] = useState('first');
        const space = {
            id,
            name: id,
            role: 'member' as const,
            policy: policySchema.parse({}),
            userId: 'member',
            spaces: [],
        };
        return (
            <SpaceContext value={space}>
                <button onClick={() => select('second')}>Switch</button>
                <Directory key={id} userId="member" />
            </SpaceContext>
        );
    }
    const view = renderWithProviders(<Host />);
    await requested;
    await user.click(view.getByRole('button', { name: 'Switch' }));
    await view.findByText('New client');
    release();
    expect(view.queryByText('Old client')).toBeNull();
    expect(view.queryByRole('button', { name: /Delete New client/ })).toBeNull();
    expect(view.queryByRole('button', { name: /Assign New client/ })).toBeNull();
    expect(view.getByRole('button', { name: /Edit New client/ })).toBeTruthy();
});
