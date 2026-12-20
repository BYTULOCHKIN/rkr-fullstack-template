import { Query, Put, Body, Controller, ConflictException, Get, Param, Patch, NotFoundException } from '@nestjs/common';
import { and, eq, asc, desc } from 'drizzle-orm';
import { schema } from '@rkr/database';
import { organizationRole, policyInput, memberMetadata } from '@rkr/contracts';
import { z } from 'zod';
import { Current } from './access.js';
import { type Actor, requireAdmin, Scoped } from './space.js';

const { memberships: m, user: u } = schema;
export function record(actor: Pick<Actor, 'tx' | 'orgId' | 'user'>, action: string, target: string, changes = '') {
    return actor.tx
        .insert(schema.events)
        .values({ organizationId: actor.orgId, actor: actor.user.email, action, target, changes });
}
export const membership = (org: string, id: string) => and(eq(m.organizationId, org), eq(m.userId, id));

export async function requireAnotherAdmin(a: Actor) {
    const admins = await a.tx
        .select({ id: m.userId })
        .from(m)
        .where(and(eq(m.organizationId, a.orgId), eq(m.role, 'admin')))
        .limit(2);
    if (admins.length < 2) throw new ConflictException();
}
@Scoped()
@Controller('api/v1/team')
export class Team {
    @Get()
    list(@Current() a: Actor) {
        requireAdmin(a);
        return a.tx
            .select({ id: u.id, email: u.email, name: u.name, role: m.role })
            .from(m)
            .innerJoin(u, eq(m.userId, u.id))
            .where(eq(m.organizationId, a.orgId))
            .orderBy(asc(u.name), u.id);
    }
    @Get('events')
    async history(@Current() a: Actor, @Query() input: unknown) {
        requireAdmin(a);
        const { page } = z.strictObject({ page: z.coerce.number().int().min(1).max(100000).default(1) }).parse(input);
        const e = schema.events;
        const rows = await a.tx
            .select({
                id: e.id,
                actor: e.actor,
                action: e.action,
                target: e.target,
                changes: e.changes,
                createdAt: e.createdAt,
            })
            .from(e)
            .where(eq(e.organizationId, a.orgId))
            .orderBy(desc(e.createdAt), desc(e.id))
            .offset((page - 1) * 10)
            .limit(11);
        return { items: rows.slice(0, 10), hasMore: rows.length > 10 };
    }
    @Get(':id/metadata')
    async metadata(@Current() a: Actor, @Param('id') id: string) {
        requireAdmin(a);
        const [person] = await a.tx.select({ metadata: m.metadata }).from(m).where(membership(a.orgId, id));
        if (!person) throw new NotFoundException();
        return memberMetadata.parse(person.metadata);
    }
    @Put(':id/metadata')
    async setMetadata(@Current() a: Actor, @Param('id') id: string, @Body() input: unknown) {
        requireAdmin(a);
        const metadata = memberMetadata.parse(input);
        const [person] = await a.tx
            .update(m)
            .set({ metadata })
            .where(membership(a.orgId, id))
            .returning({ id: m.userId });
        if (!person) throw new NotFoundException();
        await record(a, 'Metadata updated', id);
        return metadata;
    }
    @Put('policy')
    async policy(@Current() a: Actor, @Body() input: unknown) {
        requireAdmin(a);
        const next = policyInput.parse(input);
        const changes: string[] = [];
        for (const r of ['clients', 'projects'] as const) {
            for (const k of Object.keys(next[r]) as (keyof typeof next.clients)[]) {
                if (next[r][k] !== a.policy[r][k])
                    changes.push(r + '.' + k + ' ' + String(a.policy[r][k]) + ' to ' + String(next[r][k]));
            }
        }
        if (changes.length) {
            await a.tx.update(schema.organizations).set({ policy: next }).where(eq(schema.organizations.id, a.orgId));
            await record(a, 'Permissions changed', 'member', changes.join(', '));
        }
        return next;
    }
    @Patch(':id/role')
    async role(@Current() a: Actor, @Param('id') id: string, @Body() body: unknown) {
        requireAdmin(a);
        const { role } = z.strictObject({ role: organizationRole }).parse(body);
        const [row] = await a.tx
            .select({ role: m.role, email: u.email })
            .from(m)
            .innerJoin(u, eq(m.userId, u.id))
            .where(membership(a.orgId, id));
        if (!row) throw new NotFoundException();
        if (role === row.role) return { role };
        if (role === 'member') await requireAnotherAdmin(a);
        await a.tx.update(m).set({ role }).where(membership(a.orgId, id));
        await record(a, 'Role changed', row.email, row.role + ' to ' + role);
        return { role };
    }
}
