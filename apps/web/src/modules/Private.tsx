import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { auth, useProviders } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import { check } from './AccountForm';
import { Shell } from './Shell';

type Member = typeof auth.$Infer.Session;
export function Private({
    title,
    children,
}: {
    title: string;
    children: (session: Member, required: boolean) => ReactNode;
}) {
    const { data, isPending, error, refetch } = auth.useSession();
    const client = useQueryClient();
    const admin = !!data && 'role' in data.user && data.user.role === 'admin';
    const policy = useProviders(admin);
    const required = admin && policy.data?.adminRequires2FA === true;
    const enroll = required && !data?.user.twoFactorEnabled && location.pathname !== '/settings/security';
    useEffect(() => {
        if (enroll) location.replace('/settings/security');
    }, [enroll]);
    useEffect(() => {
        if (!isPending && !error && !data) {
            client.clear();
            location.replace('/sign-in?next=' + encodeURIComponent(location.pathname + location.search));
        }
    }, [data, error, isPending, client]);
    if (admin && policy.isError)
        return (
            <Shell title={title}>
                <Button onClick={() => void policy.refetch()}>Retry security check</Button>
            </Shell>
        );
    if (!data || enroll || (admin && policy.isPending))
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
            {children(data, required)}
        </Shell>
    );
}
