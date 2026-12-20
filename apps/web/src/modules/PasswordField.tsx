import { useState } from 'react';
import { IconButton } from '@/components/Button/Button';
import s from './access.module.css';

export function PasswordField({ name, label, autoComplete }: { name: string; label: string; autoComplete: string }) {
    const [visible, setVisible] = useState(false);
    return (
        <div className={s.field}>
            <label htmlFor={name}>{label}</label>
            <div className={s.password}>
                <input
                    id={name}
                    name={name}
                    required
                    type={visible ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    minLength={name === 'newPassword' ? 10 : 1}
                    maxLength={128}
                    placeholder={name === 'newPassword' ? 'At least 10 characters' : 'Enter your password'}
                />
                <IconButton
                    className={s.eye}
                    type="button"
                    size="small"
                    aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
                    onClick={() => setVisible(!visible)}
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        aria-hidden="true"
                    >
                        {visible ? (
                            <path d="M3 3l18 18M9 5.5a10 10 0 0 1 3-.5c6.5 0 10 7 10 7a18 18 0 0 1-3 4M6 7C3.4 9 2 12 2 12s3.5 7 10 7a10 10 0 0 0 5-1.5" />
                        ) : (
                            <>
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                                <circle cx="12" cy="12" r="3" />
                            </>
                        )}
                    </svg>
                </IconButton>
            </div>
        </div>
    );
}
