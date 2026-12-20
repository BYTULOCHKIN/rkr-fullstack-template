import { useLayoutEffect } from 'react';
import { useAnimate } from 'motion/react-mini';

export function useEntrance(distance: number, duration: number) {
    const [ref, animate] = useAnimate<HTMLDivElement>();
    useLayoutEffect(() => {
        if (!ref.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const controls = animate(
            ref.current,
            { transform: ['translateY(' + distance + 'px)', 'translateY(0px)'] },
            { duration, ease: 'easeOut' }
        );
        return () => controls.cancel();
    }, [ref, animate, distance, duration]);
    return ref;
}
