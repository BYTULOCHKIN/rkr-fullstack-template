import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { Toaster } from 'sonner';
import { createQueryClient } from '@/lib/queryClient';
import { makeRouter } from './router';

const queryClient = createQueryClient();
const router = makeRouter(queryClient);
export function AppProviders() {
    return (
        <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
            <Toaster />
        </QueryClientProvider>
    );
}
