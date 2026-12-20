import type { ActiveSpace } from '@/services/spaces';
import { useState } from 'react';
import { memberMetadata } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { scoped } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import s from './team.module.css';

type Target = { space: ActiveSpace; person: { id: string; name: string } };
type Pair = { key: string; value: string };
function Fields({ initial, save, busy }: { initial: Pair[]; save: (data: Pair[]) => void; busy: boolean }) {
    const [rows, setRows] = useState(() => initial.map((pair, id) => ({ ...pair, id })));
    const [next, setNext] = useState(rows.length);
    const [error, setError] = useState(false);
    return (
        <form
            className={s.stack}
            onSubmit={(e) => {
                e.preventDefault();
                const parsed = memberMetadata.safeParse(rows.map(({ key, value }) => ({ key, value })));
                setError(!parsed.success);
                if (parsed.success) save(parsed.data);
            }}
        >
            {rows.length === 0 && <p>No custom fields yet.</p>}
            {rows.map((row, index) => (
                <fieldset key={row.id} className={s.stack} disabled={busy}>
                    <legend>Field {index + 1}</legend>
                    {(['key', 'value'] as const).map((k) => (
                        <label key={k}>
                            {k === 'key' ? 'Key' : 'Value'}
                            <input
                                required={k === 'key'}
                                value={row[k]}
                                maxLength={k === 'key' ? 64 : 500}
                                onChange={(e) =>
                                    setRows(
                                        rows.map((pair) => (pair === row ? { ...pair, [k]: e.target.value } : pair))
                                    )
                                }
                            />
                        </label>
                    ))}
                    <Button
                        size="small"
                        type="button"
                        variant="secondary"
                        onClick={() => setRows(rows.filter((pair) => pair !== row))}
                    >
                        Remove field {index + 1}
                    </Button>
                </fieldset>
            ))}
            {error && <p role="alert">Use a unique, non-empty key for each field.</p>}
            <Button
                type="button"
                variant="secondary"
                disabled={busy || rows.length >= 30}
                onClick={() => {
                    setRows([...rows, { id: next, key: '', value: '' }]);
                    setNext(next + 1);
                }}
            >
                Add field
            </Button>
            <div className={s.actions}>
                <Dialog.Close render={<Button type="button" variant="secondary" disabled={busy} />}>
                    Cancel
                </Dialog.Close>
                <Button type="submit" loading={busy}>
                    Save metadata
                </Button>
            </div>
        </form>
    );
}
export function Metadata({ space, person }: Target) {
    const [open, setOpen] = useState(false);
    const path = 'v1/team/' + encodeURIComponent(person.id) + '/metadata';
    const cache = useQueryClient();
    const key = ['metadata', space, path];
    const values = useQuery({
        queryKey: key,
        enabled: open,
        staleTime: 0,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        gcTime: 0,
        throwOnError: false,
        queryFn: ({ signal }) => scoped(space, path, memberMetadata, { signal }),
    });
    const save = useMutation({
        mutationFn: (data: Pair[]) => scoped(space, path, memberMetadata, { method: 'put', json: data }),
        onSuccess: (data) => {
            cache.setQueryData(key, data);
            setOpen(false);
        },
    });
    return (
        <Dialog.Root
            open={open}
            onOpenChange={(value) => {
                if (!save.isPending) {
                    save.reset();
                    setOpen(value);
                }
            }}
        >
            <Dialog.Trigger render={<Button size="small" variant="secondary" />}>
                Metadata<span className="sr-only"> {person.name}</span>
            </Dialog.Trigger>
            <Dialog.Content>
                <Dialog.Title>Metadata for {person.name}</Dialog.Title>
                <Dialog.Description>Only administrators of {space.name} can see these fields.</Dialog.Description>
                {save.isError && <p role="alert">Could not save metadata.</p>}
                {values.isError ? (
                    <p role="alert">
                        Could not load metadata. <Button onClick={() => void values.refetch()}>Retry</Button>
                    </p>
                ) : !values.data || values.isFetching ? (
                    <p role="status">Loading fields…</p>
                ) : (
                    <Fields initial={values.data} busy={save.isPending} save={(data) => save.mutate(data)} />
                )}
            </Dialog.Content>
        </Dialog.Root>
    );
}
