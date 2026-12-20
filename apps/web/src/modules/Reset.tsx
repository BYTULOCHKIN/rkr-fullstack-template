import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';

export function Reset() {
    const token = new URLSearchParams(location.search).get('token');
    return (
        <AccountForm
            title="Reset password"
            inputs={['newPassword']}
            submit="Save password"
            action={async ({ newPassword }) => {
                if (!token) throw Error('Request another link.');
                check(await auth.resetPassword({ token, newPassword }));
                location.replace('/sign-in');
            }}
        >
            <a href="/forgot-password">Request another link</a>
        </AccountForm>
    );
}
