import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { memberships, SpaceContext } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Shell } from '../Shell';

export function Organization({
    userId,
    children,
    bypass = false,
}: {
    userId: string;
    children: ReactNode;
    bypass?: boolean;
}) {
    const cache = useQueryClient();
    const spaces = useQuery({ ...memberships(userId), enabled: !bypass });
    const [preferred] = useState(() => {
        try {
            return localStorage.getItem('space:' + userId);
        } catch {
            return null;
        }
    });
    useEffect(() => {
        function refresh(event: Event) {
            if (event instanceof CustomEvent && event.detail) {
                toast.error('This action or record is no longer available. Refreshing access.');
                for (const kind of ['clients', 'projects', 'project', 'dashboard']) {
                    void cache.invalidateQueries({ queryKey: [kind, userId] });
                }
            }
            void cache.invalidateQueries({ queryKey: ['organizations', userId] });
        }
        window.addEventListener('workspace-denied', refresh);
        return () => window.removeEventListener('workspace-denied', refresh);
    }, [cache, userId]);
    if (bypass) return children;
    if (spaces.isError || !spaces.data)
        return (
            <Shell title="Workspace">
                {spaces.isError ? (
                    <Button onClick={() => void spaces.refetch()}>Retry workspace</Button>
                ) : (
                    <p role="status">Loading workspace…</p>
                )}
            </Shell>
        );
    const space = spaces.data.find((s) => s.id === preferred) ?? spaces.data[0];
    return (
        <SpaceContext
            value={{ ...space, userId, spaces: spaces.data }}
            key={JSON.stringify([space.id, space.role, space.role === 'member' ? space.policy : null])}
        >
            {children}
        </SpaceContext>
    );
}
