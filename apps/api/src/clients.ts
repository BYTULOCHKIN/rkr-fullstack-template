import { visible, creation } from './rights.js';
import {
    Body,
    Controller,
    Delete,
    Get,
    NotFoundException,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
    Query,
} from '@nestjs/common';
import { clientFilters, clientInput } from '@rkr/contracts';
import { schema } from '@rkr/database';
import { and, desc, eq, sql } from 'drizzle-orm';
import { Scoped, type Actor } from './space.js';
import { Current } from './access.js';

const table = schema.clients;
const fields = {
    assigneeId: table.assigneeId,
    assigneeName: sql<string | null>`(select name from "user" where id = ${table.assigneeId})`,
    id: table.id,
    name: table.name,
    company: table.company,
    email: table.email,
    phone: table.phone,
};
const pageSize = 10;

@Scoped()
@Controller('api/v1/clients')
export class Clients {
    @Get()
    async list(@Current() actor: Actor, @Query() query: unknown) {
        const { q, page } = clientFilters.parse(query);
        const match = q
            ? sql`strpos(lower(concat_ws(' ',${table.name},${table.company},${table.email},${table.phone})),lower(${q})) > 0`
            : undefined;
        const rows = await actor.tx
            .select(fields)
            .from(table)
            .where(and(visible(actor, 'clients'), match))
            .orderBy(desc(table.updatedAt), table.id)
            .limit(pageSize + 1)
            .offset((page - 1) * pageSize);
        return { items: rows.slice(0, pageSize), hasMore: rows.length > pageSize };
    }

    @Post()
    async create(@Current() actor: Actor, @Body() body: unknown) {
        const [row] = await actor.tx
            .insert(table)
            .values({ ...clientInput.parse(body), ...creation(actor, 'clients') })
            .returning(fields);
        return row;
    }

    @Put(':id')
    async replace(@Current() actor: Actor, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
        const [row] = await actor.tx
            .update(table)
            .set(clientInput.parse(body))
            .where(and(eq(table.id, id), visible(actor, 'clients', 'update')))
            .returning(fields);
        if (!row) throw new NotFoundException();
        return row;
    }

    @Delete(':id')
    async remove(@Current() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
        const [row] = await actor.tx
            .delete(table)
            .where(and(eq(table.id, id), visible(actor, 'clients', 'delete')))
            .returning(fields);
        if (!row) throw new NotFoundException();
        return row;
    }
}
