import { factorPlugins } from './two-factor.js';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { schema, type connect } from '@rkr/database';
import { z } from 'zod';
import type { Deliver } from './mail.js';
export function google() {
    const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
    return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}
export function identity(client: ReturnType<typeof connect>, send: Deliver) {
    const baseURL = z
        .url({ protocol: /^https?$/ })
        .refine((v) => new URL(v).origin === v)
        .parse(process.env.APP_URL || 'http://localhost:9777');
    if (process.env.NODE_ENV === 'production' && !baseURL.startsWith('https://')) throw Error('APP_URL must use HTTPS');
    const secret = process.env.BETTER_AUTH_SECRET;
    if (!secret || secret.length < 32) throw Error('Set BETTER_AUTH_SECRET (32+ characters)');
    return betterAuth({
        baseURL,
        plugins: [...factorPlugins(client, send)],
        socialProviders: { google: google() },
        secret,
        session: { freshAge: 900 },
        user: {
            additionalFields: { role: { type: 'string', input: false, defaultValue: 'member' } },
            changeEmail: {
                enabled: true,
                sendChangeEmailConfirmation: async ({ user, url }) => send(user.email, 'Confirm email change', url),
            },
        },
        databaseHooks: {
            account: {
                update: {
                    after: async (row) => {
                        if (row.password) {
                            const u = await client.db.query.user.findFirst({
                                where: (u, { eq }) => eq(u.id, row.userId),
                            });
                            if (u) await send(u.email, 'Your password changed');
                        }
                    },
                },
            },
        },
        trustedOrigins: [baseURL],
        database: drizzleAdapter(client.db, { provider: 'pg', schema }),
        emailAndPassword: {
            enabled: true,
            requireEmailVerification: true,
            minPasswordLength: 10,
            maxPasswordLength: 128,
            revokeSessionsOnPasswordReset: true,
            sendResetPassword: async ({ user, url }) => send(user.email, 'Reset your password', url),
        },
        emailVerification: {
            sendOnSignUp: true,
            sendVerificationEmail: async ({ user, url }) => send(user.email, 'Verify your email', url),
        },
        rateLimit: {
            enabled: true,
            // The test browsers share one loopback IP while verifying multiple accounts.
            ...(process.env.NODE_ENV === 'test'
                ? {
                      customRules: {
                          '/sign-in/email': { window: 60, max: 12 },
                          '/get-session': { window: 60, max: 300 },
                          '/sign-up/email': { window: 60, max: 12 },
                      },
                  }
                : {}),
            window: 60,
            max: 100,
        },
        advanced: { useSecureCookies: baseURL.startsWith('https:') },
    });
}
export type Identity = ReturnType<typeof identity>;
