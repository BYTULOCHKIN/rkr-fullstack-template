import type { Client } from '@rkr/contracts';
import { useRef, useState } from 'react';
import { can } from '@rkr/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clientsKey, clientsOptions } from '@/services/clients';
import { useSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Assignment } from '../Assignment';
import { Private } from '../Private';
import { ClientDialog } from './ClientDialog';
import s from './clients.module.css';
import { ContactArt } from './ContactArt';

function Contact({ client }: { client: Client }) {
    const [mailbox, domain] = client.email.split('@');
    return (
        <span className={s.contact}>
            {client.email && (
                <a href={'mailto:' + client.email}>
                    {mailbox}@<wbr />
                    {domain}
                </a>
            )}
            {client.phone && <span>{client.phone}</span>}
            {!client.email && !client.phone && <span>No contact details</span>}
        </span>
    );
}

export function Directory({ userId }: { userId: string }) {
    const space = useSpace();
    const cache = useQueryClient();
    const [search, setSearch] = useState('');
    const [q, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [message, setMessage] = useState('');
    const list = useQuery({ ...clientsOptions(space, userId, q, page), enabled: can(space, 'clients', 'read') });
    const data = list.data;
    const empty = data?.items.length === 0 && !q && page === 1 && !list.isError;
    const region = useRef<HTMLElement>(null);
    function searchFor(value: string) {
        setSearch(value);
        setQuery(value.trim());
        setPage(1);
        setMessage('');
    }
    function saved(action: 'add' | 'edit' | 'delete') {
        if (action === 'add') searchFor('');
        else if (action === 'delete' && data?.items.length === 1 && page > 1) setPage(page - 1);
        setMessage(action === 'delete' ? 'Client deleted.' : action === 'edit' ? 'Client updated.' : 'Client added.');
        void cache.invalidateQueries({ queryKey: clientsKey(userId) });
        if (action !== 'edit') region.current?.focus();
    }
    if (!can(space, 'clients', 'read')) return <p role="alert">Access denied</p>;
    return (
        <section ref={region} className={s.directory} aria-label="Client directory" tabIndex={-1}>
            <span role="status" className="sr-only">
                {list.isPending ? 'Loading clients…' : message}
            </span>
            {list.isPending && <p>Loading clients…</p>}
            {list.isError && (
                <div className={s.status} role="alert">
                    Could not load clients.
                    <Button variant="secondary" size="small" onClick={() => void list.refetch()}>
                        Retry
                    </Button>
                </div>
            )}
            {empty && (
                <div className={s.empty}>
                    <ContactArt />
                    <h2>No clients yet</h2>
                    {can(space, 'clients', 'create') && (
                        <p>Add your first client to keep their contact details in one place.</p>
                    )}
                    {can(space, 'clients', 'create') && <ClientDialog action="add" onSaved={saved} />}
                </div>
            )}
            {!empty && (data || q || page > 1) && (
                <>
                    <div className={s.toolbar}>
                        <form
                            role="search"
                            className={s.search}
                            onSubmit={(e) => {
                                e.preventDefault();
                                searchFor(search);
                            }}
                        >
                            <label>
                                <span className="sr-only">Search clients</span>
                                <input
                                    type="search"
                                    placeholder="Search clients…"
                                    maxLength={100}
                                    value={search}
                                    onChange={(e) => {
                                        setSearch(e.target.value);
                                        if (!e.target.value) searchFor('');
                                    }}
                                />
                            </label>
                            <Button variant="secondary" size="medium" type="submit">
                                Search
                            </Button>
                        </form>
                        {can(space, 'clients', 'create') && <ClientDialog action="add" onSaved={saved} />}
                    </div>
                    {q && (
                        <div className={s.filter}>
                            Results for “{q}”{' '}
                            <Button size="small" variant="link" onClick={() => searchFor('')}>
                                Clear search
                            </Button>
                        </div>
                    )}
                    {data &&
                        !list.isError &&
                        (data.items.length === 0 ? (
                            <p className={s.status} role="status">
                                No matching clients.
                            </p>
                        ) : (
                            <table className={s.table}>
                                <caption className="sr-only">Clients</caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Client</th>
                                        <th scope="col" className={s.details}>
                                            Contact details
                                        </th>
                                        <th scope="col">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.items.map((client) => (
                                        <tr key={client.id}>
                                            <th scope="row">
                                                <div className={s.person}>
                                                    <span className={s.avatar} aria-hidden="true">
                                                        {Array.from(client.name)[0].toUpperCase()}
                                                    </span>
                                                    <div>
                                                        <strong>{client.name}</strong>
                                                        <Assignment resource="clients" record={client} />
                                                        {client.company && (
                                                            <span className={s.company}>{client.company}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className={s.mobile}>
                                                    <Contact client={client} />
                                                </div>
                                            </th>
                                            <td className={s.details}>
                                                <Contact client={client} />
                                            </td>
                                            <td>
                                                <div className={s.actions}>
                                                    {can(space, 'clients', 'update') && (
                                                        <ClientDialog action="edit" client={client} onSaved={saved} />
                                                    )}
                                                    {can(space, 'clients', 'delete') && (
                                                        <ClientDialog action="delete" client={client} onSaved={saved} />
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ))}
                    {(page > 1 || data?.hasMore) && (
                        <nav className={s.buttons} aria-label="Client pages">
                            <Button
                                variant="secondary"
                                size="small"
                                disabled={page === 1 || list.isPending}
                                onClick={() => setPage(page - 1)}
                            >
                                Previous
                            </Button>
                            <span>Page {page}</span>
                            <Button
                                variant="secondary"
                                size="small"
                                disabled={!data?.hasMore}
                                onClick={() => setPage(page + 1)}
                            >
                                Next
                            </Button>
                        </nav>
                    )}
                </>
            )}
        </section>
    );
}
export function Clients() {
    return <Private title="Clients">{({ user }) => <Directory key={user.id} userId={user.id} />}</Private>;
}
