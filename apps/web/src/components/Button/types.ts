import type { Button as Primitive } from '@base-ui/react/button';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link' | 'icon';
export type ButtonSize = 'big' | 'medium' | 'small';
type Name = { 'aria-label': string } | { 'aria-labelledby': string };
export type ButtonProps = Omit<React.ComponentProps<typeof Primitive>, 'className'> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    className?: string;
    loading?: boolean;
} & ({ isIcon?: false } | ({ isIcon: true } & Name));
export type IconButtonProps = Omit<ButtonProps, 'isIcon'> & Name;
