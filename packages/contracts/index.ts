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
export const project = projectInput.extend({
    assigneeId: z.string().nullable().optional(),
    assigneeName: z.string().nullable().optional(),
    id: z.uuid(),
    updatedAt: z.iso.datetime(),
});

export const filters = z.strictObject({
    q: z.string().trim().max(100).default(''),
    sort: z.enum(['recent', 'name']).default('recent'),
    page: z.coerce.number().int().min(1).max(100000).default(1),
});

export const dashboardQuery = z.strictObject({ days: z.enum(['7', '30']).default('30') });
export type DashboardPeriod = z.infer<typeof dashboardQuery>['days'];
const count = z.number().int().nonnegative();
export const dashboard = z.object({
    total: count,
    created: count,
    edited: count,
    sessions: count,
    daily: z
        .array(z.object({ date: z.iso.date(), count }))
        .min(7)
        .max(30),
    activity: z.object({ week: count, month: count, older: count }),
});
export type DashboardSummary = z.infer<typeof dashboard>;

export const clientInput = z.strictObject({
    name: z.string().trim().min(1, 'Enter a name.').max(100),
    company: z.string().trim().max(120).default(''),
    email: z
        .string()
        .trim()
        .max(254)
        .refine((value) => !value || z.email().safeParse(value).success, 'Enter a valid email.')
        .default(''),
    phone: z
        .string()
        .trim()
        .max(40)
        .refine((value) => !value || /[0-9]/.test(value), 'Enter a phone number.')
        .default(''),
});
export const client = clientInput.extend({
    assigneeId: z.string().nullable().optional(),
    assigneeName: z.string().nullable().optional(),
    id: z.uuid(),
});
export type Client = z.infer<typeof client>;
export const clientFilters = filters.pick({ q: true, page: true });
export const clientPage = z.strictObject({ items: z.array(client), hasMore: z.boolean() });

export const organizationRole = z.enum(['admin', 'member']);
export const scope = z.enum(['own', 'assigned', 'ownOrAssigned', 'all']);
export const grants = z.strictObject({
    read: z.boolean(),
    create: z.boolean(),
    update: z.boolean(),
    delete: z.boolean(),
    assign: z.boolean(),
    scope,
});
export const defaults = {
    read: true,
    create: true,
    update: true,
    delete: false,
    assign: false,
    scope: 'ownOrAssigned',
} as const;
export const policySchema = z.strictObject({ clients: grants.default(defaults), projects: grants.default(defaults) });
export const avatarLimit = 2 * 1024 * 1024;
export const avatarResult = z.object({ avatar: z.uuid().nullable() });
export const confirmOrganization = z.strictObject({ confirm: z.string().min(1) });
export const organization = z.object({
    id: z.uuid(),
    name: z.string(),
    role: organizationRole,
    policy: policySchema,
    avatar: avatarResult.shape.avatar.optional(),
});
export type Space = z.infer<typeof organization>;

export const createdSpace = z.object({ id: z.uuid() });

export const teamMember = z.strictObject({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    role: organizationRole,
});

export type Resource = keyof Space['policy'];
export type Action = Exclude<keyof Space['policy']['clients'], 'scope'>;
export function can(space: Pick<Space, 'role' | 'policy'> | null | undefined, resource: Resource, action: Action) {
    if (!space) return false;
    if (space.role === 'admin') return true;
    const rule = space.policy[resource];
    return rule.read && rule[action];
}
export const policyInput = z
    .strictObject({ clients: grants, projects: grants })
    .refine((p) => Object.values(p).every((r) => r.read || !(r.create || r.update || r.delete || r.assign)));

export const inviteInput = z.strictObject({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    role: organizationRole.default('member'),
});
export const invitation = inviteInput.extend({
    id: z.uuid(),
    state: z.enum(['pending', 'accepted', 'expired', 'revoked']),
    expiresAt: z.iso.datetime(),
});
export const joinInput = z.strictObject({ token: z.string().regex(/^[a-f0-9]{64}$/) });
export const preview = organization.pick({ id: true, name: true, role: true });
export const memberMetadata = z
    .array(z.strictObject({ key: z.string().trim().min(1).max(64), value: z.string().max(500) }))
    .max(30)
    .refine((rows) => new Set(rows.map((row) => row.key)).size === rows.length);
export const historyPage = z.strictObject({
    items: z.array(
        z.strictObject({
            id: z.uuid(),
            actor: z.string(),
            action: z.string(),
            target: z.string(),
            changes: z.string(),
            createdAt: z.iso.datetime(),
        }),
    ),
    hasMore: z.boolean(),
});

export const organizationMember = teamMember.pick({ id: true, name: true, role: true });
