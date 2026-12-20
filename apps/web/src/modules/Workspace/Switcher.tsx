import { useState } from 'react';
import { createdSpace } from '@rkr/contracts';
import { useMutation } from '@tanstack/react-query';
import { request } from '@/lib/http';
import { chooseSpace, useSpace } from '@/services/spaces';
import { Button, IconButton } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { TextField } from '@/components/Field/TextField';
import { Icon } from './Icon';
import s from './workspace.module.css';

export function Switcher() {
    const active = useSpace();
    const [failed, setFailed] = useState(false);
    const create = useMutation({
        mutationFn: (name: string) => request('v1/organizations', createdSpace, { method: 'post', json: { name } }),
        onSuccess: (result) => switchTo(result.id),
    });
    if (!active) return null;
    const user = active.userId;
    function switchTo(id: string) {
        if (!chooseSpace(user, id)) setFailed(true);
    }
    return (
        <Dialog.Root
            onOpenChange={() => {
                create.reset();
                setFailed(false);
            }}
        >
            <Dialog.Trigger
                render={
                    <IconButton
                        size="small"
                        aria-label="Switch organization"
                        title="Switch organization"
                        className={s.switcher}
                    />
                }
            >
                <Icon name="expand" />
            </Dialog.Trigger>
            <Dialog.Content>
                <Dialog.Title>Organizations</Dialog.Title>
                <Dialog.Description>Switch workspace or create a new one.</Dialog.Description>
                <div className={s.choices}>
                    {active.spaces.map((space) => (
                        <button
                            type="button"
                            key={space.id}
                            aria-current={space.id === active.id ? 'true' : undefined}
                            onClick={() => switchTo(space.id)}
                        >
                            {space.name}
                            <small>
                                {space.role}
                                {space.id === active.id ? ' · Current' : ''}
                            </small>
                        </button>
                    ))}
                </div>
                <form
                    className={s.newSpace}
                    onSubmit={(e) => {
                        e.preventDefault();
                        create.mutate(String(new FormData(e.currentTarget).get('name')));
                    }}
                >
                    <TextField
                        label="Organization name"
                        name="name"
                        maxLength={80}
                        pattern={String.raw`.*\S.*`}
                        required
                    />
                    {create.isError && <p role="alert">Could not create organization.</p>}
                    {failed && <p role="alert">Enable browser storage to switch organizations.</p>}
                    <div>
                        <Dialog.Close render={<Button size="small" variant="secondary" />}>Close</Dialog.Close>{' '}
                        <Button size="small" type="submit" loading={create.isPending}>
                            Create organization
                        </Button>
                    </div>
                </form>
            </Dialog.Content>
        </Dialog.Root>
    );
}
