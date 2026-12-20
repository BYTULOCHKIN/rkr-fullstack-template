import { integer, uuid, pgTable, text, boolean, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core';
const dates = () => ({
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .defaultNow()
        .notNull()
        .$onUpdate(() => new Date()),
});
export const roles = pgTable('roles', { name: text('name').primaryKey() });
export const user = pgTable('user', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').unique().notNull(),
    emailVerified: boolean('email_verified').default(false).notNull(),
    image: text('image'),
    twoFactorEnabled: boolean('two_factor_enabled').default(false).notNull(),
    role: text('role')
        .default('member')
        .notNull()
        .references(() => roles.name),
    ...dates(),
});
const owner = () =>
    text('user_id')
        .notNull()
        .references(() => user.id, { onDelete: 'cascade' });
export const twoFactor = pgTable(
    'two_factor',
    {
        id: text('id').primaryKey(),
        userId: owner().unique(),
        secret: text('secret').notNull(),
        backupCodes: text('backup_codes').notNull(),
        verified: boolean('verified').default(false).notNull(),
        failedVerificationCount: integer('failed_verification_count').default(0).notNull(),
        lockedUntil: timestamp('locked_until', { withTimezone: true }),
    },
    (t) => [index('two_factor_secret').on(t.secret)],
);
const expiry = () => timestamp('expires_at', { withTimezone: true }).notNull();
export const session = pgTable(
    'session',
    {
        id: text('id').primaryKey(),
        token: text('token').unique().notNull(),
        userId: owner(),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        expiresAt: expiry(),
        ...dates(),
    },
    (t) => [index('session_user').on(t.userId)],
);
export const account = pgTable(
    'account',
    {
        id: text('id').primaryKey(),
        accountId: text('account_id').notNull(),
        providerId: text('provider_id').notNull(),
        userId: owner(),
        password: text('password'),
        accessToken: text('access_token'),
        refreshToken: text('refresh_token'),
        idToken: text('id_token'),
        scope: text('scope'),
        accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
        refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
        ...dates(),
    },
    (t) => [index('account_user').on(t.userId), uniqueIndex('external_identity').on(t.providerId, t.accountId)],
);
export const verification = pgTable(
    'verification',
    {
        id: text('id').primaryKey(),
        identifier: text('identifier').notNull(),
        value: text('value').notNull(),
        expiresAt: expiry(),
        ...dates(),
    },
    (t) => [index('verification_identifier').on(t.identifier)],
);

export const projects = pgTable(
    'projects',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: owner(),
        name: text('name').notNull(),
        description: text('description').notNull().default(''),
        ...dates(),
    },
    (t) => [index('projects_owner_updated').on(t.userId, t.updatedAt, t.id)],
);
