import type { ReactNode } from 'react';
import { policySchema } from '@rkr/contracts';
import { SpaceContext } from '@/services/spaces';

export const sampleSpace = {
    id: 'd661313a-12fa-4364-8c15-715da3bc5ae3',
    name: 'Sample',
    role: 'admin' as const,
    policy: policySchema.parse({}),
};
export function InSpace({ children, user }: { children: ReactNode; user: string }) {
    return <SpaceContext value={{ ...sampleSpace, userId: user, spaces: [sampleSpace] }}>{children}</SpaceContext>;
}
