import { QueryCache, QueryClient } from '@tanstack/react-query';
import { HTTPError, NetworkError, TimeoutError } from 'ky';
import { toast } from 'sonner';
import { z } from 'zod';

export function errorMessage(error: unknown) {
    if (error instanceof HTTPError)
        return (
            z.object({ message: z.string().min(1) }).safeParse(error.data).data?.message ??
            'Request failed (' + error.response.status + ')'
        );
    if (error instanceof TimeoutError) return 'The request timed out.';
    if (error instanceof NetworkError) return 'Check your connection.';
    if (error instanceof z.ZodError || error instanceof SyntaxError) return 'Unexpected server response.';
    return 'Unable to load data.';
}
export function createQueryClient(notify: (message: string) => void = toast.error) {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30000,
                retry: (count, error) =>
                    count < 1 &&
                    (error instanceof NetworkError || (error instanceof HTTPError && error.response.status >= 500)),
                throwOnError: (_, query) => query.state.data === undefined,
            },
            mutations: { retry: false },
        },
        queryCache: new QueryCache({
            onError(error, query) {
                if (query.state.data !== undefined) notify(errorMessage(error));
            },
        }),
    });
}
