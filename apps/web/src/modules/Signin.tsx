import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';
import { Google } from './Google';

export function Signin() {
    const params = new URLSearchParams(location.search);
    const dest = params.get('next') || '/dashboard';
    return (
        <AccountForm
            title="Sign in"
            inputs={['email', 'password']}
            submit="Sign in"
            action={async ({ email, password }) => {
                check(await auth.signIn.email({ email, password }));
                location.replace(
                    /^\/(dashboard|projects|settings|admin)(\/|$|\?)/.test(dest) &&
                        new URL(dest, location.origin).origin === location.origin
                        ? dest
                        : '/dashboard'
                );
            }}
        >
            {params.has('error') && <p role="alert">This link is no longer valid. Please try again.</p>}
            <Google />
            <a href="/verify-email">Resend verification email</a>
            <a href="/forgot-password">Forgot password?</a>
            <a href="/sign-up">Create account</a>
        </AccountForm>
    );
}
