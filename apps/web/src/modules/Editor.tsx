import { projectInput } from '@rkr/contracts';
import { useForm } from '@tanstack/react-form';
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
    const form = useForm({
        defaultValues: initial,
        onSubmit: async ({ value }) => {
            try {
                await save(value);
            } catch {
                return;
            }
            if (!initial.name) form.reset();
        },
    });
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                void form.handleSubmit();
            }}
        >
            {(['name', 'description'] as const).map((name) => (
                <form.Field
                    key={name}
                    name={name}
                    validators={{
                        onChange: ({ value }) =>
                            projectInput.shape[name].safeParse(value).success
                                ? undefined
                                : name === 'name'
                                  ? 'Enter 3–100 characters.'
                                  : 'Use up to 500 characters.',
                    }}
                >
                    {(f) => (
                        <label>
                            {name === 'name' ? 'Project name' : 'Description'}
                            <input
                                required={name === 'name'}
                                maxLength={name === 'name' ? 100 : 500}
                                minLength={name === 'name' ? 3 : 0}
                                value={f.state.value}
                                onChange={(e) => f.handleChange(e.target.value)}
                                onBlur={f.handleBlur}
                            />
                            {f.state.meta.errors.length > 0 && (
                                <span role="alert">{f.state.meta.errors.join(' ')}</span>
                            )}
                        </label>
                    )}
                </form.Field>
            ))}
            <form.Subscribe selector={(s) => s.isSubmitting}>
                {(busy) => (
                    <Button loading={busy} type="submit">
                        {label}
                    </Button>
                )}
            </form.Subscribe>
        </form>
    );
}
