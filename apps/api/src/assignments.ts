import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { schema } from '@rkr/database';
import { z } from 'zod';
import { Current } from './access.js';
import { type Actor, Scoped } from './space.js';
import { check, visible } from './rights.js';
import { membership } from './team.js';

const resource = z.enum(['clients', 'projects']);
const { user: u, memberships: m } = schema;
@Scoped()
@Controller('api/v1/assignments')
export class Assignments {
    @Get(':type')
    list(@Current() a: Actor, @Param('type') type: string) {
        check(a, resource.parse(type), 'assign');
        return a.tx
            .select({ id: u.id, name: u.name })
            .from(m)
            .innerJoin(u, eq(m.userId, u.id))
            .where(eq(m.organizationId, a.orgId))
            .orderBy(asc(u.name), u.id);
    }
    @Put(':type/:id')
    async assign(
        @Current() a: Actor,
        @Param('type') type: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() input: unknown,
    ) {
        const r = resource.parse(type),
            table = schema[r];
        const where = and(visible(a, r, 'assign'), eq(table.id, id));
        const { assigneeId } = z.strictObject({ assigneeId: z.string().min(1).nullable() }).parse(input);
        if (assigneeId) {
            const [person] = await a.tx.select({ id: m.userId }).from(m).where(membership(a.orgId, assigneeId));
            if (!person) throw new NotFoundException();
        }
        const [row] = await a.tx.update(table).set({ assigneeId }).where(where).returning({ id: table.id });
        if (!row) throw new NotFoundException();
        return row;
    }
}
