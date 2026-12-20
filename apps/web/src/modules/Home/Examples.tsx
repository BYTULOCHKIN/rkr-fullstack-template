import { useState } from 'react';
import { Button, IconButton } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { examples } from './constants';
import { EmailForm } from './EmailForm';
import s from './style.module.css';

function Counter() {
    const [count, setCount] = useState(0);
    return (
        <div className={s.row}>
            <IconButton
                variant="secondary"
                size="medium"
                aria-label="Decrease"
                disabled={!count}
                focusableWhenDisabled
                onClick={() => setCount(count - 1)}
            >
                −
            </IconButton>
            <output aria-label="Count">{count}</output>
            <IconButton variant="primary" size="medium" aria-label="Increase" onClick={() => setCount(count + 1)}>
                +
            </IconButton>
        </div>
    );
}
function DialogExample() {
    return (
        <Dialog.Root>
            <Dialog.Trigger render={<Button size="medium" />}>Open dialog</Dialog.Trigger>
            <Dialog.Content>
                <Dialog.Title>Example dialog</Dialog.Title>
                <Dialog.Description>Press Escape or use the close button.</Dialog.Description>
                <Dialog.Close render={<Button />}>Close</Dialog.Close>
            </Dialog.Content>
        </Dialog.Root>
    );
}
function Buttons() {
    const [message, setMessage] = useState('');
    return (
        <>
            <div className={s.row}>
                {(['primary', 'secondary', 'ghost', 'link', 'danger'] as const).map((variant) => (
                    <Button
                        key={variant}
                        variant={variant}
                        size="medium"
                        onClick={() => setMessage('Selected ' + variant)}
                    >
                        {variant[0].toUpperCase() + variant.slice(1)}
                    </Button>
                ))}
                <IconButton size="small" aria-label="Favorite" onClick={() => setMessage('Selected favorite')}>
                    <span aria-hidden="true">★</span>
                </IconButton>
                <Button disabled size="medium">
                    Disabled
                </Button>
                <Button loading size="medium">
                    Saving
                </Button>
            </div>
            <p role="status">{message}</p>
        </>
    );
}
const components = { Counter, Form: EmailForm, Dialog: DialogExample, Buttons };
export function Examples() {
    return (
        <div className={s.grid}>
            {examples.map((name, index) => {
                const Example = components[name];
                return (
                    <section key={name} id={name} tabIndex={-1} aria-label={name}>
                        <small aria-hidden="true">0{index + 1}</small>
                        <h2>{name}</h2>
                        <Example />
                    </section>
                );
            })}
        </div>
    );
}
