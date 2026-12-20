import { createLazyFileRoute } from '@tanstack/react-router';
import { Signup } from '@/modules/Signup';

export const Route = createLazyFileRoute('/sign-up')({ component: Signup });
