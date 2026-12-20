import { auth } from '@/services/identity';
import { signinPath } from '@/services/invite';
import { AccountForm, check } from './AccountForm';

export function Signup() {
    return (
        <AccountForm
            title="Create account"
            description="Set up your workspace."
            inputs={['name', 'email', 'newPassword']}
            submit="Sign up"
            action={async ({ name, email, newPassword }) => {
                check(await auth.signUp.email({ name, email, password: newPassword, callbackURL: signinPath() }));
                return 'Check your email for a verification link.';
            }}
        >
            <a href={signinPath()}>Already registered? Sign in</a>
            <a href="/verify-email">Resend verification email</a>
        </AccountForm>
    );
}
