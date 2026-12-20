import { OrganizationSettings } from './organization-settings.js';
import { Invitations, Join } from './invitations.js';
import { Assignments } from './assignments.js';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { Body, Delete, ConflictException, ForbiddenException } from '@nestjs/common';
import { schema } from '@rkr/database';
import { eq, sql } from 'drizzle-orm';
import { Team } from './team.js';
import { Clients } from './clients.js';
import { Organizations, lockUser } from './space.js';
import { Dashboard } from './dashboard.js';
import { Projects } from './projects.js';
import { Admin } from './admin.js';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request, Response, NextFunction } from 'express';
import { Access, Current, Public, type Member } from './access.js';
import { identity, google } from './auth.js';
import { createMailer, type Deliver } from './mail.js';
import { toNodeHandler } from 'better-auth/node';
import { configureHttp } from './http.js';
import { health } from '@rkr/contracts';
import { ApiOkResponse } from '@nestjs/swagger';
import { Query } from '@nestjs/common';
import { Database } from './database.js';
import 'reflect-metadata';
import { Controller, Get, Module, Inject, ServiceUnavailableException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
export const settings = z.object({ PORT: z.coerce.number().int().min(1).max(65535).default(3000) });
@Public()
@Controller('api/health')
class Health {
    constructor(@Inject(Database) private database: Database) {}
    @Get('ready') async ready() {
        try {
            if (!this.database.client) throw Error();
            await this.database.client.pool.query('SELECT 1');
            return { status: 'ok' };
        } catch {
            throw new ServiceUnavailableException('Database unavailable');
        }
    }
    @ApiOkResponse({
        schema: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ok'] } } },
    })
    @Get('live')
    live(@Query() query: unknown) {
        z.strictObject({}).parse(query);
        return health.parse({ status: 'ok' });
    }
}
@Controller('api/v1')
class Profile {
    constructor(@Inject(Database) private store: Database) {}
    @Delete('me') async close(@Current() actor: Member, @Body() data: unknown) {
        z.strictObject({ confirm: z.literal('DELETE') }).parse(data);
        if (Date.now() - actor.session.createdAt.getTime() > 900000) throw new ForbiddenException();
        await this.store.client!.db.transaction(async (tx) => {
            await tx.execute(sql`select pg_advisory_xact_lock(45021)`);
            const admins = await tx
                .select({ id: schema.user.id })
                .from(schema.user)
                .where(eq(schema.user.role, 'admin'));
            if (admins.length === 1 && admins[0].id === actor.user.id) throw new ConflictException();
            await lockUser(tx, actor.user.id);
            const owned = await tx.execute<{ id: string }>(
                sql`select o.id from organizations o join memberships m on o.id=m.organization_id where m.user_id=${actor.user.id} order by o.id for update of o`,
            );
            for (const { id } of owned.rows) {
                const members = await tx
                    .select({ id: schema.memberships.userId })
                    .from(schema.memberships)
                    .where(eq(schema.memberships.organizationId, id));
                if (members.length !== 1) throw new ConflictException();
                await tx.delete(schema.organizations).where(eq(schema.organizations.id, id));
            }
            await tx.delete(schema.user).where(eq(schema.user.id, actor.user.id));
        });
        return { deleted: true };
    }
    @Public() @Get('providers') providers() {
        return { google: !!google(), adminRequires2FA: process.env.ADMIN_REQUIRE_2FA === 'true' };
    }
    @Get('me') me(@Current() member: Member) {
        return { id: member.user.id, name: member.user.name };
    }
}
@Module({
    imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }])],
    controllers: [
        Health,
        Profile,
        Organizations,
        OrganizationSettings,
        Team,
        Invitations,
        Join,
        Assignments,
        Admin,
        Clients,
        Projects,
        Dashboard,
    ],
    providers: [Database, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
class AppModule {}
export async function createApp(send?: Deliver) {
    const app = await NestFactory.create(AppModule, { logger: false });
    if (process.env.TRUST_PROXY === '1') app.getHttpAdapter().getInstance().set('trust proxy', 1);
    configureHttp(app);
    z.enum(['true', 'false']).optional().parse(process.env.ADMIN_REQUIRE_2FA);
    const client = app.get(Database).client;
    const store = app.get(Database);
    if (client) store.send = send ?? createMailer(process.env);
    const auth = client ? identity(client, store.send!) : undefined;
    app.useGlobalGuards(new Access(auth));
    if (auth) {
        app.use('/api/auth/change-email', async (req: Request, res: Response, next: NextFunction) => {
            const data = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
            if (!data || Date.now() - data.session.createdAt.getTime() > 900000)
                return res.status(403).json({ message: 'Sign in again to change your email.' });
            next();
        });
        app.getHttpAdapter().getInstance().all('/api/auth/*splat', toNodeHandler(auth));
    } else if (process.env.NODE_ENV === 'production') throw Error('Missing DATABASE_URL');
    else if (process.env.NODE_ENV !== 'test')
        console.warn('API is in health-only mode. Run npm run setup or use npm run dev:local from the root.');
    app.enableShutdownHooks();
    return app;
}
