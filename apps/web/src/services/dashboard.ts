import type { DashboardPeriod, Space } from '@rkr/contracts';
import { dashboard } from '@rkr/contracts';
import { queryOptions } from '@tanstack/react-query';
import { scoped } from './spaces';

export const dashboardKey = (userId: string) => ['dashboard', userId] as const;
export const dashboardOptions = (space: Space | null, userId: string, days: DashboardPeriod) =>
    queryOptions({
        queryKey: [...dashboardKey(userId), space, days],
        queryFn: ({ signal }) => scoped(space, 'v1/dashboard?days=' + days, dashboard, { signal }),
        throwOnError: false,
        staleTime: 0,
    });
