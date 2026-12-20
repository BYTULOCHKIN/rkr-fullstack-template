import { createLazyFileRoute } from '@tanstack/react-router';
import { Verify } from '@/modules/Verify';

export const Route = createLazyFileRoute('/verify-email')({ component: Verify });
