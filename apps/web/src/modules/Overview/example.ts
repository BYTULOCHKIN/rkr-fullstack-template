import type { DashboardSummary } from '@rkr/contracts';

const counts = [2, 4, 1, 4, 3, 0, 4, 6, 3, 2, 6, 3, 2, 0, 1, 4, 2, 0, 2, 5, 7, 3, 8, 7, 4, 2, 6, 1, 2, 5];

export function example(dates: DashboardSummary['daily']): DashboardSummary {
    const period = counts.slice(-dates.length);
    return {
        total: 160,
        created: period.reduce((sum, value) => sum + value, 0),
        edited: dates.length === 7 ? 9 : 26,
        sessions: 3,
        daily: dates.map(({ date }, i) => ({ date, count: period[i] })),
        activity: { week: 40, month: 76, older: 44 },
    };
}
