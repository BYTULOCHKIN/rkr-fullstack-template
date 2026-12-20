import { useEffect } from 'react';
import { auth } from '@/services/identity';
import { joining } from '@/services/invite';
import s from './access.module.css';
import { AccountForm, check } from './AccountForm';
import { Challenge } from './Challenge';
import { Google } from './Google';

export function Signin() {
    const params = new URLSearchParams(location.search);
    const dest = params.get('next') || (joining() ? '/join' : '/dashboard');
    const next =
        /^\/(dashboard|join|team|clients|projects|settings|admin)(\/|$|\?)/.test(dest) &&
        new URL(dest, location.origin).origin === location.origin
            ? dest
            : '/dashboard';
    const { data } = auth.useSession();
    useEffect(() => {
        if (data?.user.emailVerified) location.replace(next);
    }, [data, next]);
    if (params.get('twoFactor') === '1') return <Challenge next={next} />;
    return (
        <AccountForm
            title="Welcome back"
            description="Sign in to your account to continue."
            inputs={['email', 'password']}
            submit="Sign in"
            options={
                <div className={s.options}>
                    <label>
                        <input name="remember" type="checkbox" defaultChecked />
                        Remember me
                    </label>
                    <a href="/forgot-password">Forgot password?</a>
                </div>
            }
            onFailure={<a href="/verify-email">Resend verification email</a>}
            action={async ({ email, password, remember }) => {
                const result = await auth.signIn.email({ email, password, rememberMe: remember === 'on' });
                check(result);
                if (result.data && 'twoFactorRedirect' in result.data && result.data.twoFactorRedirect) {
                    location.replace('/sign-in?twoFactor=1&next=' + encodeURIComponent(next));
                    return;
                }
                location.replace(next);
            }}
        >
            {params.has('error') && <p role="alert">This link is no longer valid. Please try again.</p>}
            <Google next={next} />
            <p className={s.footer}>
                Don't have an account?{' '}
                <a href={next === '/join' ? '/sign-up?next=/join' : '/sign-up'}>Create account</a>
            </p>
        </AccountForm>
    );
}
