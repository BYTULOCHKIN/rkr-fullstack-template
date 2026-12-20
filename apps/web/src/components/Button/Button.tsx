import type { ButtonProps, IconButtonProps } from './types';
import { isValidElement } from 'react';
import { Button as Primitive } from '@base-ui/react/button';
import clsx from 'clsx';
import s from './Button.module.css';

export function Button({
    className,
    variant = 'primary',
    size = 'big',
    isIcon,
    render,
    nativeButton,
    disabled,
    loading = false,
    focusableWhenDisabled,
    children,
    'aria-disabled': ariaDisabled,
    ...props
}: ButtonProps) {
    const native =
        nativeButton ?? !(isValidElement(render) && typeof render.type === 'string' && render.type !== 'button');
    const unavailable = ariaDisabled === true || ariaDisabled === 'true';
    return (
        <Primitive
            {...props}
            render={render}
            nativeButton={native}
            disabled={disabled || loading || unavailable}
            focusableWhenDisabled={focusableWhenDisabled ?? (loading || unavailable)}
            aria-busy={loading || props['aria-busy']}
            className={clsx(s.wrap, className)}
            data-button-size={size}
            data-button-variant={variant}
            data-button-is-icon={isIcon || undefined}
        >
            {loading && <span className={s.spinner} aria-hidden="true" />}
            {children}
        </Primitive>
    );
}
export function IconButton({ variant = 'icon', ...props }: IconButtonProps) {
    return <Button {...props} variant={variant} isIcon />;
}
