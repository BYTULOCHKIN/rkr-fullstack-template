import type { ReactNode } from 'react';
import type { Account } from './Workspace/Sidebar';
import { env } from '@/app/env';
import { Theme } from './Home/Theme';
import s from './shell.module.css';
import { Workspace } from './Workspace/Workspace';

export function Shell({ title, children, account }: { title: string; children: ReactNode; account?: Account }) {
    const main = (
        <main
            id="main"
            tabIndex={-1}
            className={s.content}
            data-clients={location.pathname === '/clients'}
            data-dashboard={location.pathname === '/dashboard'}
        >
            <title>{title + ' · ' + env.VITE_APP_NAME}</title>
            <h1>{title}</h1>
            {children}
        </main>
    );
    if (account)
        return (
            <Workspace account={account} title={title}>
                {main}
            </Workspace>
        );
    return (
        <div className={s.wrap}>
            <header>
                <a href="/">{env.VITE_APP_NAME}</a>
                <Theme />
            </header>
            {main}
        </div>
    );
}
