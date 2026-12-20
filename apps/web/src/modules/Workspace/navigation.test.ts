import type { Space } from '@rkr/contracts';
import { sampleSpace } from '@/test/workspace';
import { can, memberMetadata, policySchema } from '@rkr/contracts';
import { expect, it } from 'vitest';
import { currentPage, workspacePages } from './navigation';

it('limits user administration to administrators', () => {
    expect(workspacePages(false).map((p) => p.href)).not.toContain('/admin/users');
    expect(currentPage('/admin/users', true)?.name).toBe('Users');
});
it('highlights the parent of nested settings and projects', () => {
    expect(currentPage('/projects/123', false, sampleSpace)?.name).toBe('Projects');
    expect(currentPage('/settings/email', false)?.name).toBe('Profile');
    expect(currentPage('/settings/close', false)?.name).toBe('Security');
    expect(currentPage('/projects-archive', false)).toBeUndefined();
});

it('separates organization, platform and CRM rights', () => {
    const space: Space = { name: 'Team', id: 'tenant', role: 'member', policy: policySchema.parse({}) };
    expect(can(null, 'clients', 'read')).toBe(false);
    const items = () => workspacePages(true, space).map((p) => p.href);
    expect(items()).toContain('/admin/users');
    expect(items()).not.toContain('/team');
    expect(items()).toContain('/settings/organization');
    expect(can(space, 'projects', 'delete')).toBe(false);
    space.policy.clients.read = false;
    expect(items()).not.toContain('/clients');
    expect(items()).toContain('/projects');
    expect(can(space, 'clients', 'update')).toBe(false);
    space.role = 'admin';
    expect(items()).toContain('/team');
    expect(can(space, 'clients', 'delete')).toBe(true);
    expect(workspacePages(false, space).map((p) => p.href)).not.toContain('/admin/users');
});
it('limits metadata after trimming keys', () => {
    const row = { key: 'Team', value: 'Sales' };
    expect(memberMetadata.safeParse([row, { ...row, key: ' Team ' }]).success).toBe(false);
    expect(memberMetadata.safeParse([{ ...row, value: 'a'.repeat(501) }]).success).toBe(false);
    expect(memberMetadata.safeParse(Array.from({ length: 31 }, (_, i) => ({ ...row, key: String(i) }))).success).toBe(
        false
    );
});
