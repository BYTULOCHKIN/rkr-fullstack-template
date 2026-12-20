import { can, filters } from '@rkr/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboardKey } from '@/services/dashboard';
import { createProject, projects } from '@/services/projects';
import { useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Assignment } from './Assignment';
import { Editor } from './Editor';
import { Private } from './Private';

function Collection({ id }: { id: string }) {
    const space = useSpace();
    const value = filters.safeParse(Object.fromEntries(new URLSearchParams(location.search)));
    const { q, sort, page } = value.success ? value.data : filters.parse({});
    const href = (n: number) => '?' + new URLSearchParams({ q, sort, page: String(n) });
    const list = useQuery({ ...projects(space, id, href(page)), enabled: can(space, 'projects', 'read') });
    const cache = useQueryClient();
    const add = useMutation({
        mutationFn: (value: unknown) => createProject(space, value),
        onSuccess: () => {
            void cache.invalidateQueries({ queryKey: dashboardKey(id) });
            return list.refetch();
        },
    });
    if (!can(space, 'projects', 'read')) return <p role="alert">Access denied</p>;
    return (
        <>
            {can(space, 'projects', 'create') && (
                <section id="new-project" aria-label="New project" tabIndex={-1}>
                    <Editor
                        label="Create project"
                        save={async (value) => {
                            await add.mutateAsync(value);
                        }}
                    />
                    {add.isError && <p role="alert">Could not save project.</p>}
                </section>
            )}
            <form method="get">
                <label>
                    Search projects
                    <input name="q" defaultValue={q} maxLength={100} />
                </label>
                <label>
                    Sort by
                    <select name="sort" defaultValue={sort}>
                        <option value="recent">Recently updated</option>
                        <option value="name">Name</option>
                    </select>
                </label>
                <Button type="submit">Apply filters</Button>
            </form>
            {page > 1 && <a href={href(page - 1)}>Previous page</a>}
            {list.data?.length === 10 && page < 100000 && <a href={href(page + 1)}>Next page</a>}
            {list.isPending && <p role="status">Loading projects…</p>}
            {list.data?.length === 0 && <p>{q || page > 1 ? 'No matching projects.' : 'No projects yet.'}</p>}
            {list.data?.map((p) => (
                <article key={p.id}>
                    <h2>
                        <a href={'/projects/' + p.id}>{p.name}</a>
                    </h2>
                    <p>{p.description}</p>
                    <Assignment resource="projects" record={p} />
                </article>
            ))}
        </>
    );
}
export function Projects() {
    return <Private title="Projects">{({ user }) => <Collection id={user.id} />}</Private>;
}
