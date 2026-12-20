import { Delete } from '@nestjs/common';
import { Param, NotFoundException, Patch, ParseUUIDPipe } from '@nestjs/common';
import { Query } from '@nestjs/common';
import { filters } from '@rkr/contracts';
import { and, asc, sql } from 'drizzle-orm';
import { Body, Controller, Get, Post, Inject } from '@nestjs/common';
import { ApiBody } from '@nestjs/swagger';
import { Current, type Member } from './access.js';
import { Database } from './database.js';
import { projectInput } from '@rkr/contracts';
import { schema } from '@rkr/database';
import { eq, desc } from 'drizzle-orm';
const table = schema.projects;
const fields = { id: table.id, name: table.name, description: table.description, updatedAt: table.updatedAt };
@Controller('api/v1/projects')
export class Projects {
    constructor(@Inject(Database) private database: Database) {}
    private get db() {
        return this.database.client!.db;
    }
    @Get() list(@Current() actor: Member, @Query() query: unknown) {
        const { q, sort, page } = filters.parse(query);
        return this.db
            .select(fields)
            .from(table)
            .where(and(eq(table.userId, actor.user.id), sql`strpos(lower(${table.name}),lower(${q})) > 0`))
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
    async create(@Current() actor: Member, @Body() body: unknown) {
        const [row] = await this.db
            .insert(table)
            .values({ ...projectInput.parse(body), userId: actor.user.id })
            .returning(fields);
        return row;
    }
    private owned(actor: Member, id: string) {
        return and(eq(table.id, id), eq(table.userId, actor.user.id));
    }
    @Get(':id') async detail(@Current() actor: Member, @Param('id', ParseUUIDPipe) id: string) {
        const [row] = await this.db.select(fields).from(table).where(this.owned(actor, id));
        if (!row) throw new NotFoundException();
        return row;
    }
    @Patch(':id') async update(
        @Current() actor: Member,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() input: unknown,
    ) {
        const [row] = await this.db
            .update(table)
            .set(projectInput.parse(input))
            .where(this.owned(actor, id))
            .returning(fields);
        if (!row) throw new NotFoundException();
        return row;
    }
    @Delete(':id') async remove(@Current() actor: Member, @Param('id', ParseUUIDPipe) id: string) {
        const [row] = await this.db.delete(table).where(this.owned(actor, id)).returning(fields);
        if (!row) throw new NotFoundException();
        return row;
    }
}
