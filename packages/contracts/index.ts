import { z } from 'zod';
export const health = z.object({ status: z.literal('ok') });
export const problem = z.object({
    statusCode: z.number(),
    code: z.string(),
    message: z.string(),
    requestId: z.string(),
    errors: z.record(z.string(), z.array(z.string())).optional(),
});

export const projectInput = z.strictObject({
    name: z.string().trim().min(3).max(100),
    description: z.string().trim().max(500).default(''),
});
export const project = projectInput.extend({ id: z.uuid(), updatedAt: z.iso.datetime() });

export const filters = z.strictObject({
    q: z.string().trim().max(100).default(''),
    sort: z.enum(['recent', 'name']).default('recent'),
    page: z.coerce.number().int().min(1).max(100000).default(1),
});
