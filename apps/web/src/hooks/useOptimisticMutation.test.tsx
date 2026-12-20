import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useOptimisticMutation } from './useOptimisticMutation';

it.each([undefined, 10])('preserves later edits with initial %s', async (initial) => {
    const client = new QueryClient();
    const queryKey = ['count'];
    if (initial !== undefined) client.setQueryData(queryKey, initial);
    const invalidate = vi.fn(async () => {});
    let fail!: (reason: Error) => void;
    const first = new Promise<void>((_, reject) => {
        fail = reject;
    });
    const { result } = renderHook(
        () =>
            useOptimisticMutation({
                mutationFn: async (n: number) => {
                    if (n === 1) await first;
                },
                queryKey,
                updater: (old: number | undefined, n) => (old ?? 0) + n,
                invalidate,
            }),
        { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> }
    );
    act(() => {
        result.current.mutate(1);
        result.current.mutate(2);
    });
    await waitFor(() => expect(client.getQueryData(queryKey)).toBe((initial ?? 0) + 3));
    fail(new Error('failed'));
    await waitFor(() => expect(client.getQueryData(queryKey)).toBe((initial ?? 0) + 2));
    expect(invalidate).toHaveBeenCalledTimes(1);
});
