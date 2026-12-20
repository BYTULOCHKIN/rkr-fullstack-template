import { Private } from './Private';

export function Appearance() {
    return (
        <Private title="Appearance">
            {() => (
                <p>
                    Choose Light, Dark or System from the Color theme menu at the top of the page. Your choice is saved
                    in this browser.
                </p>
            )}
        </Private>
    );
}
