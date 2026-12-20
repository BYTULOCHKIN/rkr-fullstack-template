import { createLazyFileRoute } from '@tanstack/react-router';
import { Team } from '@/modules/Team/Team';

export const Route = createLazyFileRoute('/team')({ component: Team });
