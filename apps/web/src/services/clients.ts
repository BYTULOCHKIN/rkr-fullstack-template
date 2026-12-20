import type { clientInput, Space } from '@rkr/contracts';
import type { z } from 'zod';
import { client, clientPage } from '@rkr/contracts';
import { queryOptions } from '@tanstack/react-query';
import { scoped } from './spaces';

const path = 'v1/clients';
export const clientsKey = (owner: string) => ['clients', owner] as const;
export function clientsOptions(space: Space | null, owner: string, q: string, page: number) {
    return queryOptions({
        queryKey: [...clientsKey(owner), space, q, page],
        queryFn: ({ signal }) =>
            scoped(space, path + '?' + new URLSearchParams({ q, page: String(page) }), clientPage, { signal }),
        throwOnError: false,
    });
}
export function saveClient(space: Space | null, input: z.output<typeof clientInput>, id?: string) {
    return scoped(space, id ? path + '/' + id : path, client, { method: id ? 'put' : 'post', json: input });
}
export function deleteClient(space: Space | null, id: string) {
    return scoped(space, path + '/' + id, client, { method: 'delete' });
}
