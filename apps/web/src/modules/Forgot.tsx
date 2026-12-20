import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';

export function Forgot() {
    return (
        <AccountForm
            title="Recover account"
            inputs={['email']}
            submit="Send reset link"
            action={async ({ email }) => {
                check(await auth.requestPasswordReset({ email, redirectTo: location.origin + '/reset-password' }));
                return 'If this address is registered, check your inbox.';
            }}
        />
    );
}
