import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboardKey } from '@/services/dashboard';
import { auth } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import { check } from './AccountForm';
import { Private } from './Private';

function Sessions({ current, userId }: { current: string; userId: string }) {
    const cache = useQueryClient();
    const list = useQuery({
        queryKey: ['sessions', current],
        queryFn: async () => {
            const result = await auth.listSessions();
            check(result);
            return result.data || [];
        },
        gcTime: 0,
    });
    const revoke = useMutation({
        mutationFn: async (token: string | null) => {
            check(token ? await auth.revokeSession({ token }) : await auth.revokeOtherSessions());
        },
        onSuccess: () => {
            void cache.invalidateQueries({ queryKey: dashboardKey(userId) });
            return list.refetch();
        },
    });
    return (
        <>
            {list.isPending && <p role="status">Loading sessions…</p>}
            {list.data?.map((s) => (
                <article key={s.id}>
                    <strong>{s.id === current ? 'This device' : 'Other session'}</strong>
                    <p>{s.userAgent || 'Unknown browser'}</p>
                    <time>{new Date(s.createdAt).toLocaleString()}</time>
                    {s.id !== current && (
                        <Button disabled={revoke.isPending} onClick={() => revoke.mutate(s.token)}>
                            Revoke
                        </Button>
                    )}
                </article>
            ))}
            {revoke.isError && <p role="alert">Could not update sessions.</p>}
            <Button loading={revoke.isPending} onClick={() => revoke.mutate(null)}>
                Sign out other devices
            </Button>
        </>
    );
}
export function Devices() {
    return (
        <Private title="Sessions">{({ session, user }) => <Sessions current={session.id} userId={user.id} />}</Private>
    );
}
