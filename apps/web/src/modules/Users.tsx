import { useMutation, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from '@/lib/http';
import { Button } from '@/components/Button/Button';
import { Private } from './Private';

function Directory({ id }: { id: string }) {
    const users = useQuery({
        queryKey: ['users', id],
        queryFn: ({ signal }) =>
            request(
                'v1/admin/users',
                z.array(
                    z.object({ id: z.string(), name: z.string(), email: z.string(), role: z.enum(['member', 'admin']) })
                ),
                { signal }
            ),
    });
    const change = useMutation({
        mutationFn: ({ id, role }: { id: string; role: string }) =>
            request('v1/admin/users/' + encodeURIComponent(id), z.object({ id: z.string() }), {
                method: 'patch',
                json: { role },
            }),
        onSuccess: () => users.refetch(),
    });
    return (
        <>
            {change.isError && <p role="alert">Could not change permissions.</p>}
            {users.isPending && <p role="status">Loading accounts…</p>}
            {users.data?.map((u) => (
                <article key={u.id}>
                    <strong>{u.name}</strong>
                    <p>
                        {u.email} · {u.role}
                    </p>
                    {u.id !== id && (
                        <Button
                            disabled={change.isPending}
                            onClick={() => change.mutate({ id: u.id, role: u.role === 'admin' ? 'member' : 'admin' })}
                        >
                            {u.role === 'admin' ? 'Remove platform admin access' : 'Make platform admin'}
                        </Button>
                    )}
                </article>
            ))}
        </>
    );
}
export function Users() {
    return (
        <Private title="Platform users">
            {({ user }) =>
                'role' in user && user.role === 'admin' ? <Directory id={user.id} /> : <p role="alert">Access denied</p>
            }
        </Private>
    );
}
