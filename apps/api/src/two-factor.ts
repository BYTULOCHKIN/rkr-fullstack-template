import { type BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { twoFactor } from 'better-auth/plugins';
import { type connect, schema } from '@rkr/database';
import { and, eq, like, ne } from 'drizzle-orm';
import type { Deliver } from './mail.js';

export function requiresFactor(user: Record<string, unknown>) {
    return process.env.ADMIN_REQUIRE_2FA === 'true' && user.role === 'admin';
}

export function factorPlugins(client: ReturnType<typeof connect>, send: Deliver) {
    // A notification outage must not hide newly issued recovery codes.
    const notify: Deliver = async (to, subject) => {
        try {
            await send(to, subject);
        } catch {
            console.error('Two-factor notification delivery failed');
        }
    };
    const factor = twoFactor({
        issuer: process.env.TOTP_ISSUER || process.env.MAIL_BRAND || 'RKR Studio',
        allowPasswordless: true,
        trustDeviceMaxAge: 30 * 24 * 60 * 60,
        backupCodeOptions: { amount: 10, storeBackupCodes: 'encrypted' },
    });
    // Better Auth 1.7 runs the native sign-in challenge only on credential paths.
    // Reuse its cookie, session and trust handling for both Google entry points.
    const social = (path?: string) => path === '/callback/:id' || path === '/sign-in/social';
    factor.hooks.after.push({
        matcher: (ctx) => social(ctx.path),
        handler: factor.hooks.after[0].handler,
    });
    const policy = {
        id: 'account-security',
        hooks: {
            before: [
                {
                    matcher: (ctx) => ctx.path?.startsWith('/two-factor/') ?? false,
                    handler: createAuthMiddleware(async (ctx) => {
                        if (ctx.path === '/two-factor/get-totp-uri') throw new APIError('FORBIDDEN');
                        if (
                            ![
                                '/two-factor/disable',
                                '/two-factor/enable',
                                '/two-factor/generate-backup-codes',
                            ].includes(ctx.path)
                        )
                            return;
                        const current = await getSessionFromCtx(ctx);
                        if (!current) throw new APIError('UNAUTHORIZED');
                        if (ctx.path === '/two-factor/disable' && requiresFactor(current.user)) {
                            throw new APIError('FORBIDDEN', {
                                message: 'Two-factor authentication is required for administrators.',
                            });
                        }
                        if (Date.now() - current.session.createdAt.getTime() > 900000)
                            throw new APIError('FORBIDDEN', {
                                message: 'Sign in again before changing two-factor settings.',
                            });
                    }),
                },
            ],
            after: [
                {
                    matcher: (ctx) => social(ctx.path) || !!ctx.path?.startsWith('/two-factor/'),
                    handler: createAuthMiddleware(async (ctx) => {
                        const { session, newSession } = ctx.context;
                        const returned = ctx.context.returned;
                        if (!returned || typeof returned !== 'object') return;
                        if (
                            ctx.path === '/callback/:id' &&
                            'twoFactorRedirect' in returned &&
                            returned.twoFactorRedirect
                        ) {
                            throw ctx.redirect('/sign-in?twoFactor=1');
                        }
                        if (!session || returned instanceof Error) return;
                        if (
                            ctx.path === '/two-factor/generate-backup-codes' &&
                            'status' in returned &&
                            returned.status
                        ) {
                            await notify(session.user.email, 'New backup codes generated');
                            return;
                        }
                        if (!newSession || !['/two-factor/verify-totp', '/two-factor/disable'].includes(ctx.path))
                            return;
                        const { user } = newSession;
                        const { session: sessions, verification } = schema;
                        await client.db
                            .delete(sessions)
                            .where(and(eq(sessions.userId, user.id), ne(sessions.id, newSession.session.id)));
                        await client.db
                            .delete(verification)
                            .where(
                                and(eq(verification.value, user.id), like(verification.identifier, 'trust-device-%')),
                            );
                        await notify(
                            user.email,
                            ctx.path === '/two-factor/disable'
                                ? 'Two-factor authentication disabled'
                                : 'Two-factor authentication enabled',
                        );
                    }),
                },
            ],
        },
    } satisfies BetterAuthPlugin;
    return [factor, policy] as const;
}
