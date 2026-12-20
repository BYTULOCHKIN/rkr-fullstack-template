import { useQuery } from '@tanstack/react-query';
import { twoFactorClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import { z } from 'zod';
import { request } from '@/lib/http';

export const auth = createAuthClient({ baseURL: location.origin, plugins: [twoFactorClient()] });

export function useProviders(enabled = true) {
    return useQuery({
        queryKey: ['providers'],
        queryFn: ({ signal }) =>
            request('v1/providers', z.object({ google: z.boolean(), adminRequires2FA: z.boolean() }), { signal }),
        enabled,
        throwOnError: false,
    });
}
