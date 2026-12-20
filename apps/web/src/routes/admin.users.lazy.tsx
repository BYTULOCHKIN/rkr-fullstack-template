import { createLazyFileRoute } from '@tanstack/react-router';
import { Users } from '@/modules/Users';

export const Route = createLazyFileRoute('/admin/users')({ component: Users });
