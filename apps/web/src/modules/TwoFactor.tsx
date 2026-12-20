import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { auth } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import { check } from './AccountForm';
import { PasswordField } from './PasswordField';
import s from './twoFactor.module.css';

type Step =
    | { action: 'idle' | 'enable' | 'disable' | 'replace' }
    | { action: 'scan'; uri: string; codes: string[] }
    | { action: 'save'; codes: string[] };
const actions = {
    enable: 'Set up authenticator',
    disable: 'Disable two-factor authentication',
    replace: 'Replace backup codes',
};

export function TwoFactor({ enabled, required, userId }: { enabled: boolean; required: boolean; userId: string }) {
    const [step, setStep] = useState<Step>({ action: 'idle' });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const heading = useRef<HTMLHeadingElement>(null);
    const accounts = useQuery({
        queryKey: ['credential', userId],
        queryFn: async () => {
            const r = await auth.listAccounts();
            check(r);
            return !!r.data?.some((account) => account.providerId === 'credential');
        },
        enabled: step.action === 'enable' || step.action === 'disable' || step.action === 'replace',
        throwOnError: false,
    });
    const change = (value: Step) => {
        setStep(value);
        setMessage('');
        setError('');
    };
    useEffect(() => {
        if (step.action !== 'idle') heading.current?.focus();
    }, [step.action]);
    const finish = (notice: string) => {
        change({ action: 'idle' });
        setMessage(notice);
        heading.current?.focus();
    };
    const submit = async (values: FormData) => {
        setBusy(true);
        setError('');
        const password = String(values.get('factorPassword') ?? '');
        try {
            if (step.action === 'enable') {
                const result = await auth.twoFactor.enable({ password });
                check(result);
                if (result.data?.method !== 'totp') throw Error('Could not start setup. Try again.');
                change({ action: 'scan', uri: result.data.totpURI, codes: result.data.backupCodes });
            } else if (step.action === 'scan') {
                check(await auth.twoFactor.verifyTotp({ code: String(values.get('code')).trim() }));
                change({ action: 'save', codes: step.codes });
            } else if (step.action === 'replace') {
                const result = await auth.twoFactor.generateBackupCodes({ password });
                check(result);
                if (!result.data) throw Error('Could not generate codes.');
                change({ action: 'save', codes: result.data.backupCodes });
            } else if (step.action === 'disable') {
                check(await auth.twoFactor.disable({ password }));
                finish('Two-factor authentication disabled.');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not update security settings. Try again.');
        } finally {
            setBusy(false);
        }
    };
    return (
        <section className={s.section} aria-labelledby="two-factor-title">
            <h2 id="two-factor-title" ref={heading} tabIndex={-1}>
                Two-factor authentication
            </h2>
            {required && <p>Administrators must use two-factor authentication.</p>}
            {step.action === 'idle' ? (
                <>
                    <p>{enabled ? 'On · Authenticator app' : 'Off · Add a six-digit code to protect your account.'}</p>
                    <div className={s.buttons}>
                        {enabled ? (
                            <>
                                <Button variant="secondary" onClick={() => change({ action: 'replace' })}>
                                    {actions.replace}
                                </Button>
                                {!required && (
                                    <Button variant="ghost" onClick={() => change({ action: 'disable' })}>
                                        {actions.disable}
                                    </Button>
                                )}
                            </>
                        ) : (
                            <Button onClick={() => change({ action: 'enable' })}>{actions.enable}</Button>
                        )}
                    </div>
                </>
            ) : step.action === 'save' ? (
                <>
                    <h3>Save your backup codes</h3>
                    <p>Store these codes in a password manager. Each code works once. You won’t see this list again.</p>
                    <ul className={s.codes}>
                        {step.codes.map((code) => (
                            <li key={code}>
                                <code>{code}</code>
                            </li>
                        ))}
                    </ul>
                    <div className={s.buttons}>
                        <Button
                            variant="secondary"
                            onClick={async () => {
                                try {
                                    await navigator.clipboard.writeText(step.codes.join('\n'));
                                    setMessage('Backup codes copied.');
                                    setError('');
                                } catch {
                                    setError('Select the codes and copy them manually.');
                                }
                            }}
                        >
                            Copy codes
                        </Button>
                        <Button onClick={() => finish('Two-factor authentication is on.')}>I saved my codes</Button>
                    </div>
                </>
            ) : (
                <form
                    key={step.action}
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!busy) void submit(new FormData(e.currentTarget));
                    }}
                >
                    {step.action === 'scan' ? (
                        <>
                            <h3>Scan with your authenticator app</h3>
                            <p>Add a new account in your app and scan this QR code. Keep the setup key private.</p>
                            <QRCodeSVG
                                className={s.qr}
                                value={step.uri}
                                size={208}
                                marginSize={4}
                                role="img"
                                title="Authenticator setup QR code"
                            />
                            <details>
                                <summary>Enter a setup key instead</summary>
                                <code>{new URL(step.uri).searchParams.get('secret')}</code>
                            </details>
                            <label>
                                Authenticator code
                                <input
                                    name="code"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    pattern="[0-9]{6}"
                                    required
                                    maxLength={6}
                                    placeholder="000000"
                                />
                            </label>
                        </>
                    ) : (
                        <>
                            <p>
                                {step.action === 'enable'
                                    ? 'Use an app such as Google Authenticator or 1Password. Setup ends your other sessions.'
                                    : step.action === 'disable'
                                      ? 'This removes your authenticator and backup codes, and signs out other devices.'
                                      : 'Your previous codes will stop working immediately.'}
                            </p>
                            {accounts.isPending ? (
                                <p role="status">Checking sign-in method…</p>
                            ) : accounts.isError ? (
                                <Button type="button" onClick={() => void accounts.refetch()}>
                                    Retry security check
                                </Button>
                            ) : accounts.data ? (
                                <PasswordField
                                    label="Current password"
                                    name="factorPassword"
                                    autoComplete="current-password"
                                />
                            ) : null}
                        </>
                    )}
                    <div className={s.buttons}>
                        <Button type="submit" loading={busy} disabled={step.action !== 'scan' && !accounts.isSuccess}>
                            {step.action === 'scan'
                                ? 'Verify and enable'
                                : step.action === 'enable'
                                  ? 'Continue'
                                  : actions[step.action]}
                        </Button>
                        <Button type="button" variant="secondary" disabled={busy} onClick={() => finish('')}>
                            Cancel
                        </Button>
                    </div>
                </form>
            )}
            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
        </section>
    );
}
