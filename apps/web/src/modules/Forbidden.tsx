import { Shell } from './Shell';

export function Forbidden() {
    return (
        <Shell title="Access denied">
            <p>Your account does not have access to this page.</p>
            <a href="/">Return home</a>
        </Shell>
    );
}
