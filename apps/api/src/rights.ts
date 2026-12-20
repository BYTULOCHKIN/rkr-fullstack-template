import { ForbiddenException } from '@nestjs/common';
import { and, or, eq } from 'drizzle-orm';
import { schema } from '@rkr/database';
import { can, type Resource, type Action } from '@rkr/contracts';
import type { Actor } from './space.js';

export function check(a: Actor, resource: Resource, action: Action) {
    if (!can(a, resource, action)) throw new ForbiddenException();
}
export function creation(a: Actor, resource: Resource) {
    check(a, resource, 'create');
    const assign = a.role === 'member' && a.policy[resource].scope === 'assigned';
    return { organizationId: a.orgId, userId: a.user.id, assigneeId: assign ? a.user.id : null };
}
export function visible(a: Actor, resource: Resource, action: Action = 'read') {
    check(a, resource, action);
    const table = schema[resource],
        org = eq(table.organizationId, a.orgId);
    const scope = a.policy[resource].scope;
    if (a.role === 'admin' || scope === 'all') return org;
    const own = eq(table.userId, a.user.id),
        assigned = eq(table.assigneeId, a.user.id);
    return and(org, scope === 'own' ? own : scope === 'assigned' ? assigned : or(own, assigned));
}
