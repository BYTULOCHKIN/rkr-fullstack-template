import type { DashboardPeriod, DashboardSummary } from '@rkr/contracts';
import { useState } from 'react';
import { can } from '@rkr/contracts';
import { useQuery } from '@tanstack/react-query';
import { dashboardOptions } from '@/services/dashboard';
import { useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Icon } from '../Workspace/Icon';
import { Charts } from './Charts';
import { example } from './example';
import s from './overview.module.css';

function Metrics({ data, days }: { data: DashboardSummary; days: DashboardPeriod }) {
    const range = 'Last ' + days + ' days';
    const cards = [
        ['Total projects', data.total, 'projects', 'All your projects'],
        ['New projects', data.created, 'plusFolder', range],
        ['Edited projects', data.edited, 'edit', range],
        ['Active sessions', data.sessions, 'sessions', 'Including this device'],
    ] as const;
    return (
        <dl className={s.metrics}>
            {cards.map(([label, value, icon, hint]) => (
                <div key={label}>
                    <dt>
                        {label}
                        <Icon name={icon} />
                    </dt>
                    <dd>
                        {value.toLocaleString('en-US')}
                        <span>{hint}</span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export function Overview({ userId, name }: { userId: string; name: string }) {
    const space = useSpace();
    const [days, setDays] = useState<DashboardPeriod>('30');
    const report = useQuery({ ...dashboardOptions(space, userId, days), enabled: can(space, 'projects', 'read') });
    const [preview, setPreview] = useState(false);
    if (!can(space, 'projects', 'read'))
        return <p>Welcome, {name}. Project reports are restricted in this workspace.</p>;
    const empty = report.data?.total === 0;
    const data = report.data && empty && preview ? example(report.data.daily) : report.data;
    return (
        <>
            <div className={s.toolbar}>
                <p>Welcome, {name}.</p>
                <div className={s.actions}>
                    <div className={s.period} role="group" aria-label="Reporting period">
                        {(['7', '30'] as const).map((value) => (
                            <button
                                type="button"
                                key={value}
                                aria-pressed={value === days}
                                onClick={() => setDays(value)}
                            >
                                {value} days
                            </button>
                        ))}
                    </div>
                    {can(space, 'projects', 'create') && (
                        <a href="/projects#new-project">
                            <Icon name="plus" size={16} />
                            New project
                        </a>
                    )}
                </div>
            </div>
            {empty && (
                <div className={s.notice}>
                    <div role="status">
                        {preview ? (
                            <>
                                <strong>Example data</strong>
                                <p>These numbers are illustrative. Your workspace is unchanged.</p>
                            </>
                        ) : (
                            <>
                                <strong>No projects yet</strong>
                                <p>Explore a sample dashboard.</p>
                            </>
                        )}
                    </div>
                    <Button variant="secondary" size="small" onClick={() => setPreview(!preview)}>
                        {preview ? 'Show my data' : 'View example'}
                    </Button>
                </div>
            )}
            {report.isError && (
                <div className={s.notice} role="alert">
                    Could not load your dashboard.
                    <Button size="small" variant="secondary" onClick={() => void report.refetch()}>
                        Retry
                    </Button>
                </div>
            )}
            {report.isPending && <p role="status">Loading dashboard…</p>}
            {data && (
                <>
                    <Metrics data={data} days={days} />
                    <Charts data={data} />
                </>
            )}
        </>
    );
}
