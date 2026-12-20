import { renderWithProviders } from '@/test/render';
import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { expect, it } from 'vitest';
import { makeRouter } from './router';

it('offers navigation home for unknown paths', async () => {
    const client = new QueryClient();
    const router = makeRouter(client, createMemoryHistory({ initialEntries: ['/missing'] }));
    const view = renderWithProviders(<RouterProvider router={router} />, client);
    expect((await view.findByRole('link', { name: 'Go home' })).getAttribute('href')).toBe('/');
});
