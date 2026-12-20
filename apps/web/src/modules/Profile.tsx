import { auth } from '@/services/identity';
import { AccountForm, check } from './AccountForm';
import { Private } from './Private';

export function Profile() {
    return (
        <Private title="Profile">
            {({ user }) => (
                <>
                    <p>{user.email}</p>
                    <AccountForm
                        embedded
                        title="Profile"
                        defaults={{ name: user.name }}
                        inputs={['name']}
                        submit="Save profile"
                        action={async ({ name }) => {
                            if (!name.trim()) throw Error('Enter a name.');
                            check(await auth.updateUser({ name: name.trim() }));
                            return 'Profile updated.';
                        }}
                    />
                    <a href="/settings/email">Change email</a>
                    <a href="/settings/appearance">Appearance</a>
                </>
            )}
        </Private>
    );
}
