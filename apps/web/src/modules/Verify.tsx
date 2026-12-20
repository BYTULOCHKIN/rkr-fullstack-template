import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';

export function Verify() {
    return (
        <AccountForm
            title="Verify email"
            inputs={['email']}
            submit="Resend link"
            action={async ({ email }) => {
                check(await auth.sendVerificationEmail({ email, callbackURL: '/sign-in' }));
                return 'Check your inbox.';
            }}
        >
            <a href="/sign-in">Back to sign in</a>
        </AccountForm>
    );
}
