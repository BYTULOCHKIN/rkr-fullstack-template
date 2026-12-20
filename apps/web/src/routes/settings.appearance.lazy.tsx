import { createLazyFileRoute } from '@tanstack/react-router';
import { Appearance } from '@/modules/Appearance';

export const Route = createLazyFileRoute('/settings/appearance')({ component: Appearance });
