import { Overview } from './Overview/Overview';
import { Private } from './Private';

export function Dashboard() {
    return <Private title="Dashboard">{({ user }) => <Overview userId={user.id} name={user.name} />}</Private>;
}
