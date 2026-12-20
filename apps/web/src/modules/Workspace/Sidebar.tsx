import { env } from '@/app/env';
import { Dialog } from '@base-ui/react/dialog';
import { useSpace } from '@/services/spaces';
import { Icon } from './Icon';
import { currentPage, workspacePages } from './navigation';
import { Switcher } from './Switcher';
import s from './workspace.module.css';

export type Account = { name: string; email: string; admin: boolean; signOut: () => Promise<void> };
function AccountMenu({ account }: { account: Account }) {
    const initials = account.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => Array.from(part)[0])
        .join('')
        .toUpperCase();
    return (
        <Dialog.Root modal={false}>
            <Dialog.Trigger className={s.account} title={account.name}>
                <span className="sr-only">Account menu</span>
                <span className={s.avatar}>{initials || '?'}</span>
                <span className={s.person}>
                    <strong>{account.name}</strong>
                    <span>{account.email}</span>
                </span>
                <Icon name="expand" size={16} />
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Popup className={s.popup}>
                    <Dialog.Title className="sr-only">Account</Dialog.Title>
                    <a href="/settings/profile">
                        <Icon name="profile" />
                        Profile
                    </a>
                    <a href="/settings/security">
                        <Icon name="security" />
                        Security
                    </a>
                    <button type="button" onClick={() => void account.signOut()}>
                        <Icon name="out" />
                        Sign out
                    </button>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
export function Sidebar({ account, mobile = false }: { account: Account; mobile?: boolean }) {
    const space = useSpace();
    const pages = workspacePages(account.admin, space);
    const active = currentPage(location.pathname, account.admin, space);
    return (
        <div className={s.sidebar}>
            <div className={s.brand}>
                {space ? (
                    <Switcher active={space} />
                ) : (
                    <a href="/dashboard" aria-label={env.VITE_APP_NAME}>
                        <span className={s.mark}>
                            <Icon name="logo" size={22} />
                        </span>
                        <strong>{env.VITE_APP_NAME}</strong>
                    </a>
                )}
                {mobile && (
                    <Dialog.Close className={s.control} aria-label="Close navigation">
                        <Icon name="close" />
                    </Dialog.Close>
                )}
            </div>
            <nav aria-label="Workspace" className={s.navigation}>
                {Array.from(new Set(pages.map((p) => p.group))).map((group) => (
                    <div key={group}>
                        <p>{group}</p>
                        {pages
                            .filter((p) => p.group === group)
                            .map((p) => (
                                <a
                                    key={p.href}
                                    href={p.href}
                                    title={p.name}
                                    aria-label={p.name}
                                    aria-current={
                                        p.href === active?.href
                                            ? p.href === location.pathname
                                                ? 'page'
                                                : 'location'
                                            : undefined
                                    }
                                >
                                    <Icon name={p.icon} />
                                    <span>{p.name}</span>
                                </a>
                            ))}
                    </div>
                ))}
            </nav>
            <div className={s.footer}>
                <AccountMenu account={account} />
            </div>
        </div>
    );
}
