import type { KeyboardEvent } from 'react';
import type { ActiveSpace } from '@/services/spaces';
import { useRef, useState } from 'react';
import { Dialog as Popover } from '@base-ui/react/dialog';
import { createdSpace } from '@rkr/contracts';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { request } from '@/lib/http';
import { chooseSpace } from '@/services/spaces';
import { Button } from '@/components/Button/Button';
import { Dialog } from '@/components/Dialog/Dialog';
import { TextField } from '@/components/Field/TextField';
import { Icon } from './Icon';
import { OrganizationAvatar } from './OrganizationAvatar';
import s from './workspace.module.css';

function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,a'));
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (/^[1-9]$/.test(event.key)) {
        const item = items[Number(event.key) - 1];
        if (item?.hasAttribute('aria-keyshortcuts')) {
            event.preventDefault();
            item.click();
        }
        return;
    }
    const next: Record<string, number> = {
        ArrowDown: (index + 1) % items.length,
        ArrowUp: index <= 0 ? items.length - 1 : index - 1,
        Home: 0,
        End: items.length - 1,
    };
    if (Object.hasOwn(next, event.key)) {
        event.preventDefault();
        items[next[event.key]].focus();
    }
}

export function Switcher({ active }: { active: ActiveSpace }) {
    const anchor = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const [adding, setAdding] = useState(false);
    const create = useMutation({
        mutationFn: (name: string) => request('v1/organizations', createdSpace, { method: 'post', json: { name } }),
        onSuccess: (result) => switchTo(result.id),
    });
    function switchTo(id: string) {
        if (id !== active.id && !chooseSpace(active.userId, id))
            toast.error('Enable browser storage to switch organizations.');
    }
    return (
        <>
            <div ref={anchor} className={s.anchor}>
                <Popover.Root modal={false}>
                    <Popover.Trigger
                        ref={trigger}
                        className={s.switcher}
                        title={active.name}
                        aria-label={'Switch organization, ' + active.name + ' ' + active.role}
                    >
                        <span className={s.mark}>
                            <OrganizationAvatar space={active} size={17} />
                        </span>
                        <span className={s.person}>
                            <strong>{active.name}</strong> <span>{active.role}</span>
                        </span>
                        <Icon name="expand" size={16} />
                    </Popover.Trigger>
                    <Popover.Portal container={anchor}>
                        <Popover.Popup className={s.organizations} finalFocus={!adding} onKeyDown={navigate}>
                            <Popover.Title className={s.caption}>Organizations</Popover.Title>
                            {active.spaces.map((space, index) => {
                                const shortcut = index < 9 ? String(index + 1) : undefined;
                                const current = space.id === active.id;
                                return (
                                    <Popover.Close
                                        key={space.id}
                                        className={s.choice}
                                        aria-current={current ? 'true' : undefined}
                                        aria-keyshortcuts={shortcut}
                                        title={space.name}
                                        onClick={() => switchTo(space.id)}
                                    >
                                        <span className={s.symbol}>
                                            <OrganizationAvatar space={space} size={14} />
                                        </span>
                                        <span className={s.name}>{space.name}</span>
                                        {current ? (
                                            <Icon name="check" size={16} />
                                        ) : (
                                            shortcut && <kbd aria-hidden="true">{shortcut}</kbd>
                                        )}
                                    </Popover.Close>
                                );
                            })}
                            <div className={s.divider} />
                            <a className={s.choice} href="/settings/organization">
                                <span className={s.symbol}>
                                    <Icon name="settings" size={16} />
                                </span>
                                Organization settings
                            </a>
                            <Popover.Close
                                className={s.choice}
                                onClick={() => {
                                    create.reset();
                                    setAdding(true);
                                }}
                            >
                                <span className={s.symbol}>
                                    <Icon name="plus" size={16} />
                                </span>
                                Add organization
                            </Popover.Close>
                        </Popover.Popup>
                    </Popover.Portal>
                </Popover.Root>
            </div>
            <Dialog.Root open={adding} onOpenChange={setAdding}>
                <Dialog.Content finalFocus={trigger}>
                    <Dialog.Title>Create organization</Dialog.Title>
                    <Dialog.Description>Set up a separate workspace for your team.</Dialog.Description>
                    <form
                        className={s.newSpace}
                        onSubmit={(event) => {
                            event.preventDefault();
                            if (!create.isPending)
                                create.mutate(String(new FormData(event.currentTarget).get('name')).trim());
                        }}
                    >
                        <TextField
                            label="Organization name"
                            name="name"
                            maxLength={80}
                            pattern={String.raw`.*\S.*`}
                            required
                        />
                        {create.isError && <p role="alert">Could not create organization. Try again.</p>}
                        <div>
                            <Dialog.Close render={<Button size="small" variant="secondary" />}>Cancel</Dialog.Close>
                            <Button size="small" type="submit" loading={create.isPending}>
                                Create organization
                            </Button>
                        </div>
                    </form>
                </Dialog.Content>
            </Dialog.Root>
        </>
    );
}
