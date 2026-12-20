import type { ActiveSpace } from '@/services/spaces';
import { useState } from 'react';
import { teamMember } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { scoped, useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Private } from '../Private';
import { History } from './History';
import { Invitations } from './Invitations';
import { Metadata } from './Metadata';
import { Permissions } from './Permissions';
import s from './team.module.css';

function Members({ space }: { space: ActiveSpace }) {
    const cache = useQueryClient();
    const key = ['team', space];
    const list = useQuery({
        queryKey: key,
        staleTime: 0,
        queryFn: ({ signal }) => scoped(space, 'v1/team', teamMember.array(), { signal }),
        throwOnError: false,
    });
    const change = useMutation({
        mutationFn: ({ id, role }: { id: string; role: string }) =>
            scoped(space, 'v1/team/' + encodeURIComponent(id) + '/role', teamMember.pick({ role: true }), {
                method: 'patch',
                json: { role },
            }),
        onSuccess: async () => {
            await Promise.all([
                cache.invalidateQueries({ queryKey: key }),
                cache.invalidateQueries({ queryKey: ['organizations'] }),
            ]);
        },
    });
    if (list.isError)
        return (
            <p role="alert">
                Unable to load members.{' '}
                <Button size="small" onClick={() => void list.refetch()}>
                    Retry
                </Button>
            </p>
        );
    if (!list.data) return <p role="status">Loading members…</p>;
    return (
        <>
            {change.isError && <p role="alert">Role change failed. Keep at least one administrator.</p>}
            {list.data.map((person) => (
                <article key={person.id}>
                    <div className={s.row}>
                        <strong>
                            {person.name}
                            {space.userId === person.id ? ' (you)' : ''}
                        </strong>
                        <span className={s.badge}>{person.role}</span>
                    </div>
                    <p>{person.email}</p>
                    <div className={s.actions}>
                        <Metadata space={space} person={person} />
                        <Button
                            size="small"
                            variant="secondary"
                            disabled={
                                change.isPending ||
                                (person.role === 'admin' && list.data.filter((u) => u.role === 'admin').length === 1)
                            }
                            onClick={() =>
                                change.mutate({ id: person.id, role: person.role === 'admin' ? 'member' : 'admin' })
                            }
                        >
                            {person.role === 'admin' ? 'Make member' : 'Make admin'}
                            <span className="sr-only"> {person.name}</span>
                        </Button>
                    </div>
                </article>
            ))}
        </>
    );
}
function Panel() {
    const space = useSpace();
    const [tab, setTab] = useState('Members');
    if (space?.role !== 'admin') return <p role="alert">Access denied</p>;
    return (
        <div className={s.panel}>
            <p>{space.name}</p>
            <div className={s.actions} role="group" aria-label="Team sections">
                {['Members', 'Invitations', 'History', 'Permissions'].map((t) => (
                    <Button
                        key={t}
                        size="small"
                        aria-pressed={t === tab}
                        variant={t === tab ? 'primary' : 'secondary'}
                        onClick={() => setTab(t)}
                    >
                        {t}
                    </Button>
                ))}
            </div>
            {tab === 'Invitations' && <Invitations space={space} />}
            {tab === 'History' && <History space={space} />}
            {tab === 'Permissions' && <Permissions space={space} />}
            {tab === 'Members' && <Members space={space} />}
        </div>
    );
}
export function Team() {
    return <Private title="Team">{() => <Panel />}</Private>;
}
