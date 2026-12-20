import { useState } from 'react';
import { useMediaQuery } from '@react-hookz/web';
import s from './style.module.css';

export function Theme() {
    const dark = useMediaQuery('(prefers-color-scheme: dark)');
    const [choice, setChoice] = useState(() => document.documentElement.dataset.theme || 'system');
    return (
        <select
            className={s.theme}
            value={choice}
            aria-label="Color theme"
            onChange={(e) => {
                const value = e.target.value;
                document.documentElement.dataset.theme = value;
                setChoice(value);
                try {
                    localStorage.setItem('rkr-theme', value);
                } catch {
                    /* Theme still applies for this page. */
                }
            }}
        >
            <option value="system">System ({dark ? 'dark' : 'light'})</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
        </select>
    );
}
