import type { ActiveSpace } from '@/services/spaces';
import { useState } from 'react';
import { policyInput, scope } from '@rkr/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { scoped } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import s from './team.module.css';

export function Permissions({ space }: { space: ActiveSpace }) {
    const [draft, set] = useState<typeof space.policy>();
    const policy = draft ?? space.policy;
    const cache = useQueryClient();
    const save = useMutation({
        mutationFn: () => scoped(space, 'v1/team/policy', policyInput, { method: 'put', json: policy }),
        onSuccess: async () => {
            await cache.invalidateQueries({ queryKey: ['organizations'] });
            set(undefined);
        },
    });
    return (
        <form
            className={s.stack}
            onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
            }}
        >
            <h2>Member permissions</h2>
            <p>Applies to all members of {space.name}. Administrators always have full access.</p>
            {(['clients', 'projects'] as const).map((resource) => {
                const rule = policy[resource];
                function change(next: typeof rule) {
                    save.reset();
                    set({ ...policy, [resource]: next });
                }
                return (
                    <fieldset className={s.stack} key={resource} disabled={save.isPending}>
                        <legend>{resource === 'clients' ? 'Clients' : 'Projects'}</legend>
                        <label>
                            Visible {resource}
                            <select
                                value={rule.scope}
                                disabled={!rule.read}
                                onChange={(e) => change({ ...rule, scope: scope.parse(e.target.value) })}
                            >
                                <option value="ownOrAssigned">Created by or assigned to the member</option>
                                <option value="own">Created by the member</option>
                                <option value="assigned">Assigned to the member</option>
                                <option value="all">All records</option>
                            </select>
                        </label>
                        <div className={s.actions}>
                            {(['read', 'create', 'update', 'delete', 'assign'] as const).map((action) => (
                                <label key={action} className={s.check}>
                                    <input
                                        type="checkbox"
                                        checked={rule[action]}
                                        disabled={action !== 'read' && !rule.read}
                                        onChange={(e) =>
                                            change(
                                                action === 'read' && !e.target.checked
                                                    ? {
                                                          ...rule,
                                                          read: false,
                                                          create: false,
                                                          update: false,
                                                          delete: false,
                                                          assign: false,
                                                      }
                                                    : { ...rule, [action]: e.target.checked }
                                            )
                                        }
                                    />
                                    {
                                        {
                                            read: 'View',
                                            create: 'Create',
                                            update: 'Edit',
                                            delete: 'Delete',
                                            assign: 'Assign',
                                        }[action]
                                    }
                                </label>
                            ))}
                        </div>
                    </fieldset>
                );
            })}
            {save.isSuccess && <p role="status">Permissions saved.</p>}
            {save.isError && <p role="alert">Unable to save permissions. Try again.</p>}
            <Button type="submit" loading={save.isPending}>
                Save permissions
            </Button>
        </form>
    );
}
