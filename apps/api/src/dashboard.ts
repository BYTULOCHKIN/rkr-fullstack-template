import { visible } from './rights.js';
import { Controller, Get, Query } from '@nestjs/common';
import { dashboard, dashboardQuery } from '@rkr/contracts';
import { schema } from '@rkr/database';
import { sql } from 'drizzle-orm';
import { Scoped, type Actor } from './space.js';
import { Current } from './access.js';

@Scoped()
@Controller('api/v1/dashboard')
export class Dashboard {
    @Get()
    async summary(@Current() actor: Actor, @Query() query: unknown) {
        const { days } = dashboardQuery.parse(query);
        const owner = actor.user.id;
        const result = await actor.tx.execute(sql`
            WITH bounds AS (
                SELECT (now() AT TIME ZONE 'UTC')::date AS today, ${Number(days)}::int AS days
            ), owned AS (
                SELECT (created_at AT TIME ZONE 'UTC')::date AS created,
                       (updated_at AT TIME ZONE 'UTC')::date AS active,
                       updated_at > created_at AS edited
                FROM ${schema.projects}
                WHERE ${visible(actor, 'projects')}
            ), daily_totals AS (
                SELECT created, count(*)::int AS amount
                FROM owned CROSS JOIN bounds WHERE created > today - days GROUP BY created
            )
            SELECT count(*)::int AS total,
                   (count(*) FILTER (WHERE created > today - days))::int AS created,
                   (count(*) FILTER (WHERE edited AND active > today - days))::int AS edited,
                   (SELECT count(*)::int FROM ${schema.session} WHERE user_id = ${owner} AND expires_at > now()) AS sessions,
                   json_build_object(
                       'week', count(*) FILTER (WHERE active > today - 7),
                       'month', count(*) FILTER (WHERE active <= today - 7 AND active > today - 30),
                       'older', count(*) FILTER (WHERE active <= today - 30)
                   ) AS activity,
                   (SELECT json_agg(json_build_object('date', b.today - n, 'count', coalesce(t.amount, 0)) ORDER BY n DESC)
                    FROM bounds b CROSS JOIN LATERAL generate_series(0, b.days - 1) g(n)
                    LEFT JOIN daily_totals t ON t.created = b.today - n) AS daily
            FROM owned CROSS JOIN bounds
        `);
        return dashboard.parse(result.rows[0]);
    }
}
