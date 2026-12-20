import type { Space } from '@rkr/contracts';
import type { IconName } from './Icon';
import { can } from '@rkr/contracts';

type Page = { name: string; href: string; icon: IconName; group: string };
const pages: Page[] = [
    { name: 'Dashboard', href: '/dashboard', icon: 'dashboard', group: 'Workspace' },
    { name: 'Clients', href: '/clients', icon: 'clients', group: 'Workspace' },
    { name: 'Projects', href: '/projects', icon: 'projects', group: 'Workspace' },
    { name: 'Team', href: '/team', icon: 'users', group: 'Organization' },
    { name: 'Users', href: '/admin/users', icon: 'users', group: 'Platform' },
    { name: 'Organization', href: '/settings/organization', icon: 'organization', group: 'Settings' },
    { name: 'Profile', href: '/settings/profile', icon: 'profile', group: 'Settings' },
    { name: 'Security', href: '/settings/security', icon: 'security', group: 'Settings' },
    { name: 'Sessions', href: '/settings/sessions', icon: 'sessions', group: 'Settings' },
    { name: 'Appearance', href: '/settings/appearance', icon: 'appearance', group: 'Settings' },
];
export const workspacePages = (admin: boolean, space?: Space | null) =>
    pages.filter((page) => {
        if (page.href === '/projects') return can(space, 'projects', 'read');
        if (page.href === '/clients') return can(space, 'clients', 'read');
        if (page.group === 'Platform') return admin;
        if (page.group === 'Organization') return space?.role === 'admin';
        return true;
    });
export function currentPage(path: string, admin: boolean, space?: Space | null) {
    const section =
        path === '/settings/email' ? '/settings/profile' : path === '/settings/close' ? '/settings/security' : path;
    return workspacePages(admin, space).find((page) => section === page.href || section.startsWith(page.href + '/'));
}
