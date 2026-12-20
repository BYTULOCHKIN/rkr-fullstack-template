import { useRef, useState } from 'react';
import { useForm, useStore } from '@tanstack/react-form';
import { z } from 'zod';
import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/Field/TextField';
import s from './style.module.css';

const email = z.email('Enter a valid email address.');
export function EmailForm() {
    const input = useRef<HTMLInputElement>(null);
    const [success, setSuccess] = useState(false);
    const form = useForm({
        defaultValues: { email: '' },
        onSubmit: () => setSuccess(true),
        onSubmitInvalid: () => input.current?.focus(),
    });
    const attempted = useStore(form.store, (state) => state.submissionAttempts > 0);
    return (
        <form
            className={s.form}
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                void form.handleSubmit();
            }}
        >
            <form.Field name="email" validators={{ onChange: email, onSubmit: email }}>
                {(field) => (
                    <TextField
                        ref={input}
                        label="Email"
                        description="Checked locally. Nothing is sent."
                        name={field.name}
                        type="email"
                        autoComplete="email"
                        required
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => {
                            setSuccess(false);
                            field.handleChange(event.target.value);
                        }}
                        error={attempted ? field.state.meta.errors[0]?.message : undefined}
                    />
                )}
            </form.Field>
            <Button size="medium" type="submit">
                Check email
            </Button>
            <p role="status">{success ? 'Valid email.' : ''}</p>
        </form>
    );
}
