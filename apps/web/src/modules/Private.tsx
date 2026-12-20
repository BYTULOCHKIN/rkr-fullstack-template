import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { auth, useProviders } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import { check } from './AccountForm';
import { Shell } from './Shell';
import { Organization } from './Workspace/Organization';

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
        <Organization bypass={required && !data.user.twoFactorEnabled} userId={data.user.id}>
            <Shell
                title={title}
                account={{
                    name: data.user.name,
                    email: data.user.email,
                    admin,
                    signOut: async () => {
                        try {
                            check(await auth.signOut());
                            client.clear();
                            location.replace('/sign-in');
                        } catch {
                            toast.error('Could not sign out. Try again.');
                        }
                    },
                }}
            >
                {children(data, required)}
            </Shell>
        </Organization>
    );
}
