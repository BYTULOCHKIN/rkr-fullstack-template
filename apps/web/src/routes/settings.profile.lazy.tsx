import { createLazyFileRoute } from '@tanstack/react-router';
import { Profile } from '@/modules/Profile';

export const Route = createLazyFileRoute('/settings/profile')({ component: Profile });
