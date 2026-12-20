import { auth } from '@/services/identity';
import { signinPath } from '@/services/invite';
import { AccountForm, check } from './AccountForm';

export function Verify() {
    return (
        <AccountForm
            title="Verify email"
            inputs={['email']}
            submit="Resend link"
            action={async ({ email }) => {
                check(await auth.sendVerificationEmail({ email, callbackURL: signinPath() }));
                return 'Check your inbox.';
            }}
        >
            <a href={signinPath()}>Back to sign in</a>
        </AccountForm>
    );
}
