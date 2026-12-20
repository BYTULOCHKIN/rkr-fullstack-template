import { createLazyFileRoute } from '@tanstack/react-router';
import { Join } from '@/modules/Join';

export const Route = createLazyFileRoute('/join')({ component: Join });
