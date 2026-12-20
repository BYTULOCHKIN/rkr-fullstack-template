import { createLazyFileRoute } from '@tanstack/react-router';
import { Security } from '@/modules/Security';

export const Route = createLazyFileRoute('/settings/security')({ component: Security });
