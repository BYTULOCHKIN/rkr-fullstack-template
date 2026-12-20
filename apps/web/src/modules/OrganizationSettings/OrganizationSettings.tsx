import type { ActiveSpace } from '@/services/spaces';
import { useRef, useState } from 'react';
import { avatarLimit, avatarResult, createdSpace, organizationMember } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { scoped, useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { TextField } from '@/components/Field/TextField';
import { Private } from '../Private';
import { OrganizationAvatar } from '../Workspace/OrganizationAvatar';
import s from './settings.module.css';

type Props = { space: ActiveSpace };
const path = (space: ActiveSpace) => 'v1/organizations/' + space.id;

function Identity({ space }: Props) {
    const cache = useQueryClient();
    const input = useRef<HTMLInputElement>(null);

    const change = useMutation({
        mutationFn: async (file: File | null) => {
            const url = path(space) + '/avatar';
            if (!file) return scoped(space, url, avatarResult, { method: 'delete' });
            if (file.size > avatarLimit) throw new RangeError();
            const body = new FormData();
            body.set('avatar', file);
            return scoped(space, url, avatarResult, { method: 'put', body });
        },
        onSuccess: () => cache.invalidateQueries({ queryKey: ['organizations', space.userId] }),
    });
    const admin = space.role === 'admin';
    return (
        <section className={s.card}>
            <div className={s.row}>
                <div
                    className={s.avatar}
                    role="img"
                    aria-label={space.avatar ? 'Organization avatar' : 'Default organization icon'}
                >
                    <OrganizationAvatar space={space} size={32} />
                </div>
                <div className={s.details}>
                    <h2>{space.name}</h2>
                    {admin ? (
                        <p>PNG, JPEG, WebP or animated GIF up to 2 MiB.</p>
                    ) : (
                        <p>Only administrators can change the organization avatar.</p>
                    )}
                </div>
            </div>
            {admin && (
                <>
                    <div className={s.actions}>
                        <input
                            ref={input}
                            type="file"
                            hidden
                            aria-label="Organization avatar file"
                            accept="image/png,image/jpeg,image/gif,image/webp"
                            onChange={(e) => {
                                const file = e.currentTarget.files?.[0];
                                e.currentTarget.value = '';
                                if (file) change.mutate(file);
                            }}
                        />
                        <Button
                            size="medium"
                            loading={change.isPending && !!change.variables}
                            disabled={change.isPending && !change.variables}
                            onClick={() => input.current?.click()}
                        >
                            {space.avatar ? 'Change avatar' : 'Upload avatar'}
                        </Button>
                        {space.avatar && (
                            <Button
                                variant="secondary"
                                size="medium"
                                disabled={change.isPending}
                                onClick={() => change.mutate(null)}
                            >
                                Remove avatar
                            </Button>
                        )}
                    </div>

                    {change.isError && (
                        <p role="alert">
                            {change.error instanceof RangeError
                                ? 'Choose an image up to 2 MiB.'
                                : 'Could not update avatar. Check the file and retry.'}
                        </p>
                    )}
                    {change.isSuccess && (
                        <p role="status">{change.data.avatar ? 'Avatar updated.' : 'Avatar removed.'}</p>
                    )}
                </>
            )}
        </section>
    );
}

function Exit({ space, destroy = false, blocked = false }: Props & { destroy?: boolean; blocked?: boolean }) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const action = destroy ? 'Delete organization' : 'Leave organization';
    const submit = useMutation({
        mutationFn: () =>
            scoped(space, path(space) + (destroy ? '' : '/membership'), createdSpace, {
                method: 'delete',
                json: destroy ? { confirm: name } : undefined,
            }),
        onSuccess: () => location.replace('/dashboard'),
    });
    return (
        <div className={s.row}>
            <div className={s.details}>
                <h3>{destroy ? 'Permanently delete' : 'Leave this workspace'}</h3>
                <p>
                    {destroy
                        ? 'Remove this workspace and its data for everyone.'
                        : blocked
                          ? 'Promote another administrator before you leave.'
                          : 'You will lose access. Team records will stay here.'}
                </p>
            </div>
            <Dialog.Root
                open={open}
                onOpenChange={(v) => {
                    if (!submit.isPending) {
                        setName('');
                        submit.reset();
                        setOpen(v);
                    }
                }}
            >
                <Dialog.Trigger
                    render={<Button size="medium" variant={destroy ? 'danger' : 'secondary'} disabled={blocked} />}
                >
                    {action}
                </Dialog.Trigger>
                <Dialog.Content className={s.confirm}>
                    <Dialog.Title>{action}?</Dialog.Title>
                    <Dialog.Description>
                        {destroy ? (
                            <>
                                This permanently deletes <strong>{space.name}</strong> for all members, including
                                clients, projects, invitations, member metadata and history. Accounts will stay active.
                            </>
                        ) : (
                            <>
                                You will lose access to <strong>{space.name}</strong>. Your assignments and membership
                                details will be removed. You will need an invitation to rejoin.
                            </>
                        )}
                    </Dialog.Description>
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            if (!submit.isPending && (!destroy || name === space.name)) submit.mutate();
                        }}
                    >
                        {destroy && (
                            <TextField
                                label="Type the organization name to confirm"
                                name="confirm"
                                autoComplete="off"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        )}
                        {submit.isError && (
                            <p role="alert">Unable to complete this action. Check your access and try again.</p>
                        )}
                        <div className={s.actions}>
                            <Dialog.Close
                                render={<Button size="small" variant="secondary" disabled={submit.isPending} />}
                            >
                                Cancel
                            </Dialog.Close>
                            <Button
                                size="small"
                                type="submit"
                                variant="danger"
                                disabled={destroy && name !== space.name}
                                loading={submit.isPending}
                            >
                                {destroy ? 'Delete permanently' : 'Confirm leaving'}
                            </Button>
                        </div>
                    </form>
                </Dialog.Content>
            </Dialog.Root>
        </div>
    );
}

function Settings({ space }: Props) {
    const members = useQuery({
        queryKey: ['organization-members', space],
        staleTime: 0,
        throwOnError: false,
        queryFn: ({ signal }) => scoped(space, path(space) + '/members', organizationMember.array(), { signal }),
    });
    const admin = space.role === 'admin';
    return (
        <>
            <Identity space={space} />
            <section className={s.card}>
                <div className={s.row}>
                    <h2>Members {members.data && <span>({members.data.length})</span>}</h2>
                    {admin && <a href="/team">Manage team</a>}
                </div>
                {members.isError ? (
                    <p role="alert">
                        Could not load members.{' '}
                        <Button size="small" onClick={() => void members.refetch()}>
                            Retry
                        </Button>
                    </p>
                ) : !members.data ? (
                    <p role="status">Loading members…</p>
                ) : (
                    <ul aria-label="Organization members">
                        {members.data.map((member) => (
                            <li key={member.id} className={s.row}>
                                <span aria-hidden="true" className={s.initial}>
                                    {Array.from(member.name.trim())[0]?.toUpperCase()}
                                </span>
                                <strong className={s.details}>
                                    {member.name}
                                    {member.id === space.userId ? ' (you)' : ''}
                                </strong>
                                <span className={s.badge}>{member.role}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            <section className={s.card}>
                <h2>Membership and access</h2>
                <Exit
                    space={space}
                    blocked={admin && !members.data?.some((m) => m.role === 'admin' && m.id !== space.userId)}
                />
                {admin && <Exit space={space} destroy />}
            </section>
        </>
    );
}
function Page() {
    const space = useSpace();
    return space ? <Settings space={space} /> : null;
}
export function OrganizationSettings() {
    return <Private title="Organization settings">{() => <Page />}</Private>;
}
