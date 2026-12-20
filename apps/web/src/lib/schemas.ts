import { z } from 'zod';

export const envSchema = z.object({
    VITE_API_URL: z
        .union([
            z.httpUrl().pipe(
                z.string().refine((value) => {
                    const url = new URL(value);
                    return !url.username && !url.password && !url.search && !url.hash;
                })
            ),
            z.string().regex(/^\/(?!\/)[^\\?#\s]*$/),
            z.literal(''),
        ])
        .optional()
        .transform((value) => value || '/api/'),
    VITE_BASE: z
        .string()
        .regex(/^\/(?:[a-zA-Z0-9._-]+\/)*$/)
        .optional(),
    VITE_APP_NAME: z.string().trim().min(1).default('RKR Studio'),
});
export type EnvSchema = z.output<typeof envSchema>;
