export type ButtonVariant = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'md' | 'lg';

/** DESIGN.md: primary = green fill, 600, 48px tall, one per screen; secondary = outline. */
const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'border border-control text-text hover:bg-border',
  quiet: 'text-text hover:bg-border',
};

const SIZE: Record<ButtonSize, string> = {
  md: 'min-h-12 px-5 text-16 gap-2',
  lg: 'min-h-14 px-8 text-20 gap-3',
};

export function buttonClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return `inline-flex items-center justify-center rounded-btn font-semibold transition-colors duration-[var(--motion-fast)] ${VARIANT[variant]} ${SIZE[size]}`;
}
