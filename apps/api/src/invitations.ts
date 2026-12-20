import { createHash, randomBytes } from 'node:crypto';
import {
    Body,
    ConflictException,
    Controller,
    Delete,
    Get,
    Inject,
    NotFoundException,
    Param,
    ParseUUIDPipe,
    Post,
} from '@nestjs/common';
import { and, desc, eq, gt, sql } from 'drizzle-orm';
import { schema } from '@rkr/database';
import { inviteInput, joinInput } from '@rkr/contracts';
import { Current, type Member } from './access.js';
import { Database } from './database.js';
import { type Actor, lockUser, requireAdmin, Scoped } from './space.js';
import { record } from './team.js';

const { user: u, memberships: m, invitations: i, organizations: o } = schema;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
@Scoped()
@Controller('api/v1/invitations')
export class Invitations {
    constructor(@Inject(Database) private readonly store: Database) {}
    @Get() list(@Current() a: Actor) {
        requireAdmin(a);
        return a.tx
            .select({
                id: i.id,
                email: i.email,
                role: i.role,
                expiresAt: i.expiresAt,
                state: sql<string>`case when ${i.state}='pending' and ${i.expiresAt}<=now() then 'expired' else ${i.state} end`,
            })
            .from(i)
            .where(eq(i.organizationId, a.orgId))
            .orderBy(desc(i.updatedAt));
    }
    @Post() async invite(@Current() a: Actor, @Body() body: unknown) {
        requireAdmin(a);
        const { email, role } = inviteInput.parse(body);
        const [member] = await a.tx
            .select({ id: m.userId })
            .from(m)
            .innerJoin(u, eq(u.id, m.userId))
            .where(and(eq(m.organizationId, a.orgId), sql`lower(${u.email})=${email}`));
        if (member) throw new ConflictException();
        const [org] = await a.tx.select({ name: o.name }).from(o).where(eq(o.id, a.orgId));
        const token = randomBytes(32).toString('hex');
        const values = {
            role,
            digest: hash(token),
            expiresAt: new Date(Date.now() + 7 * 86400000),
            state: 'pending' as const,
        };
        const [row] = await a.tx
            .insert(i)
            .values({ ...values, organizationId: a.orgId, email })
            .onConflictDoUpdate({ target: [i.organizationId, i.email], set: values })
            .returning({ id: i.id });
        await record(a, 'Invitation sent', email, role);
        await this.store.send!(
            email,
            'Organization invitation',
            (process.env.APP_URL || 'http://localhost:9777') + '/join#' + token,
            org.name + ' (' + role + ')',
        );
        return row;
    }
    @Delete(':id') async revoke(@Current() a: Actor, @Param('id', ParseUUIDPipe) id: string) {
        requireAdmin(a);
        const [row] = await a.tx
            .update(i)
            .set({ state: 'revoked' })
            .where(and(eq(i.id, id), eq(i.organizationId, a.orgId), eq(i.state, 'pending')))
            .returning({ email: i.email });
        if (!row) throw new NotFoundException();
        await record(a, 'Invitation revoked', row.email);
        return { id };
    }
}

@Controller('api/v1/join')
export class Join {
    constructor(@Inject(Database) private readonly store: Database) {}
    @Post('preview') preview(@Current() a: Member, @Body() body: unknown) {
        return this.review(a, body, false);
    }
    @Post() accept(@Current() a: Member, @Body() body: unknown) {
        return this.review(a, body, true);
    }
    private review(a: Member, body: unknown, accept: boolean) {
        const digest = hash(joinInput.parse(body).token);
        return this.store.client!.db.transaction(async (tx) => {
            const user = await lockUser(tx, a.user.id);
            if (!user.verified) throw new NotFoundException();
            const match = and(
                eq(i.digest, digest),
                eq(i.email, user.email.toLowerCase()),
                eq(i.state, 'pending'),
                gt(i.expiresAt, sql`clock_timestamp()`),
            );
            const [org] = await tx
                .select({ id: o.id, name: o.name })
                .from(o)
                .innerJoin(i, eq(o.id, i.organizationId))
                .where(match)
                .for('update', { of: o });
            if (!org) throw new NotFoundException();
            const [invite] = await tx
                .select({ id: i.id, role: i.role })
                .from(i)
                .where(and(match, eq(i.organizationId, org.id)));
            if (!invite) throw new NotFoundException();
            if (!accept) return { ...org, role: invite.role };
            const added = await tx
                .insert(m)
                .values({ organizationId: org.id, userId: user.id, role: invite.role })
                .onConflictDoNothing()
                .returning({ id: m.userId });
            if (!added.length) throw new ConflictException();
            await tx.update(i).set({ state: 'accepted' }).where(eq(i.id, invite.id));
            await record({ tx, orgId: org.id, user: a.user }, 'Invitation accepted', user.email, invite.role);
            return { id: org.id };
        });
    }
}
