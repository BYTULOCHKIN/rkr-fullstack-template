import type { Space } from '@rkr/contracts';
import { useState } from 'react';
import { endpoint } from '@/lib/http';
import { Icon } from './Icon';

export function OrganizationAvatar({ space, size }: { space: Space; size: number }) {
    const [failed, setFailed] = useState<string | null>();
    if (!space.avatar || failed === space.avatar) return <Icon name="organization" size={size} />;
    const src = endpoint('v1/organizations/' + space.id + '/avatar/' + space.avatar).href;
    return (
        <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet={src + '?still=1'} />
            <img alt="" src={src} onError={() => setFailed(space.avatar)} />
        </picture>
    );
}
