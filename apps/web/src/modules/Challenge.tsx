import { useState } from 'react';
import { auth } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import s from './access.module.css';
import { AccessLayout } from './AccessLayout';

export function Challenge({ next }: { next: string }) {
    const [backup, setBackup] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    return (
        <AccessLayout
            title="Two-factor authentication"
            description={
                backup
                    ? 'Enter one of your unused backup codes.'
                    : 'Enter the six-digit code from your authenticator app.'
            }
        >
            <form
                onSubmit={async (e) => {
                    e.preventDefault();
                    if (busy) return;
                    setBusy(true);
                    setError('');
                    const values = new FormData(e.currentTarget);
                    const body = { code: String(values.get('code')).trim(), trustDevice: values.has('trust') };
                    try {
                        const result = backup
                            ? await auth.twoFactor.verifyBackupCode(body)
                            : await auth.twoFactor.verifyTotp(body);
                        if (result.error) {
                            if (result.error.status === 429) setError('Too many attempts. Wait before trying again.');
                            else if (result.error.code === 'INVALID_TWO_FACTOR_COOKIE')
                                setError('Your sign-in request expired. Start again.');
                            else setError('Could not verify this code. Check it or sign in again.');
                            return;
                        }
                        location.replace(next);
                    } catch {
                        setError('Could not connect. Try again.');
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                <label key={String(backup)}>
                    {backup ? 'Backup code' : 'Authenticator code'}
                    <input
                        name="code"
                        inputMode={backup ? 'text' : 'numeric'}
                        autoComplete="one-time-code"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        maxLength={backup ? 32 : 6}
                        pattern={backup ? undefined : '[0-9]{6}'}
                        placeholder={backup ? 'xxxxx-xxxxx' : '000000'}
                    />
                </label>
                <div className={s.options}>
                    <label>
                        <input name="trust" type="checkbox" />
                        Trust this device for 30 days
                    </label>
                </div>
                {error && <p role="alert">{error}</p>}
                <Button type="submit" loading={busy}>
                    Verify and sign in
                </Button>
                <Button
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                        setBackup(!backup);
                        setError('');
                    }}
                >
                    {backup ? 'Use authenticator app' : 'Use a backup code'}
                </Button>
            </form>
            <a href="/sign-in">Back to sign in</a>
        </AccessLayout>
    );
}
