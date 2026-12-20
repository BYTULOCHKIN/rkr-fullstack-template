import { createLazyFileRoute } from '@tanstack/react-router';
import { Reset } from '@/modules/Reset';

export const Route = createLazyFileRoute('/reset-password')({ component: Reset });
