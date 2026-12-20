import { Patch, Param, Body, NotFoundException, ConflictException } from '@nestjs/common';
import { z } from 'zod';
import { and, eq, sql } from 'drizzle-orm';
import { Controller, Get, Inject, ForbiddenException } from '@nestjs/common';
import { Current, type Member } from './access.js';
import { Database } from './database.js';
import { schema } from '@rkr/database';
import { asc } from 'drizzle-orm';
@Controller('api/v1/admin/users')
export class Admin {
    constructor(@Inject(Database) private database: Database) {}
    @Get() async list(@Current() actor: Member) {
        if (actor.user.role !== 'admin') throw new ForbiddenException();
        const { id, name, email, role } = schema.user;
        return this.database.client!.db.select({ id, name, email, role }).from(schema.user).orderBy(asc(email));
    }
    @Patch(':id') async role(@Current() actor: Member, @Param('id') target: string, @Body() input: unknown) {
        const { role } = z.strictObject({ role: z.enum(['admin', 'member']) }).parse(input);
        return this.database.client!.db.transaction(async (tx) => {
            await tx.execute(sql`select pg_advisory_xact_lock(45021)`);
            const users = schema.user;
            const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, 'admin'));
            if (!admins.some((a) => a.id === actor.user.id)) throw new ForbiddenException();
            if (role === 'member' && admins.length === 1 && admins[0].id === target) throw new ConflictException();
            const [row] = await tx
                .update(users)
                .set({ role })
                .where(and(eq(users.id, target), role === 'admin' ? eq(users.emailVerified, true) : undefined))
                .returning({ id: users.id, role: users.role });
            if (!row) throw new NotFoundException();
            return row;
        });
    }
}
