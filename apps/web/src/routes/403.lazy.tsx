import { createLazyFileRoute } from '@tanstack/react-router';
import { Forbidden } from '@/modules/Forbidden';

export const Route = createLazyFileRoute('/403')({ component: Forbidden });
