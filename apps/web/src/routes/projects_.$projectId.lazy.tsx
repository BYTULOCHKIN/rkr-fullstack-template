import { createLazyFileRoute } from '@tanstack/react-router';
import { Detail } from '@/modules/Detail';

export const Route = createLazyFileRoute('/projects_/$projectId')({ component: Detail });
