import { createLazyFileRoute } from '@tanstack/react-router';
import { Clients } from '@/modules/Clients/Clients';

export const Route = createLazyFileRoute('/clients')({ component: Clients });
