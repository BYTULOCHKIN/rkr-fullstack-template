import type { DashboardSummary } from '@rkr/contracts';
import { useState } from 'react';
import { IconButton } from '@/components/Button/Button';
import { Icon } from '../Workspace/Icon';
import s from './charts.module.css';

const date = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const dayName = (day: string) => date.format(new Date(day + 'T00:00:00Z'));

function Timeline({ daily, created }: DashboardSummary) {
    const [table, setTable] = useState(false);
    const [hover, setHover] = useState<number>();
    const peak = Math.max(...daily.map((p) => p.count), 1);
    const step = Math.max(Math.ceil(peak / 4), 1);
    const levels = Math.min(4, Math.max(2, Math.ceil(peak / step)));
    const top = levels * step;
    const ticks = Array.from({ length: levels + 1 }, (_, i) => i * step);
    const labels = Array.from({ length: 5 }, (_, i) => dayName(daily[Math.round((i * (daily.length - 1)) / 4)].date));
    return (
        <section className={s.panel} aria-labelledby="creation-title">
            <div className={s.heading}>
                <div>
                    <h2 id="creation-title">Project creation</h2>
                    <p>New projects per day · UTC</p>
                </div>
                <IconButton
                    size="small"
                    variant="secondary"
                    aria-label={table ? 'Show chart' : 'Show daily values'}
                    title={table ? 'Show chart' : 'Show daily values'}
                    onClick={() => setTable(!table)}
                >
                    <Icon name={table ? 'chart' : 'table'} />
                </IconButton>
            </div>
            {table ? (
                <div className={s.table}>
                    <table>
                        <caption className="sr-only">New projects per day</caption>
                        <thead>
                            <tr>
                                <th scope="col">Date</th>
                                <th scope="col">Projects</th>
                            </tr>
                        </thead>
                        <tbody>
                            {daily.map((p) => (
                                <tr key={p.date}>
                                    <th scope="row">{p.date}</th>
                                    <td>{p.count}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div
                    className={s.plot}
                    role="img"
                    aria-label={
                        created +
                        (created === 1 ? ' project created in the last ' : ' projects created in the last ') +
                        daily.length +
                        ' days. Select Show daily values for a table.'
                    }
                >
                    <div className={s.scale}>
                        {[...ticks].reverse().map((value) => (
                            <span key={value}>{value.toLocaleString('en-US')}</span>
                        ))}
                    </div>
                    <div className={s.field}>
                        <div className={s.grid}>
                            {ticks.map((t) => (
                                <span key={t} />
                            ))}
                        </div>
                        <div
                            className={s.bars}
                            onPointerLeave={() => setHover(undefined)}
                            onPointerCancel={() => setHover(undefined)}
                        >
                            {daily.map((p, i) => (
                                <div
                                    key={p.date}
                                    className={s.column}
                                    onPointerEnter={() => setHover(i)}
                                    onPointerDown={() => setHover(i)}
                                >
                                    <div className={s.bar} style={{ height: (p.count / top) * 100 + '%' }} />
                                    {hover === i && (
                                        <span
                                            className={s.tooltip}
                                            style={{
                                                left: i < daily.length / 2 ? '0' : undefined,
                                                right: i >= daily.length / 2 ? '0' : undefined,
                                            }}
                                        >
                                            {dayName(p.date)} · {p.count}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                        {!created && <span className={s.blank}>No new projects in this period</span>}
                    </div>
                    <div className={s.axis}>
                        {labels.map((label, i) => (
                            <span key={i}>{label}</span>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}

function Activity({ total, activity }: DashboardSummary) {
    const parts = [
        { label: 'Last 7 days', count: activity.week, start: 0 },
        { label: '7–29 days ago', count: activity.month, start: activity.week },
        { label: '30+ days ago', count: activity.older, start: activity.week + activity.month },
    ];
    const split = parts.filter((p) => p.count > 0).length > 1;
    return (
        <section className={s.panel} aria-labelledby="activity-title">
            <div className={s.heading}>
                <div>
                    <h2 id="activity-title">Last activity</h2>
                    <p>Projects by most recent update</p>
                </div>
            </div>
            <div className={s.donut}>
                <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" strokeWidth="13">
                    {!total && <circle cx="60" cy="60" r="51" stroke="var(--line)" />}
                    {total > 0 &&
                        parts.map(({ label, start, count }) => {
                            const percent = (count / total) * 100;
                            const gap = split ? Math.min(0.75, percent * 0.2) : 0;
                            return (
                                <circle
                                    key={label}
                                    cx="60"
                                    cy="60"
                                    r="51"
                                    pathLength="100"
                                    strokeDasharray={percent - gap + ' 100'}
                                    strokeDashoffset={-((start / total) * 100 + gap / 2)}
                                    transform="rotate(-90 60 60)"
                                />
                            );
                        })}
                </svg>
                <p>
                    <strong>{total.toLocaleString('en-US')}</strong>Projects
                </p>
            </div>
            <dl className={s.legend}>
                {parts.map((p) => (
                    <div key={p.label}>
                        <dt>{p.label}</dt>
                        <dd>{p.count.toLocaleString('en-US')}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
export function Charts({ data }: { data: DashboardSummary }) {
    return (
        <div className={s.charts}>
            <Timeline {...data} />
            <Activity {...data} />
        </div>
    );
}
