import { createLazyFileRoute } from '@tanstack/react-router';
import { Devices } from '@/modules/Devices';

export const Route = createLazyFileRoute('/settings/sessions')({ component: Devices });
