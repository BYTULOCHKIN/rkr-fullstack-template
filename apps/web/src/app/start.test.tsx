import { renderWithProviders } from '@/test/render';
import { expect, it } from 'vitest';
import { envSchema } from '@/lib/schemas';
import Home from '@/modules/Home';

it('starts without an API', () => {
    expect(envSchema.parse({ VITE_API_URL: '/api/' }).VITE_API_URL).toBe('/api/');
    expect(envSchema.parse({}).VITE_API_URL).toBe('/api/');
    expect(renderWithProviders(<Home />).getByRole('main')).toBeTruthy();
});
it('rejects malformed settings', () => {
    for (const value of ['abc', '//example.com', 'javascript:foo', 'https://user:password@example.org'])
        expect(() => envSchema.parse({ VITE_API_URL: value })).toThrow();
});
