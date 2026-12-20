import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';
import { Private } from './Private';
import { TwoFactor } from './TwoFactor';

export function Security() {
    return (
        <Private title="Security">
            {({ user }, required) => (
                <>
                    <TwoFactor enabled={!!user.twoFactorEnabled} required={required} userId={user.id} />
                    <h2>Change password</h2>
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
