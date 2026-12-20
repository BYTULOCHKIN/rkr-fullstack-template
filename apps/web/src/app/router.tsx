import type { QueryClient } from '@tanstack/react-query';
import type { RouterHistory } from '@tanstack/react-router';
import { createRouter } from '@tanstack/react-router';
import { routeTree } from '../routeTree.gen';
import { NotFoundPage, RouteErrorPage } from './RouteFeedback';

export const makeRouter = (queryClient: QueryClient, history?: RouterHistory) =>
    createRouter({
        routeTree,
        history,
        basepath: import.meta.env.BASE_URL,
        context: { queryClient },
        defaultPreload: 'intent',
        defaultPreloadStaleTime: 0,
        scrollRestoration: true,
        defaultPendingMs: 150,
        defaultPendingMinMs: 250,
        defaultPendingComponent: () => <div role="status">Loading…</div>,
        defaultNotFoundComponent: NotFoundPage,
        defaultErrorComponent: RouteErrorPage,
    });
declare module '@tanstack/react-router' {
    interface Register {
        router: ReturnType<typeof makeRouter>;
    }
}
