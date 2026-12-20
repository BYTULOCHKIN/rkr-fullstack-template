import type { Space } from '@rkr/contracts';
import type { Options } from 'ky';
import type { z } from 'zod';
import { createContext, useContext } from 'react';
import { organization } from '@rkr/contracts';
import { queryOptions } from '@tanstack/react-query';
import { HTTPError } from 'ky';
import { request } from '@/lib/http';

export type ActiveSpace = Space & { userId: string; spaces: Space[] };
export const SpaceContext = createContext<ActiveSpace | null>(null);
export function useSpace() {
    return useContext(SpaceContext);
}
export const memberships = (user: string) =>
    queryOptions({
        queryKey: ['organizations', user],
        queryFn: ({ signal }) => request('v1/organizations', organization.array().min(1), { signal }),
        throwOnError: false,
        staleTime: 0,
        refetchInterval: 30000,
    });
export function scoped<T>(space: Space | null, path: string, schema: z.ZodType<T>, options: Options = {}) {
    return request(path, schema, { ...options, headers: space ? { 'X-Organization': space.id } : {} }).catch(
        (error: unknown) => {
            if (error instanceof HTTPError && [403, 404].includes(error.response.status))
                window.dispatchEvent(new CustomEvent('workspace-denied', { detail: options.method }));
            throw error;
        }
    );
}

export function chooseSpace(user: string, id: string) {
    try {
        localStorage.setItem('space:' + user, id);
    } catch {
        return false;
    }
    location.assign('/dashboard');
    return true;
}
