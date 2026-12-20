import type { Space } from '@rkr/contracts';
import { project, projectInput } from '@rkr/contracts';
import { queryOptions } from '@tanstack/react-query';
import { scoped } from './spaces';

export const path = 'v1/projects';
export const projects = (space: Space | null, id: string, search: string) =>
    queryOptions({
        queryKey: ['projects', id, space, search],
        queryFn: ({ signal }) => scoped(space, path + search, project.array(), { signal }),
    });
export const createProject = (space: Space | null, value: unknown) =>
    scoped(space, path, project, { method: 'post', json: projectInput.parse(value) });
