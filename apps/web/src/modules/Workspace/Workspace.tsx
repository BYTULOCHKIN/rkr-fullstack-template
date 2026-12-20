import type { ReactNode } from 'react';
import type { Account } from './Sidebar';
import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useSpace } from '@/services/spaces';
import { Search } from '../Home/Search';
import { Theme } from '../Home/Theme';
import { Breadcrumbs } from './Breadcrumbs';
import { Icon } from './Icon';
import { workspacePages } from './navigation';
import { Sidebar } from './Sidebar';
import s from './workspace.module.css';

const storageKey = 'rkr-sidebar-collapsed';
function initialState() {
    try {
        return localStorage.getItem(storageKey) === 'true';
    } catch {
        return false;
    }
}
export function Workspace({ account, children, title }: { account: Account; children: ReactNode; title: string }) {
    const space = useSpace();
    const [collapsed, setCollapsed] = useState(initialState);
    const [open, setOpen] = useState(false);
    function toggle() {
        setCollapsed(!collapsed);
        try {
            localStorage.setItem(storageKey, String(!collapsed));
        } catch {
            /* Keep the preference in memory. */
        }
    }
    useHotkey(
        'Mod+B',
        (e) => {
            if (document.querySelector('[role="dialog"],[role="menu"]')) return;
            e.preventDefault();
            if (matchMedia('(max-width: 48rem)').matches) setOpen(true);
            else toggle();
        },
        { ignoreInputs: true }
    );
    return (
        <div className={s.frame} data-collapsed={collapsed}>
            <aside className={s.rail} id="workspace-sidebar">
                <Sidebar account={account} />
            </aside>
            <div className={s.body}>
                <header className={s.header}>
                    <button
                        type="button"
                        className={s.desktop}
                        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        aria-expanded={!collapsed}
                        aria-controls="workspace-sidebar"
                        aria-keyshortcuts="Control+B Meta+B"
                        onClick={toggle}
                        title="Toggle sidebar (Ctrl/⌘ + B)"
                    >
                        <Icon name="panel" />
                    </button>
                    <Dialog.Root open={open} onOpenChange={setOpen}>
                        <Dialog.Trigger className={s.mobile} aria-label="Open navigation">
                            <Icon name="menu" size={20} />
                        </Dialog.Trigger>
                        <Dialog.Portal>
                            <Dialog.Backdrop className={s.backdrop} />
                            <Dialog.Popup className={s.drawer}>
                                <Dialog.Title className="sr-only">Navigation</Dialog.Title>
                                <Sidebar account={account} mobile />
                            </Dialog.Popup>
                        </Dialog.Portal>
                    </Dialog.Root>
                    <Breadcrumbs title={title} admin={account.admin} />
                    <Search pages={workspacePages(account.admin, space)} />
                    <Theme />
                </header>
                {children}
            </div>
        </div>
    );
}
