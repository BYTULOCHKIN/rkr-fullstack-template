import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';
import { Private } from './Private';

export function Security() {
    return (
        <Private title="Security">
            {() => (
                <>
                    <AccountForm
                        embedded
                        title="Change password"
                        inputs={['password', 'newPassword']}
                        submit="Change password"
                        action={async ({ password, newPassword }) => {
                            check(
                                await auth.changePassword({
                                    currentPassword: password,
                                    newPassword,
                                    revokeOtherSessions: true,
                                })
                            );
                            return 'Password updated. Other sessions ended.';
                        }}
                    />
                    <a href="/settings/close">Delete account</a>
                </>
            )}
        </Private>
    );
}
