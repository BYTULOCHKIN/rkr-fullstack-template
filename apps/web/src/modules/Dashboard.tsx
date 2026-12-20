import { Private } from './Private';

export function Dashboard() {
    return <Private title="Dashboard">{({ user }) => <p>Welcome, {user.name}.</p>}</Private>;
}
