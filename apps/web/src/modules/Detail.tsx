import { can, project, projectInput } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { dashboardKey } from '@/services/dashboard';
import { path } from '@/services/projects';
import { scoped, useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { Assignment } from './Assignment';
import { Editor } from './Editor';
import { Private } from './Private';

function Item({ id, owner }: { id: string; owner: string }) {
    const space = useSpace();
    const client = useQueryClient();
    const url = path + '/' + encodeURIComponent(id);
    const key = ['project', owner, space, url];
    const detail = useQuery({
        queryKey: key,
        enabled: can(space, 'projects', 'read'),
        queryFn: ({ signal }) => scoped(space, url, project, { signal }),
        throwOnError: false,
    });
    const update = useMutation({
        mutationFn: (value: { name: string; description: string }) =>
            scoped(space, url, project, { method: 'patch', json: projectInput.parse(value) }),
        onMutate: async (value) => {
            await client.cancelQueries({ queryKey: key });
            const before = detail.data;
            client.setQueryData(key, { ...before, ...value });
            return { before };
        },
        onError: (_e, _v, ctx) => client.setQueryData(key, ctx?.before),
        onSuccess: (data) => {
            void client.invalidateQueries({ queryKey: dashboardKey(owner) });
            client.setQueryData(key, data);
            void client.invalidateQueries({ queryKey: ['projects', owner] });
        },
    });
    const remove = useMutation({
        mutationFn: () => scoped(space, url, project, { method: 'delete' }),
        onSuccess: () => {
            void client.invalidateQueries({ queryKey: dashboardKey(owner) });
            client.removeQueries({ queryKey: ['projects', owner] });
            location.replace('/projects');
        },
    });
    if (!can(space, 'projects', 'read')) return <p role="alert">Access denied</p>;
    if (detail.isError || !detail.data)
        return <p role="status">{detail.isPending ? 'Loading project…' : 'Project unavailable.'}</p>;
    const { name, description } = detail.data;
    return (
        <>
            <h2>{name}</h2>
            <Assignment resource="projects" record={detail.data} />
            {can(space, 'projects', 'update') ? (
                <Editor
                    initial={{ name, description }}
                    save={async (value) => {
                        await update.mutateAsync(value);
                    }}
                    label="Save changes"
                />
            ) : (
                <p>{description}</p>
            )}
            {update.isError && <p role="alert">Save failed. Your original project is unchanged.</p>}
            {update.isSuccess && <p role="status">Saved</p>}
            {can(space, 'projects', 'delete') && (
                <Dialog.Root>
                    <Dialog.Trigger render={<Button variant="secondary" />}>Delete project</Dialog.Trigger>
                    <Dialog.Content>
                        <Dialog.Title>Delete this project?</Dialog.Title>
                        <Dialog.Description>Deleting {name} cannot be undone.</Dialog.Description>
                        {remove.isError && <p role="alert">Could not delete this project.</p>}
                        <Dialog.Close render={<Button variant="secondary" />}>Cancel</Dialog.Close>
                        <Button loading={remove.isPending} onClick={() => remove.mutate()}>
                            Confirm deletion
                        </Button>
                    </Dialog.Content>
                </Dialog.Root>
            )}
            <a href="/projects">Back to projects</a>
        </>
    );
}
export function Detail() {
    const { projectId } = useParams({ from: '/projects_/$projectId' });
    return (
        <Private title="Project details">
            {({ user }) => <Item key={projectId} id={projectId} owner={user.id} />}
        </Private>
    );
}
