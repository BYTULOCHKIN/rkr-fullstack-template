import { createLazyFileRoute } from '@tanstack/react-router';
import { OrganizationSettings } from '@/modules/OrganizationSettings/OrganizationSettings';

export const Route = createLazyFileRoute('/settings/organization')({ component: OrganizationSettings });
