import { useSpace } from '@/services/spaces';
import { currentPage } from './navigation';
import s from './workspace.module.css';

export function Breadcrumbs({ title, admin }: { title: string; admin: boolean }) {
    const page = currentPage(location.pathname, admin, useSpace());
    const nested = page && page.href !== location.pathname;
    return (
        <nav className={s.trail} aria-label="Breadcrumb">
            {nested ? (
                <a href={page.href}>{page.name}</a>
            ) : page?.group === 'Workspace' && page.name !== 'Dashboard' ? (
                <a href="/dashboard">Dashboard</a>
            ) : (
                <span>{page?.group ?? 'Workspace'}</span>
            )}
            <span aria-hidden="true">/</span>
            <span aria-current="page">{title}</span>
        </nav>
    );
}
