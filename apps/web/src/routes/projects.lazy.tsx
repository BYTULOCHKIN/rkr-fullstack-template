import { createLazyFileRoute } from '@tanstack/react-router';
import { Projects } from '@/modules/Projects';

export const Route = createLazyFileRoute('/projects')({ component: Projects });
