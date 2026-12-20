import { useState } from 'react';
import { Button } from '@/components/Button/Button';
import { AccessLayout } from './AccessLayout';
import { PasswordField } from './PasswordField';

type Action = (values: Record<string, string>) => Promise<string | void>;
const fields = {
    name: ['Full name', 'text', 'name'],
    email: ['Email', 'email', 'email'],
    password: ['Password', 'password', 'current-password'],
    newPassword: ['New password', 'password', 'new-password'],
};
export function AccountForm({
    embedded,
    description,
    options,
    onFailure,
    defaults,
    title,
    submit,
    action,
    inputs,
    children,
}: {
    embedded?: boolean;
    description?: string;
    options?: React.ReactNode;
    onFailure?: React.ReactNode;
    defaults?: Record<string, string>;
    title: string;
    submit: string;
    action: Action;
    inputs: (keyof typeof fields)[];
    children?: React.ReactNode;
}) {
    const [busy, pending] = useState(false),
        [error, fail] = useState(''),
        [message, notify] = useState('');
    const body = (
        <>
            <form
                onSubmit={async (e) => {
                    e.preventDefault();
                    if (busy) return;
                    pending(true);
                    fail('');
                    notify('');
                    try {
                        const values = Object.fromEntries(
                            [...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)])
                        );
                        notify((await action(values)) || '');
                    } catch (err) {
                        fail(err instanceof Error ? err.message : 'Try again later.');
                    } finally {
                        pending(false);
                    }
                }}
            >
                {inputs.map((key) => {
                    const [label, type, autoComplete] = fields[key];
                    if (type === 'password')
                        return <PasswordField key={key} name={key} label={label} autoComplete={autoComplete} />;
                    return (
                        <label key={key}>
                            {label}
                            <input
                                name={key}
                                placeholder={key === 'email' ? 'you@example.com' : 'Your name'}
                                defaultValue={defaults?.[key]}
                                type={type}
                                required
                                autoComplete={autoComplete}
                                minLength={1}
                                maxLength={255}
                            />
                        </label>
                    );
                })}
                {options}
                {error && (
                    <p role="alert">
                        {error} {onFailure}
                    </p>
                )}
                <p role="status">{message}</p>
                <Button type="submit" loading={busy}>
                    {submit}
                    {!embedded && !busy && (
                        <svg
                            viewBox="0 0 20 20"
                            width="17"
                            height="17"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            aria-hidden="true"
                        >
                            <path d="M3 10h14m-6-6 6 6-6 6" />
                        </svg>
                    )}
                </Button>
            </form>
            {children}
        </>
    );
    return embedded ? (
        body
    ) : (
        <AccessLayout title={title} description={description}>
            {body}
        </AccessLayout>
    );
}
export function check(result: { error: { message?: string } | null }) {
    if (result.error) throw Error(result.error.message || 'Please check your details.');
}
