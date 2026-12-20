import { createLazyFileRoute } from '@tanstack/react-router';
import { Signin } from '@/modules/Signin';

export const Route = createLazyFileRoute('/sign-in')({ component: Signin });
