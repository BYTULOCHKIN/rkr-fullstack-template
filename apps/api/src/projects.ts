import { visible, creation } from './rights.js';
import { Delete } from '@nestjs/common';
import { Param, NotFoundException, Patch, ParseUUIDPipe } from '@nestjs/common';
import { Query } from '@nestjs/common';
import { filters } from '@rkr/contracts';
import { and, asc, sql } from 'drizzle-orm';
import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBody } from '@nestjs/swagger';
import { Scoped, type Actor } from './space.js';
import { Current } from './access.js';

import { projectInput } from '@rkr/contracts';
import { schema } from '@rkr/database';
import { eq, desc } from 'drizzle-orm';
const table = schema.projects;
const fields = {
    assigneeId: table.assigneeId,
    assigneeName: sql<string | null>`(select name from "user" where id = ${table.assigneeId})`,
    id: table.id,
    name: table.name,
    description: table.description,
    updatedAt: table.updatedAt,
};
@Scoped()
@Controller('api/v1/projects')
export class Projects {
    @Get() list(@Current() actor: Actor, @Query() query: unknown) {
        const { q, sort, page } = filters.parse(query);
        return actor.tx
            .select(fields)
            .from(table)
            .where(and(visible(actor, 'projects'), sql`strpos(lower(${table.name}),lower(${q})) > 0`))
            .orderBy(sort === 'recent' ? desc(table.updatedAt) : asc(table.name), table.id)
            .limit(10)
            .offset((page - 1) * 10);
    }
    @ApiBody({
        schema: {
            type: 'object',
            required: ['name'],
            properties: {
                name: { type: 'string', minLength: 3, maxLength: 100 },
                description: { type: 'string', maxLength: 500 },
            },
        },
    })
    @Post()
    async create(@Current() actor: Actor, @Body() body: unknown) {
        const [row] = await actor.tx
            .insert(table)
            .values({ ...projectInput.parse(body), ...creation(actor, 'projects') })
            .returning(fields);
        return row;
    }

    @Get(':id') async detail(@Current() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
        const [row] = await actor.tx
            .select(fields)
            .from(table)
            .where(and(eq(table.id, id), visible(actor, 'projects')));
        if (!row) throw new NotFoundException();
        return row;
    }
    @Patch(':id') async update(
        @Current() actor: Actor,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() input: unknown,
    ) {
        const [row] = await actor.tx
            .update(table)
            .set(projectInput.parse(input))
            .where(and(eq(table.id, id), visible(actor, 'projects', 'update')))
            .returning(fields);
        if (!row) throw new NotFoundException();
        return row;
    }
    @Delete(':id') async remove(@Current() actor: Actor, @Param('id', ParseUUIDPipe) id: string) {
        const [row] = await actor.tx
            .delete(table)
            .where(and(eq(table.id, id), visible(actor, 'projects', 'delete')))
            .returning(fields);
        if (!row) throw new NotFoundException();
        return row;
    }
}
