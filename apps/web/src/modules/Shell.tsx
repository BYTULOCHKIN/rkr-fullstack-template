import type { ReactNode } from 'react';
import { env } from '@/app/env';
import { Search } from './Home/Search';
import { Theme } from './Home/Theme';
import s from './shell.module.css';

export function Shell({ title, children, nav }: { title: string; children: ReactNode; nav?: ReactNode }) {
    return (
        <div className={s.wrap}>
            <header>
                <a href="/">{env.VITE_APP_NAME}</a>
                {nav && <Search workspace />}
                <Theme />
            </header>
            <div className={nav ? s.layout : undefined}>
                {nav && <nav aria-label="Workspace">{nav}</nav>}
                <main id="main" tabIndex={-1}>
                    <title>{title + ' · ' + env.VITE_APP_NAME}</title>
                    <h1>{title}</h1>
                    {children}
                </main>
            </div>
        </div>
    );
}
