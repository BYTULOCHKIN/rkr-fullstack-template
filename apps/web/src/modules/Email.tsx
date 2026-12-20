import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';
import { Private } from './Private';

export function Email() {
    return (
        <Private title="Change email">
            {() => (
                <>
                    <p>Confirm the request at your current address, then verify the new address.</p>
                    <AccountForm
                        embedded
                        title="Change email"
                        inputs={['email']}
                        submit="Send confirmation"
                        action={async ({ email }) => {
                            check(await auth.changeEmail({ newEmail: email, callbackURL: '/settings/profile' }));
                            return 'Check your current inbox.';
                        }}
                    />
                </>
            )}
        </Private>
    );
}
