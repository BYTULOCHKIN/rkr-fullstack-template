import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { request } from '@/lib/http';
import { auth } from '@/services/identity';
import { Button } from '@/components/Button/Button';

export function Google() {
    const providers = useQuery({
        queryKey: ['providers'],
        queryFn: ({ signal }) => request('v1/providers', z.object({ google: z.boolean() }), { signal }),
        throwOnError: false,
    });
    if (!providers.data?.google) return null;
    return (
        <Button
            variant="secondary"
            onClick={async () => {
                try {
                    const r = await auth.signIn.social({
                        provider: 'google',
                        callbackURL: '/dashboard',
                        errorCallbackURL: '/sign-in?error=oauth',
                    });
                    if (r.error) throw Error();
                } catch {
                    toast.error('Google sign-in unavailable.');
                }
            }}
        >
            Continue with Google
        </Button>
    );
}
