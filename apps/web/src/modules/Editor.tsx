import { useState } from 'react';
import { projectInput } from '@rkr/contracts';
import { Button } from '@/components/Button/Button';

export function Editor({
    initial = { name: '', description: '' },
    save,
    label,
}: {
    initial?: { name: string; description: string };
    save: (value: { name: string; description: string }) => Promise<void>;
    label: string;
}) {
    const [busy, setBusy] = useState(false);
    const [invalid, setInvalid] = useState(false);
    return (
        <form
            onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const value = projectInput.safeParse(Object.fromEntries(new FormData(form)));
                if (!value.success) {
                    setInvalid(true);
                    form.querySelector('input')?.focus();
                    return;
                }
                setBusy(true);
                try {
                    await save(value.data);
                    if (!initial.name) form.reset();
                } catch {
                    /* The parent mutation displays the failure. */
                } finally {
                    setBusy(false);
                }
            }}
        >
            <label>
                Project name
                <input
                    name="name"
                    required
                    minLength={3}
                    maxLength={100}
                    defaultValue={initial.name}
                    aria-invalid={invalid}
                    onChange={(e) => setInvalid(!projectInput.shape.name.safeParse(e.target.value).success)}
                />
                {invalid && <span role="alert">Enter 3–100 characters.</span>}
            </label>
            <label>
                Description
                <input name="description" maxLength={500} defaultValue={initial.description} />
            </label>
            <Button loading={busy} type="submit">
                {label}
            </Button>
        </form>
    );
}
