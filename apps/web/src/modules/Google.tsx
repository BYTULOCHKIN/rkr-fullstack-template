import { toast } from 'sonner';
import { auth, useProviders } from '@/services/identity';
import { Button } from '@/components/Button/Button';

export function Google({ next = '/dashboard' }: { next?: string }) {
    const providers = useProviders();
    if (!providers.data?.google) return null;
    return (
        <Button
            variant="secondary"
            onClick={async () => {
                try {
                    const r = await auth.signIn.social({
                        provider: 'google',
                        callbackURL: next,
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
