import { renderWithProviders } from '@/test/render';
import { InSpace } from '@/test/workspace';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { Overview } from './Overview';

const api = setupServer();
beforeAll(() => api.listen());
afterEach(() => api.resetHandlers());
afterAll(() => api.close());
const path = '*/v1/dashboard';
const metrics = (days = 30) => ({
    total: 48,
    created: days,
    edited: 4,
    sessions: 2,
    activity: { week: 10, month: 24, older: 14 },
    daily: Array.from({ length: days }, (_, i) => ({
        date: '2026-06-' + String(31 - days + i).padStart(2, '0'),
        count: 1,
    })),
});

it('loads the selected period and recovers from an unavailable dashboard', async () => {
    const user = userEvent.setup();
    api.use(http.get(path, () => HttpResponse.json({}, { status: 503 })));
    const view = renderWithProviders(
        <InSpace user="1">
            <Overview userId="1" name="Member" />
        </InSpace>
    );
    expect(view.getByRole('status').textContent).toContain('Loading');
    await view.findByRole('alert');
    api.use(
        http.get(path, ({ request }) =>
            HttpResponse.json(metrics(Number(new URL(request.url).searchParams.get('days'))))
        )
    );
    await user.click(view.getByRole('button', { name: 'Retry' }));
    await view.findByRole('img', { name: /30 projects/ });
    expect(view.queryByRole('button', { name: 'View example' })).toBeNull();
    expect(view.getByText('7–29 days ago')).toBeTruthy();
    expect(view.getByText('30')).toBeTruthy();
    await user.click(view.getByRole('button', { name: '7 days' }));
    await view.findByRole('img', { name: /7 projects/ });
    await user.click(view.getByRole('button', { name: 'Show daily values' }));
    expect(view.getAllByRole('row')).toHaveLength(8);
    expect(view.getByRole('rowheader', { name: '2026-06-24' })).toBeTruthy();
    await user.click(view.getByRole('button', { name: 'Show chart' }));
    expect(view.getByRole('button', { name: '7 days' }).getAttribute('aria-pressed')).toBe('true');
});

it('shows an example only by request and restores personal values without another request', async () => {
    const user = userEvent.setup();
    const methods: string[] = [];
    api.use(
        http.all(path, ({ request }) => {
            methods.push(request.method);
            return HttpResponse.json({
                total: 0,
                created: 0,
                edited: 0,
                sessions: 1,
                activity: { week: 0, month: 0, older: 0 },
                daily: metrics().daily.map(({ date }) => ({ date, count: 0 })),
            });
        })
    );
    const view = renderWithProviders(
        <InSpace user="2">
            <Overview userId="2" name="New member" />
        </InSpace>
    );
    await view.findByRole('img', { name: /^0 projects/ });
    expect(view.getByRole('link', { name: 'New project' }).getAttribute('href')).toBe('/projects#new-project');
    await user.click(view.getByRole('button', { name: 'View example' }));
    expect(view.getByText('Example data')).toBeTruthy();
    expect(view.getByRole('img', { name: /^[1-9]/ })).toBeTruthy();
    await user.click(view.getByRole('button', { name: 'Show my data' }));
    expect(view.getByRole('img', { name: /^0 projects/ })).toBeTruthy();
    expect(methods).toEqual(['GET']);
});
