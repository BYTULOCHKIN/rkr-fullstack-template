import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from '@/lib/http';
import { auth } from '@/services/identity';
import { Button } from '@/components/Button/Button';
import { Private } from './Private';

export function Close() {
    const client = useQueryClient();
    const [busy, setBusy] = useState(false);
    const [error, showError] = useState(false);
    return (
        <Private title="Delete account">
            {({ user }) => (
                <>
                    <p>
                        This permanently removes {user.email}, sessions, and all personal workspaces including clients
                        and projects. Accounts in shared organizations cannot be deleted. Sign in again if your session
                        is older than 15 minutes. A sole platform administrator must appoint another administrator
                        first.
                    </p>
                    <form
                        onSubmit={async (e) => {
                            e.preventDefault();
                            setBusy(true);
                            showError(false);
                            const confirm = new FormData(e.currentTarget).get('confirm');
                            try {
                                await request('v1/me', z.object({ deleted: z.literal(true) }), {
                                    method: 'delete',
                                    json: { confirm },
                                });
                            } catch {
                                showError(true);
                                setBusy(false);
                                return;
                            }
                            client.clear();
                            try {
                                await auth.signOut();
                            } finally {
                                location.replace('/');
                            }
                        }}
                    >
                        <label>
                            Type DELETE to confirm
                            <input name="confirm" pattern="DELETE" required autoComplete="off" />
                        </label>
                        {error && (
                            <p role="alert">
                                Account could not be deleted. Check your session, shared organizations and platform
                                admin access.
                            </p>
                        )}
                        <Button type="submit" loading={busy}>
                            Permanently delete account
                        </Button>
                        <a href="/dashboard">Cancel</a>
                    </form>
                </>
            )}
        </Private>
    );
}
