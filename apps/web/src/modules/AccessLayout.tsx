import type { ReactNode } from 'react';
import { env } from '@/app/env';
import s from './access.module.css';
import { Theme } from './Home/Theme';

export function AccessLayout({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <main id="main" tabIndex={-1} className={s.screen}>
            <title>{title + ' · ' + env.VITE_APP_NAME}</title>
            <div className={s.cover} data-testid="artwork">
                <div className={s.silk} aria-hidden="true" />
                <div className={s.brand}>
                    <svg
                        viewBox="0 0 40 40"
                        width="36"
                        height="36"
                        aria-hidden="true"
                        stroke="currentColor"
                        strokeWidth="6"
                    >
                        <path d="M20 1v38M1 20h38M6.56 6.56l26.88 26.88m0-26.88L6.56 33.44" />
                    </svg>
                    {env.VITE_APP_NAME}
                </div>
                <p className={s.headline}>
                    Your projects,
                    <br />
                    <strong>in one place.</strong>
                </p>
            </div>
            <div className={s.panel}>
                <div className={s.toggle}>
                    <Theme />
                </div>
                <div className={s.content}>
                    <header>
                        <h1>{title}</h1>
                        {description && <p>{description}</p>}
                    </header>
                    {children}
                </div>
            </div>
        </main>
    );
}
