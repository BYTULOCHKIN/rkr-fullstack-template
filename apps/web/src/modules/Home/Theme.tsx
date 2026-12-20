import { useHotkey } from '@tanstack/react-hotkeys';
import { IconButton } from '@/components/Button/Button';

function toggle(origin?: { clientX: number; clientY: number }) {
    const root = document.documentElement;
    const apply = () => {
        const dark = getComputedStyle(root).colorScheme === 'dark';
        const mode = dark ? 'light' : 'dark';
        root.dataset.theme = mode;
        try {
            localStorage.setItem('rkr-theme', mode);
        } catch {
            /* The change still applies in this tab. */
        }
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply();
        return;
    }
    root.style.setProperty('--reveal-x', origin ? origin.clientX + 'px' : '50%');
    root.style.setProperty('--reveal-y', origin ? origin.clientY + 'px' : '50%');
    document.startViewTransition(apply);
}

export function Theme() {
    useHotkey('Mod+Shift+D', () => toggle(), { ignoreInputs: true });
    return (
        <IconButton
            variant="secondary"
            size="small"
            aria-label="Toggle theme"
            title="Toggle theme (Ctrl/⌘ + Shift + D)"
            aria-keyshortcuts="Control+Shift+D Meta+Shift+D"
            onClick={(e) => toggle(e.detail ? e : undefined)}
        >
            <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="5" />
                <path fill="currentColor" stroke="none" d="M12 7a5 5 0 0 0 0 10Z" />
                <path d="M12 2v1.5M12 20.5V22M2 12h1.5M20.5 12H22M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
            </svg>
        </IconButton>
    );
}
