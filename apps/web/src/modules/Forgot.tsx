import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';

export function Forgot() {
    return (
        <AccountForm
            title="Recover account"
            description="Enter your email to get a reset link."
            inputs={['email']}
            submit="Send reset link"
            action={async ({ email }) => {
                check(await auth.requestPasswordReset({ email, redirectTo: location.origin + '/reset-password' }));
                return 'If this address is registered, check your inbox.';
            }}
        >
            <a href="/sign-in">Back to sign in</a>
        </AccountForm>
    );
}
