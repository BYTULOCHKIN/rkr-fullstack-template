import {
    customType,
    primaryKey,
    foreignKey,
    jsonb,
    integer,
    uuid,
    pgTable,
    text,
    boolean,
    timestamp,
    index,
    uniqueIndex,
} from 'drizzle-orm/pg-core';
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

export const organizations = pgTable('organizations', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    policy: jsonb('policy').notNull().default({}),
    ...dates(),
});
const organizationId = () =>
    uuid('organization_id')
        .notNull()
        .references(() => organizations.id, { onDelete: 'cascade' });
export const memberships = pgTable(
    'memberships',
    {
        organizationId: organizationId(),
        metadata: jsonb('metadata').notNull().default([]),
        userId: text('user_id')
            .notNull()
            .references(() => user.id, { onDelete: 'restrict' }),
        role: text('role', { enum: ['admin', 'member'] })
            .notNull()
            .references(() => roles.name),
        ...dates(),
    },
    (t) => [primaryKey({ columns: [t.organizationId, t.userId] }), index('membership_user').on(t.userId)],
);
const recordOwner = () => ({
    organizationId: organizationId(),
    userId: text('user_id'),
    assigneeId: text('assignee_id'),
});

export const projects = pgTable(
    'projects',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        ...recordOwner(),
        name: text('name').notNull(),
        description: text('description').notNull().default(''),
        ...dates(),
    },
    (t) => [
        index('projects_owner_updated').on(t.organizationId, t.userId, t.updatedAt, t.id),
        index('projects_assigned').on(t.organizationId, t.assigneeId),
        foreignKey({
            columns: [t.organizationId, t.userId],
            foreignColumns: [memberships.organizationId, memberships.userId],
        }),
        foreignKey({
            columns: [t.organizationId, t.assigneeId],
            foreignColumns: [memberships.organizationId, memberships.userId],
        }),
    ],
);

export const clients = pgTable(
    'clients',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        ...recordOwner(),
        name: text('name').notNull(),
        company: text('company').notNull().default(''),
        email: text('email').notNull().default(''),
        phone: text('phone').notNull().default(''),
        ...dates(),
    },
    (t) => [
        index('clients_owner_updated').on(t.organizationId, t.userId, t.updatedAt, t.id),
        index('clients_assigned').on(t.organizationId, t.assigneeId),
        foreignKey({
            columns: [t.organizationId, t.userId],
            foreignColumns: [memberships.organizationId, memberships.userId],
        }),
        foreignKey({
            columns: [t.organizationId, t.assigneeId],
            foreignColumns: [memberships.organizationId, memberships.userId],
        }),
    ],
);

export const events = pgTable(
    'organization_events',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        organizationId: organizationId(),
        actor: text('actor').notNull(),
        action: text('action').notNull(),
        target: text('target').notNull(),
        changes: text('changes').notNull().default(''),
        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [index('events_by_space').on(t.organizationId, t.createdAt, t.id)],
);
export const invitations = pgTable(
    'invitations',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        organizationId: organizationId(),
        email: text('email').notNull(),
        role: text('role', { enum: ['admin', 'member'] })
            .notNull()
            .references(() => roles.name),
        digest: text('digest').unique().notNull(),
        state: text('state', { enum: ['pending', 'revoked', 'accepted'] })
            .default('pending')
            .notNull(),
        expiresAt: expiry(),
        ...dates(),
    },
    (t) => [uniqueIndex('invite_recipient').on(t.organizationId, t.email)],
);

const bytes = customType<{ data: Buffer }>({ dataType: () => 'bytea' });
export const organizationAvatars = pgTable('organization_avatars', {
    organizationId: organizationId().primaryKey(),
    version: uuid('version').notNull().defaultRandom(),
    image: bytes('image').notNull(),
    still: bytes('still'),
});
