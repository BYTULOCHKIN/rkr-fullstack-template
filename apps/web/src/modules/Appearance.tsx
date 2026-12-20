import { useState } from 'react';
import { modes, palettes, setMode, setPalette, useAppearance } from '@/lib/appearance';
import { Button } from '@/components/Button/Button';
import s from './appearance.module.css';
import { Private } from './Private';

const symbols = {
    system: 'M3 4h18v13H3zM8 21h8m-4-4v4',
    light: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    dark: 'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
};

function Preview({ palette }: { palette: (typeof palettes)[number] }) {
    return (
        <svg viewBox="0 0 180 94" className={s.preview} data-palette={palette} aria-hidden="true" fill="none">
            <rect x="13" y="10" width="154" height="84" fill="var(--surface)" stroke="var(--line)" />
            <path d="M53 10v84m0-66h114" stroke="var(--line)" />
            <path d="M21 19h7v7h-7zM19 34h28v9H19zM137 16h22v6h-22z" fill="var(--accent)" />
            <path d="M32 22h12m-22 29h21m-21 9h17m-17 9h21M61 19h27" stroke="var(--control)" strokeWidth="2.5" />
            <path d="M61 36h44v19H61zM113 36h46v19h-46z" fill="var(--subtle)" stroke="var(--line)" />
            <path d="M66 43h12m40 0h12" stroke="var(--ink)" strokeWidth="3" />
            <path d="M66 49h22m30 0h22" stroke="var(--control)" strokeWidth="1.5" />
            <path
                d="M65 86v-9m10 9V69m10 17v-6m10 6V73m10 13V63m10 23V72m10 14V68m10 18V75m10 11V64m10 22V72"
                stroke="var(--accent)"
                strokeWidth="6"
            />
        </svg>
    );
}

export function AppearanceSettings() {
    const { mode, palette } = useAppearance();
    const [saved, setSaved] = useState(true);
    return (
        <div className={s.settings}>
            <p role="status">
                {saved
                    ? 'Changes apply immediately and are saved in this browser.'
                    : 'Browser storage is unavailable. Changes apply only to this page.'}
            </p>
            <fieldset>
                <legend>Color mode</legend>
                <div className={s.modes}>
                    {modes.map((value) => (
                        <label key={value}>
                            <input
                                type="radio"
                                name="mode"
                                value={value}
                                checked={value === mode}
                                onChange={() => setSaved(setMode(value))}
                            />
                            <svg
                                viewBox="0 0 24 24"
                                width="17"
                                height="17"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d={symbols[value]} />
                            </svg>
                            {value}
                        </label>
                    ))}
                </div>
            </fieldset>
            <fieldset>
                <legend>Color palette</legend>
                <div className={s.palettes}>
                    {palettes.map((value) => (
                        <label key={value}>
                            <input
                                type="radio"
                                name="palette"
                                value={value}
                                checked={value === palette}
                                onChange={() => setSaved(setPalette(value))}
                            />
                            <Preview palette={value} />
                            <span className={s.caption}>
                                {value}
                                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
                                    <circle cx="9" cy="9" r="8" stroke="currentColor" />
                                    <path d="m5 9 3 3 5-6" stroke="currentColor" strokeWidth="2" />
                                </svg>
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>
            <div className={s.footer}>
                <Button
                    size="medium"
                    variant="secondary"
                    disabled={mode === 'system' && palette === 'mono'}
                    focusableWhenDisabled
                    onClick={() => {
                        const modeSaved = setMode('system');
                        setSaved(setPalette('mono') && modeSaved);
                    }}
                >
                    Reset to defaults
                </Button>
            </div>
        </div>
    );
}

export function Appearance() {
    return <Private title="Appearance">{() => <AppearanceSettings />}</Private>;
}
