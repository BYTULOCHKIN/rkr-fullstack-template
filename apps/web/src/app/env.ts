import { envSchema } from '@/lib/schemas';

export const env = envSchema.parse(import.meta.env);
