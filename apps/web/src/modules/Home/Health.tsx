import { health } from '@rkr/contracts';
import { useQuery } from '@tanstack/react-query';
import { request } from '@/lib/http';

export function Health() {
    const check = useQuery({
        queryKey: ['health'],
        queryFn: ({ signal }) => request('health/live', health, { signal, timeout: 3000 }),
        retry: false,
        throwOnError: false,
        refetchInterval: 30000,
    });
    return <p role="status">{check.isPending ? 'Checking API…' : check.isError ? 'API offline' : 'API online'}</p>;
}
