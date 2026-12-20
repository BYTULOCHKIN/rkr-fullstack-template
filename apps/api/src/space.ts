import {
    Body,
    Post,
    Controller,
    ForbiddenException,
    Get,
    Inject,
    Injectable,
    UseInterceptors,
    type CallHandler,
    type ExecutionContext,
    type NestInterceptor,
} from '@nestjs/common';
import { from, lastValueFrom } from 'rxjs';
import { schema } from '@rkr/database';
import { and, asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { Current, type Member } from './access.js';
import { Database } from './database.js';
import type { Request } from 'express';
import { policySchema } from '@rkr/contracts';
const { organizations: o, memberships: m } = schema;
type Tx = Parameters<Parameters<NonNullable<Database['client']>['db']['transaction']>[0]>[0];

async function list(tx: Tx, userId: string) {
    const rows = await tx
        .select({ id: o.id, name: o.name, role: m.role, policy: o.policy, avatar: schema.organizationAvatars.version })
        .from(m)
        .innerJoin(o, eq(m.organizationId, o.id))
        .leftJoin(schema.organizationAvatars, eq(o.id, schema.organizationAvatars.organizationId))
        .where(eq(m.userId, userId))
        .orderBy(asc(m.createdAt), o.id);
    return rows.map((row) => ({ ...row, policy: policySchema.parse(row.policy) }));
}
export async function makeSpace(tx: Tx, userId: string, name: string) {
    const [org] = await tx.insert(o).values({ name }).returning();
    await tx.insert(m).values({ organizationId: org.id, userId, role: 'admin' });
    return org.id;
}
export async function lockUser(tx: Tx, userId: string) {
    const [row] = await tx
        .select({ id: schema.user.id, email: schema.user.email, verified: schema.user.emailVerified })
        .from(schema.user)
        .where(eq(schema.user.id, userId))
        .for('update');
    if (!row) throw new ForbiddenException();
    return row;
}
async function spaces(tx: Tx, user: Member['user']) {
    const existing = await list(tx, user.id);
    if (existing.length) return existing;
    await lockUser(tx, user.id);
    const concurrent = await list(tx, user.id);
    if (concurrent.length) return concurrent;
    await makeSpace(tx, user.id, user.name.slice(0, 60) + ' workspace');
    return list(tx, user.id);
}
@Controller('api/v1/organizations')
export class Organizations {
    constructor(@Inject(Database) private readonly store: Database) {}
    @Post() create(@Current() actor: Member, @Body() input: unknown) {
        const { name } = z.strictObject({ name: z.string().trim().min(1).max(80) }).parse(input);
        return this.store.client!.db.transaction(async (tx) => {
            await lockUser(tx, actor.user.id);
            return { id: await makeSpace(tx, actor.user.id, name) };
        });
    }
    @Get() list(@Current() actor: Member) {
        return this.store.client!.db.transaction((tx) => spaces(tx, actor.user));
    }
}
export type Actor = Member & { orgId: string; role: 'admin' | 'member'; tx: Tx; policy: z.infer<typeof policySchema> };
export function requireAdmin(actor: Actor) {
    if (actor.role !== 'admin') throw new ForbiddenException();
}
@Injectable()
export class WorkspaceAccess implements NestInterceptor {
    constructor(@Inject(Database) private readonly store: Database) {}
    intercept(context: ExecutionContext, next: CallHandler) {
        const req = context.switchToHttp().getRequest<Request & { member: Actor }>();
        const actor = req.member;
        return from(
            this.store.client!.db.transaction(async (tx) => {
                const header = req.get('X-Organization');
                let id: string;
                if (req.params.organizationId !== undefined) {
                    id = z.uuid().parse(req.params.organizationId);
                    if (header !== undefined && header !== id) throw new ForbiddenException();
                } else if (header !== undefined) id = z.uuid().parse(header);
                else {
                    const available = await spaces(tx, actor.user);
                    if (available.length !== 1) throw new ForbiddenException();
                    id = available[0].id;
                }
                // Keep the policy and membership stable until the operation commits.
                const [org] = await tx
                    .select({ policy: o.policy })
                    .from(o)
                    .where(
                        and(
                            eq(o.id, id),
                            sql`exists (select 1 from ${m} where organization_id=${id} and user_id=${actor.user.id})`,
                        ),
                    )
                    .for(req.method === 'GET' ? 'share' : 'update');
                if (!org) throw new ForbiddenException();
                const [current] = await tx
                    .select({ role: m.role })
                    .from(m)
                    .where(and(eq(m.organizationId, id), eq(m.userId, actor.user.id)));
                if (!current) throw new ForbiddenException();
                req.member = { ...actor, orgId: id, role: current.role, tx, policy: policySchema.parse(org.policy) };
                return lastValueFrom(next.handle());
            }),
        );
    }
}
export const Scoped = () => UseInterceptors(WorkspaceAccess);
