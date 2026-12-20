import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import s from './field.module.css';

type Props = React.ComponentProps<typeof Input> & { label: string; description?: string; error?: string };
export function TextField({ label, description, error, ...input }: Props) {
    return (
        <Field.Root name={input.name} invalid={!!error} className={s.field}>
            <Field.Label>{label}</Field.Label>
            <Input {...input} />
            {description && <Field.Description>{description}</Field.Description>}
            {error && (
                <Field.Error role="alert" match className={s.error}>
                    {error}
                </Field.Error>
            )}
        </Field.Root>
    );
}
