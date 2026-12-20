import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { request } from './http';
import { createQueryClient } from './queryClient';

it('keeps cached results on non-JSON background failures', async () => {
    const server = setupServer(http.get('*/list', () => HttpResponse.text('unavailable', { status: 400 })));
    server.listen();
    const notify = vi.fn();
    const client = createQueryClient(notify);
    const queryKey = ['list'];
    client.setQueryData(queryKey, ['cached']);
    try {
        await expect(
            client.fetchQuery({
                queryKey,
                staleTime: 0,
                queryFn: ({ signal }) => request('list', z.array(z.string()), { signal }),
            })
        ).rejects.toThrow();
        expect(client.getQueryData(queryKey)).toEqual(['cached']);
        expect(notify).toHaveBeenCalledWith('Request failed (400)');
    } finally {
        server.close();
        client.clear();
    }
});
