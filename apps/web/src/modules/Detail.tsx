import { project, projectInput } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { request } from '@/lib/http';
import { path } from '@/services/projects';
import { Button } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { Editor } from './Editor';
import { Private } from './Private';

function Item({ id, owner }: { id: string; owner: string }) {
    const client = useQueryClient();
    const url = path + '/' + encodeURIComponent(id);
    const key = ['project', owner, url];
    const detail = useQuery({
        queryKey: key,
        queryFn: ({ signal }) => request(url, project, { signal }),
        throwOnError: false,
    });
    const update = useMutation({
        mutationFn: (value: { name: string; description: string }) =>
            request(url, project, { method: 'patch', json: projectInput.parse(value) }),
        onMutate: async (value) => {
            await client.cancelQueries({ queryKey: key });
            const before = detail.data;
            client.setQueryData(key, { ...before, ...value });
            return { before };
        },
        onError: (_e, _v, ctx) => client.setQueryData(key, ctx?.before),
        onSuccess: (data) => {
            client.setQueryData(key, data);
            void client.invalidateQueries({ queryKey: ['projects', owner] });
        },
    });
    const remove = useMutation({
        mutationFn: () => request(url, project, { method: 'delete' }),
        onSuccess: () => {
            client.removeQueries({ queryKey: ['projects', owner] });
            location.replace('/projects');
        },
    });
    if (!detail.data) return <p role="status">{detail.isPending ? 'Loading project…' : 'Project unavailable.'}</p>;
    const { name, description } = detail.data;
    return (
        <>
            <h2>{name}</h2>
            <Editor
                initial={{ name, description }}
                save={async (value) => {
                    await update.mutateAsync(value);
                }}
                label="Save changes"
            />
            {update.isError && <p role="alert">Save failed. Your original project is unchanged.</p>}
            {update.isSuccess && <p role="status">Saved</p>}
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
