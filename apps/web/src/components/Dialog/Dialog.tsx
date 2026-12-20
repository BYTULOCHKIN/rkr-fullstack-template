import { Dialog as Base } from '@base-ui/react/dialog';
import clsx from 'clsx';
import { useEntrance } from '@/hooks/useEntrance';
import s from './Dialog.module.css';

function Entrance({ children }: { children: React.ReactNode }) {
    const ref = useEntrance(8, 0.16);
    return <div ref={ref}>{children}</div>;
}
function Content({ children, className, ...props }: React.ComponentProps<typeof Base.Popup>) {
    return (
        <Base.Portal>
            <Base.Backdrop className={s.backdrop} />
            <Base.Popup
                className={(state) => clsx(s.popup, typeof className === 'function' ? className(state) : className)}
                {...props}
            >
                <Entrance>{children}</Entrance>
            </Base.Popup>
        </Base.Portal>
    );
}
export const Dialog = {
    Root: Base.Root,
    Trigger: Base.Trigger,
    Content,
    Title: Base.Title,
    Description: Base.Description,
    Close: Base.Close,
};
