import { createLazyFileRoute } from '@tanstack/react-router';
import { Email } from '@/modules/Email';

export const Route = createLazyFileRoute('/settings/email')({ component: Email });
