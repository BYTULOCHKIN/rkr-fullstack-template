import { useEffect, useState } from 'react';
import { createdSpace, preview } from '@rkr/contracts';
import { useMutation } from '@tanstack/react-query';
import { request } from '@/lib/http';
import { auth } from '@/services/identity';
import { invitationToken, rememberInvite } from '@/services/invite';
import { chooseSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { AccessLayout } from './AccessLayout';

export function Join() {
    const [token] = useState(invitationToken);
    const session = auth.useSession();
    const user = session.data?.user;
    useEffect(() => {
        if (token) rememberInvite(token);
    }, [token]);
    const invite = useMutation({
        mutationFn: () => request('v1/join/preview', preview, { method: 'post', json: { token } }),
    });
    const review = invite.mutate;
    useEffect(() => {
        if (user?.id && token) review();
    }, [review, user?.id, token]);
    const accept = useMutation({
        mutationFn: () => request('v1/join', createdSpace, { method: 'post', json: { token } }),
        onSuccess: ({ id }) => {
            rememberInvite();
            if (user && !chooseSpace(user.id, id)) location.replace('/dashboard');
        },
    });
    return (
        <AccessLayout title="Organization invitation">
            {session.isPending ? (
                <p role="status">Checking session…</p>
            ) : session.error ? (
                <Button onClick={() => void session.refetch()}>Retry session</Button>
            ) : !token ? (
                <p>Open the invitation link in your email to continue.</p>
            ) : !user ? (
                <>
                    <p>Use the email address that received this invitation.</p>
                    <a href="/sign-in?next=/join">Sign in</a>
                    <a href="/sign-up?next=/join">Create account</a>
                </>
            ) : (
                <>
                    <p>Signed in as {user.email}</p>
                    {invite.isError || accept.isError ? (
                        <>
                            <p role="alert">
                                Check the invited address and link. It may have expired or already been used.
                            </p>
                            <Button
                                onClick={() => {
                                    accept.reset();
                                    review();
                                }}
                            >
                                Retry
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={async () => {
                                    await auth.signOut();
                                    location.replace('/sign-in?next=/join');
                                }}
                            >
                                Switch account
                            </Button>
                        </>
                    ) : invite.data ? (
                        <>
                            <p>
                                Join <strong>{invite.data.name}</strong> as {invite.data.role}?
                            </p>
                            <Button loading={accept.isPending} onClick={() => accept.mutate()}>
                                Join organization
                            </Button>
                        </>
                    ) : (
                        <p role="status">Checking invitation…</p>
                    )}
                </>
            )}
            <a href={user ? '/dashboard' : '/sign-in'} onClick={() => rememberInvite()}>
                Cancel
            </a>
        </AccessLayout>
    );
}
