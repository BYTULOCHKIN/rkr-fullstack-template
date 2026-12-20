import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { auth } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import { check } from './AccountForm';
import { Shell } from './Shell';

type Member = typeof auth.$Infer.Session;
export function Private({ title, children }: { title: string; children: (session: Member) => ReactNode }) {
    const { data, isPending, error, refetch } = auth.useSession();
    const client = useQueryClient();
    useEffect(() => {
        if (!isPending && !error && !data) {
            client.clear();
            location.replace('/sign-in?next=' + encodeURIComponent(location.pathname + location.search));
        }
    }, [data, error, isPending, client]);
    if (!data)
        return (
            <Shell title={title}>
                {error ? (
                    <Button onClick={() => void refetch()}>Retry session</Button>
                ) : (
                    <p role="status">Checking session…</p>
                )}
            </Shell>
        );
    return (
        <Shell
            title={title}
            nav={
                <>
                    <a href="/dashboard">Dashboard</a>
                    <a href="/projects">Projects</a>
                    {'role' in data.user && data.user.role === 'admin' && <a href="/admin/users">Users</a>}
                    <a href="/settings/sessions">Sessions</a>
                    <a href="/settings/profile">Profile</a>
                    <a href="/settings/security">Security</a>
                    <Button
                        onClick={async () => {
                            try {
                                check(await auth.signOut());
                                client.clear();
                                location.replace('/sign-in');
                            } catch {
                                toast.error('Could not sign out. Try again.');
                            }
                        }}
                    >
                        Sign out
                    </Button>
                </>
            }
        >
            {children(data)}
        </Shell>
    );
}
