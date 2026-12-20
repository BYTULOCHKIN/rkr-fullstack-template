import type { Client } from '@rkr/contracts';
import { useState } from 'react';
import { clientInput } from '@rkr/contracts';
import { useMutation } from '@tanstack/react-query';
import { deleteClient, saveClient } from '@/services/clients';
import { useSpace } from '@/services/spaces';
import { Button, IconButton } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { TextField } from '@/components/Field/TextField';
import { Icon } from '../Workspace/Icon';
import s from './clients.module.css';

const fields = [
    { name: 'name', label: 'Name', type: 'text', maxLength: 100 },
    { name: 'company', label: 'Company', type: 'text', maxLength: 120 },
    { name: 'email', label: 'Email', type: 'email', maxLength: 254 },
    { name: 'phone', label: 'Phone', type: 'tel', maxLength: 40 },
] as const;

type Props = { onSaved: (action: 'add' | 'edit' | 'delete') => void } & (
    { action: 'add'; client?: never } | { action: 'edit' | 'delete'; client: Client }
);

export function ClientDialog({ action, client, onSaved }: Props) {
    const space = useSpace();
    const [open, setOpen] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const remove = action === 'delete';
    const title = remove ? 'Delete client' : client ? 'Edit client' : 'Add client';
    const mutation = useMutation({
        mutationFn: async (input: ReturnType<typeof clientInput.parse> | undefined) => {
            if (remove) return deleteClient(space, client.id);
            if (input) return saveClient(space, input, client?.id);
        },
        onSuccess: () => {
            setOpen(false);
            onSaved(action);
        },
    });
    return (
        <Dialog.Root
            open={open}
            onOpenChange={(value) => {
                if (mutation.isPending) return;
                if (value) {
                    setErrors({});
                    mutation.reset();
                }
                setOpen(value);
            }}
        >
            {client ? (
                <Dialog.Trigger
                    render={
                        <IconButton
                            size="small"
                            aria-label={(remove ? 'Delete ' : 'Edit ') + client.name}
                            title={title}
                        />
                    }
                >
                    <Icon name={remove ? 'trash' : 'edit'} size={16} />
                </Dialog.Trigger>
            ) : (
                <Dialog.Trigger render={<Button size="medium" />}>
                    <Icon name="plus" size={16} />
                    Add client
                </Dialog.Trigger>
            )}
            <Dialog.Content className={s.dialog}>
                <Dialog.Title>{remove ? 'Delete client?' : title}</Dialog.Title>
                <Dialog.Description>
                    {remove
                        ? 'This will permanently delete ' + client.name + ' from your clients.'
                        : 'Only the name is required.'}
                </Dialog.Description>
                <form
                    className={s.form}
                    autoComplete="off"
                    noValidate
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (mutation.isPending) return;
                        if (remove) {
                            mutation.mutate(undefined);
                            return;
                        }
                        const form = event.currentTarget;
                        const result = clientInput.safeParse(Object.fromEntries(new FormData(form)));
                        if (!result.success) {
                            setErrors(
                                Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]))
                            );
                            const first = form.elements.namedItem(String(result.error.issues[0].path[0]));
                            if (first instanceof HTMLInputElement) first.focus();
                            return;
                        }
                        setErrors({});
                        mutation.mutate(result.data);
                    }}
                >
                    {!remove &&
                        fields.map((field) => (
                            <TextField
                                key={field.name}
                                {...field}
                                required={field.name === 'name'}
                                defaultValue={client?.[field.name] ?? ''}
                                error={errors[field.name]}
                                onChange={() => {
                                    if (errors[field.name]) setErrors({ ...errors, [field.name]: '' });
                                }}
                            />
                        ))}
                    {mutation.isError && (
                        <span role="alert">Could not {remove ? 'delete' : 'save'} the client. Please try again.</span>
                    )}
                    <div className={s.buttons}>
                        <Dialog.Close
                            render={<Button variant="secondary" size="medium" disabled={mutation.isPending} />}
                        >
                            Cancel
                        </Dialog.Close>
                        <Button
                            type="submit"
                            size="medium"
                            variant={remove ? 'danger' : 'primary'}
                            loading={mutation.isPending}
                        >
                            {remove ? 'Delete client' : client ? 'Save changes' : 'Save client'}
                        </Button>
                    </div>
                </form>
            </Dialog.Content>
        </Dialog.Root>
    );
}
