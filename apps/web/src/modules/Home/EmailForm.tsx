import { useRef, useState } from 'react';
import { z } from 'zod';
import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/Field/TextField';
import s from './style.module.css';

const email = z.email('Enter a valid email address.');
export function EmailForm() {
    const input = useRef<HTMLInputElement>(null);
    const [success, setSuccess] = useState(false);
    const [error, showError] = useState<string>();
    return (
        <form
            className={s.form}
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                const valid = email.safeParse(input.current?.value).success;
                setSuccess(valid);
                showError(valid ? undefined : 'Enter a valid email address.');
                if (!valid) input.current?.focus();
            }}
        >
            <TextField
                ref={input}
                label="Email"
                description="Checked locally. Nothing is sent."
                name="email"
                type="email"
                autoComplete="email"
                required
                error={error}
                onChange={(e) => {
                    setSuccess(false);
                    if (error && email.safeParse(e.target.value).success) showError(undefined);
                }}
            />
            <Button size="medium" type="submit">
                Check email
            </Button>
            <p role="status">{success ? 'Valid email.' : ''}</p>
        </form>
    );
}
