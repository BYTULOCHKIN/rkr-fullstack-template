import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useRouter } from '@tanstack/react-router';

export function VisuallyHidden({ children }: { children: ReactNode }) {
    return <span className="sr-only">{children}</span>;
}
export function LiveRegion({ children }: { children: ReactNode }) {
    return (
        <div role="status" aria-atomic="true" className="sr-only">
            {children}
        </div>
    );
}
export function SkipLink() {
    return (
        <a
            className="skip"
            tabIndex={0}
            href="#main"
            onClick={(e) => {
                const main = document.querySelector('main');
                if (main) {
                    e.preventDefault();
                    main.focus();
                }
            }}
        >
            Skip to content
        </a>
    );
}
export function RouteAnnouncer() {
    const router = useRouter();
    const [announcement, setAnnouncement] = useState('');
    useEffect(
        () =>
            router.subscribe('onResolved', ({ pathChanged, toLocation }) => {
                if (pathChanged)
                    requestAnimationFrame(() =>
                        setAnnouncement(
                            document.querySelector<HTMLElement>('main h1')?.innerText?.replace(/\s+/g, ' ').trim() ||
                                toLocation.pathname
                        )
                    );
            }),
        [router]
    );
    return <LiveRegion>{announcement}</LiveRegion>;
}
