import { useSyncExternalStore } from 'react';

export const palettes = ['mono', 'orange', 'blue', 'emerald', 'violet', 'rose'] as const;
export const modes = ['system', 'light', 'dark'] as const;
type Mode = (typeof modes)[number];
type Palette = (typeof palettes)[number];

function subscribe(listener: () => void) {
    window.addEventListener('appearancechange', listener);
    return () => window.removeEventListener('appearancechange', listener);
}

export function useAppearance() {
    const mode = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme ?? 'system');
    const palette = useSyncExternalStore(subscribe, () => document.documentElement.dataset.palette ?? 'mono');
    return { mode, palette };
}

function apply(key: 'theme' | 'palette', value?: string) {
    const root = document.documentElement;
    if (value) root.dataset[key] = value;
    else delete root.dataset[key];
    window.dispatchEvent(new Event('appearancechange'));
    try {
        if (value) localStorage.setItem('rkr-' + key, value);
        else localStorage.removeItem('rkr-' + key);
        return true;
    } catch {
        return false;
    }
}

export function setPalette(palette: Palette) {
    return apply('palette', palette === 'mono' ? undefined : palette);
}

export function setMode(mode: Mode) {
    return apply('theme', mode === 'system' ? undefined : mode);
}
