import type { ActiveSpace } from '@/services/spaces';
import { useState } from 'react';
import { historyPage } from '@rkr/contracts';
import { useQuery } from '@tanstack/react-query';
import { scoped } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import s from './team.module.css';

export function History({ space }: { space: ActiveSpace }) {
    const [page, setPage] = useState(1);
    const list = useQuery({
        queryKey: ['events', space, page],
        throwOnError: false,
        staleTime: 0,
        queryFn: ({ signal }) => scoped(space, 'v1/team/events?page=' + page, historyPage, { signal }),
    });
    if (list.isError)
        return (
            <p role="alert">
                History unavailable. <Button onClick={() => void list.refetch()}>Retry</Button>
            </p>
        );
    if (!list.data) return <p role="status">Loading history…</p>;
    return (
        <>
            <h2>Team history</h2>
            {list.data.items.length === 0 && <p>No changes yet.</p>}
            {list.data.items.map((event) => (
                <article key={event.id}>
                    <div className={s.row}>
                        <strong>{event.action}</strong>
                        <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time>
                    </div>
                    <p>
                        By {event.actor} · {event.target}
                    </p>
                    {event.changes && <small>{event.changes}</small>}
                </article>
            ))}
            <nav className={s.actions} aria-label="History pages">
                <Button size="small" variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
                    Previous
                </Button>
                <span role="status">Page {page}</span>
                <Button
                    size="small"
                    variant="secondary"
                    disabled={!list.data.hasMore}
                    onClick={() => setPage(page + 1)}
                >
                    Next
                </Button>
            </nav>
        </>
    );
}
