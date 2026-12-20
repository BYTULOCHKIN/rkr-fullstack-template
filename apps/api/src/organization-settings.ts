import { randomUUID } from 'node:crypto';
import {
    Body,
    Controller,
    Delete,
    Get,
    Header,
    NotFoundException,
    Param,
    ParseUUIDPipe,
    Put,
    Query,
    StreamableFile,
    UnprocessableEntityException,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { and, asc, eq, sql } from 'drizzle-orm';
import { schema } from '@rkr/database';
import { avatarLimit, confirmOrganization } from '@rkr/contracts';
import { Current } from './access.js';
import { type Actor, Scoped, requireAdmin } from './space.js';
import { membership, record, requireAnotherAdmin } from './team.js';
import { encodeAvatar } from './avatar.js';

const { organizations: o, organizationAvatars: photos, memberships: m, user: u } = schema;
@Scoped()
@Controller('api/v1/organizations/:organizationId')
export class OrganizationSettings {
    @Get('members')
    members(@Current() actor: Actor) {
        return actor.tx
            .select({ id: u.id, name: u.name, role: m.role })
            .from(m)
            .innerJoin(u, eq(u.id, m.userId))
            .where(eq(m.organizationId, actor.orgId))
            .orderBy(asc(u.name), u.id);
    }

    @Get('avatar/:version')
    @Header('Cache-Control', 'private, no-store')
    async image(
        @Current() actor: Actor,
        @Param('version', ParseUUIDPipe) version: string,
        @Query('still') still?: string,
    ) {
        const [row] = await actor.tx
            .select({ image: still === '1' ? sql<Buffer>`coalesce(${photos.still},${photos.image})` : photos.image })
            .from(photos)
            .where(and(eq(photos.organizationId, actor.orgId), eq(photos.version, version)));
        if (!row) throw new NotFoundException();
        return new StreamableFile(row.image, { type: 'image/webp', length: row.image.length });
    }

    @Put('avatar')
    @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: avatarLimit, files: 1, fields: 0 } }))
    async upload(@Current() actor: Actor, @UploadedFile() file?: { buffer: Buffer }) {
        requireAdmin(actor);
        if (!file?.buffer.length) throw new UnprocessableEntityException();
        const values = { ...(await encodeAvatar(file.buffer)), version: randomUUID() };
        await actor.tx
            .insert(photos)
            .values({ ...values, organizationId: actor.orgId })
            .onConflictDoUpdate({ target: photos.organizationId, set: values });
        await record(actor, 'Avatar updated', actor.orgId);
        return { avatar: values.version };
    }

    @Delete('avatar')
    async clear(@Current() actor: Actor) {
        requireAdmin(actor);
        const removed = await actor.tx
            .delete(photos)
            .where(eq(photos.organizationId, actor.orgId))
            .returning({ id: photos.organizationId });
        if (removed.length) await record(actor, 'Avatar removed', actor.orgId);
        return { avatar: null };
    }

    @Delete('membership')
    async leave(@Current() actor: Actor) {
        if (actor.role === 'admin') await requireAnotherAdmin(actor);
        // Retain the records and any other assignees. Leaving is not a CRM edit.
        for (const table of [schema.clients, schema.projects]) {
            const org = eq(table.organizationId, actor.orgId);
            await actor.tx
                .update(table)
                .set({ assigneeId: null, updatedAt: table.updatedAt })
                .where(and(org, eq(table.assigneeId, actor.user.id)));
            await actor.tx
                .update(table)
                .set({ userId: null, updatedAt: table.updatedAt })
                .where(and(org, eq(table.userId, actor.user.id)));
        }
        await actor.tx.delete(m).where(membership(actor.orgId, actor.user.id));
        await record(actor, 'Member left', actor.user.email);
        return { id: actor.orgId };
    }

    @Delete()
    async destroy(@Current() actor: Actor, @Body() input: unknown) {
        requireAdmin(actor);
        const { confirm } = confirmOrganization.parse(input);
        const [removed] = await actor.tx
            .delete(o)
            .where(and(eq(o.id, actor.orgId), eq(o.name, confirm)))
            .returning({ id: o.id });
        if (!removed) throw new UnprocessableEntityException();
        return removed;
    }
}
