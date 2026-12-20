import { project, projectInput } from '@rkr/contracts';
import { queryOptions } from '@tanstack/react-query';
import { request } from '@/lib/http';

export const path = 'v1/projects';
export const projects = (id: string, search: string) =>
    queryOptions({
        queryKey: ['projects', id, search],
        queryFn: ({ signal }) => request(path + search, project.array(), { signal }),
    });
export const createProject = (value: unknown) =>
    request(path, project, { method: 'post', json: projectInput.parse(value) });
