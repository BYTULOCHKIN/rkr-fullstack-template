import { joinInput } from '@rkr/contracts';

const key = 'pending-invitation';
export function invitationToken() {
    const fragment = location.pathname === '/join' ? location.hash.slice(1) : '';
    try {
        return joinInput.safeParse({ token: fragment || sessionStorage.getItem(key) }).data?.token;
    } catch {
        return joinInput.safeParse({ token: fragment }).data?.token;
    }
}
export function rememberInvite(token?: string) {
    try {
        if (token) sessionStorage.setItem(key, token);
        else sessionStorage.removeItem(key);
        if (location.hash) history.replaceState(history.state, '', '/join');
    } catch {
        /* The email link can be reopened after signing in. */
    }
}
export function joining() {
    return Boolean(invitationToken()) || new URLSearchParams(location.search).get('next') === '/join';
}
export const signinPath = () => (joining() ? '/sign-in?next=/join' : '/sign-in');
