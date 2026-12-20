import { createLazyFileRoute } from '@tanstack/react-router';
import { Forgot } from '@/modules/Forgot';

export const Route = createLazyFileRoute('/forgot-password')({ component: Forgot });
