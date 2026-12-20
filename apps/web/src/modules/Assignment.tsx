import type { Resource } from '@rkr/contracts';
import { useState } from 'react';
import { can, createdSpace, teamMember } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { scoped, useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import s from './assignment.module.css';

type RecordInfo = { id: string; name: string; assigneeId?: string | null; assigneeName?: string | null };
export function Assignment({ record, resource }: { record: RecordInfo; resource: Resource }) {
    const space = useSpace();
    const cache = useQueryClient();
    const [open, setOpen] = useState(false);
    const path = 'v1/assignments/' + resource;
    const choices = useQuery({
        queryKey: ['assignees', space, path],
        enabled: open,
        staleTime: 0,
        throwOnError: false,
        queryFn: ({ signal }) => scoped(space, path, teamMember.pick({ id: true, name: true }).array(), { signal }),
    });
    const save = useMutation({
        mutationFn: (assigneeId: string | null) =>
            scoped(space, path + '/' + record.id, createdSpace, { method: 'put', json: { assigneeId } }),
        onSuccess: async () => {
            setOpen(false);
            await Promise.all(
                [resource, 'project', 'dashboard'].map((key) => cache.invalidateQueries({ queryKey: [key] }))
            );
        },
    });
    return (
        <div className={s.assignment}>
            <small>{record.assigneeName ? 'Assigned to ' + record.assigneeName : 'Unassigned'}</small>{' '}
            {space && can(space, resource, 'assign') && (
                <Dialog.Root
                    open={open}
                    onOpenChange={(v) => {
                        if (!save.isPending) {
                            save.reset();
                            setOpen(v);
                        }
                    }}
                >
                    <Dialog.Trigger render={<Button size="small" variant="secondary" />}>
                        Assign<span className="sr-only"> {record.name}</span>
                    </Dialog.Trigger>
                    <Dialog.Content>
                        <Dialog.Title>Assign {record.name}</Dialog.Title>
                        <Dialog.Description>
                            Changing the assignee can change who has access to this record.
                        </Dialog.Description>
                        {choices.isError ? (
                            <p role="alert">
                                Unable to load members. <Button onClick={() => void choices.refetch()}>Retry</Button>
                            </p>
                        ) : !choices.data ? (
                            <p role="status">Loading members…</p>
                        ) : (
                            <form
                                className={s.form}
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    save.mutate(String(new FormData(e.currentTarget).get('assignee') || '') || null);
                                }}
                            >
                                <label>
                                    Assignee
                                    <select name="assignee" defaultValue={record.assigneeId ?? ''}>
                                        <option value="">Unassigned</option>
                                        {choices.data.map((u) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                {save.isError && <p role="alert">Could not change assignment.</p>}
                                <Button type="submit" loading={save.isPending}>
                                    Save assignment
                                </Button>
                            </form>
                        )}
                        <Dialog.Close render={<Button variant="secondary" />}>Cancel</Dialog.Close>
                    </Dialog.Content>
                </Dialog.Root>
            )}
        </div>
    );
}
