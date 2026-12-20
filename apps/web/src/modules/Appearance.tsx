import { Private } from './Private';

export function Appearance() {
    return (
        <Private title="Appearance">
            {() => (
                <p>Use the brightness button to switch between light and dark. Your choice is saved in this browser.</p>
            )}
        </Private>
    );
}
