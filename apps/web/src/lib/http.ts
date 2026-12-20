import type { Options } from 'ky';
import type { z } from 'zod';
import { env } from '@/app/env';
import ky from 'ky';

export const http = ky.create({ retry: 0, timeout: 15000 });
export function endpoint(path: string) {
    const base = new URL(env.VITE_API_URL.replace(/\/*$/, '/'), location.origin);
    const url = new URL(path, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) throw new Error('Invalid API path');
    return url;
}
export async function request<T>(path: string, schema: z.ZodType<T>, options: Options = {}) {
    return schema.parse(await http(endpoint(path), options).json());
}
