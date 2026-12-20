import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { z } from 'zod';
import { endpoint, request } from './http';

const server = setupServer();
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
const schema = z.object({ id: z.number() });
it('validates API responses', async () => {
    server.use(http.get('*/item', () => HttpResponse.json({ id: 1 })));
    expect(await request('item', schema)).toEqual({ id: 1 });
    await expect(request('item', z.string())).rejects.toThrow();
    expect(() => endpoint('https://invalid.example')).toThrow();
});
it('respects abort and timeout', async () => {
    server.use(
        http.get('*/item', async () => {
            await delay(100);
            return HttpResponse.json({});
        })
    );
    await expect(request('item', schema, { timeout: 10 })).rejects.toMatchObject({ name: 'TimeoutError' });
    await expect(request('item', schema, { signal: AbortSignal.abort() })).rejects.toMatchObject({
        name: 'AbortError',
    });
});
