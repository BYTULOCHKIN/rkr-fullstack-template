import { createLazyFileRoute } from '@tanstack/react-router';
import { Close } from '@/modules/Close';

export const Route = createLazyFileRoute('/settings/close')({ component: Close });
