import type { ActiveSpace } from '@/services/spaces';
import { createdSpace, invitation, inviteInput } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { scoped } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/Field/TextField';
import s from './team.module.css';

export function Invitations({ space }: { space: ActiveSpace }) {
    const cache = useQueryClient();
    const path = 'v1/invitations';
    const key = ['invitations', space, path];
    const list = useQuery({
        queryKey: key,
        staleTime: 0,
        queryFn: ({ signal }) => scoped(space, path, invitation.array(), { signal }),
        throwOnError: false,
    });
    const change = useMutation({
        mutationFn: (args: { email: string; role: string } | { revoke: string }) =>
            'revoke' in args
                ? scoped(space, path + '/' + args.revoke, createdSpace, { method: 'delete' })
                : scoped(space, path, createdSpace, { method: 'post', json: inviteInput.parse(args) }),
        onSuccess: () => cache.invalidateQueries({ queryKey: key }),
    });
    return (
        <>
            <form
                className={s.stack}
                onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    change.mutate({ email: String(data.get('email')), role: String(data.get('role')) });
                }}
            >
                <h2>Invite a teammate</h2>
                <p>Links expire after 7 days. Sending a new link invalidates the previous one.</p>
                <TextField name="email" label="Invitation email" type="email" required maxLength={254} />
                <label>
                    Role
                    <select name="role">
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                    </select>
                </label>
                <Button type="submit" loading={change.isPending}>
                    Send invitation
                </Button>
            </form>
            {change.isSuccess && (
                <p role="status">{'revoke' in change.variables ? 'Invitation revoked.' : 'Invitation sent.'}</p>
            )}
            {change.isError && (
                <p role="alert">Unable to update invitations. Check the address and existing members.</p>
            )}
            {list.isError ? (
                <p role="alert">
                    Could not load invitations. <Button onClick={() => void list.refetch()}>Retry</Button>
                </p>
            ) : !list.data ? (
                <p role="status">Loading invitations…</p>
            ) : list.data.length === 0 ? (
                <p>No invitations yet.</p>
            ) : (
                list.data.map((row) => (
                    <article key={row.id}>
                        <div className={s.row}>
                            <strong>{row.email}</strong>
                            <span className={s.badge}>{row.state}</span>
                        </div>
                        <p>
                            {row.role}
                            {row.state === 'pending'
                                ? ' · Expires ' + new Date(row.expiresAt).toLocaleDateString()
                                : ''}
                        </p>
                        <div className={s.actions}>
                            {row.state !== 'accepted' && (
                                <Button
                                    size="small"
                                    disabled={change.isPending}
                                    onClick={() => change.mutate({ email: row.email, role: row.role })}
                                >
                                    Resend<span className="sr-only"> to {row.email}</span>
                                </Button>
                            )}
                            {row.state === 'pending' && (
                                <Button
                                    size="small"
                                    variant="secondary"
                                    disabled={change.isPending}
                                    onClick={() => change.mutate({ revoke: row.id })}
                                >
                                    Revoke<span className="sr-only"> for {row.email}</span>
                                </Button>
                            )}
                        </div>
                    </article>
                ))
            )}
        </>
    );
}
