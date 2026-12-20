import type { MutationFunction, QueryClient, QueryKey } from '@tanstack/react-query';
import { hashKey, useMutation, useQueryClient } from '@tanstack/react-query';

type Change = (old: unknown) => unknown;
type Batch = { initial: unknown; changes: Set<Change>; pending: number };
const batches = new WeakMap<QueryClient, Map<string, Batch>>();
// Updaters must be pure. Replay surviving changes in submission order on failure.
export function useOptimisticMutation<Result, Variables, Value>({
    mutationFn,
    queryKey,
    updater,
    invalidate,
}: {
    mutationFn: MutationFunction<Result, Variables>;
    queryKey: QueryKey;
    updater: (old: Value | undefined, input: Variables) => Value;
    invalidate: () => Promise<void>;
}) {
    const client = useQueryClient();
    return useMutation({
        mutationFn,
        async onMutate(input) {
            const filter = { queryKey, exact: true };
            await client.cancelQueries(filter);
            const groups = batches.get(client) ?? new Map<string, Batch>();
            batches.set(client, groups);
            const key = hashKey(queryKey);
            const initial = client.getQueryData(queryKey);
            const batch = groups.get(key) ?? { initial, changes: new Set<Change>(), pending: 0 };
            const apply: Change = (old) => updater(old as Value | undefined, input);
            const updated = apply(initial);
            groups.set(key, batch);
            batch.pending++;
            batch.changes.add(apply);
            client.setQueryData(queryKey, updated);
            return {
                rollback() {
                    batch.changes.delete(apply);
                    const value = Array.from(batch.changes).reduce((old, change) => change(old), batch.initial);
                    if (value === undefined) client.removeQueries(filter);
                    else client.setQueryData(queryKey, value);
                },
                finish() {
                    if (--batch.pending === 0) {
                        groups.delete(key);
                        return invalidate();
                    }
                },
            };
        },
        onError: (_error, _input, ctx) => ctx?.rollback(),
        onSettled: (_data, _error, _input, ctx) => ctx?.finish(),
    });
}
