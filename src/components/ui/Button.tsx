import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { buttonClass, type ButtonSize, type ButtonVariant } from './buttonClass';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon | undefined;
  children: ReactNode;
}

function Content({ icon: Icon, size, children }: Pick<CommonProps, 'icon' | 'size' | 'children'>) {
  return (
    <>
      {Icon && <Icon aria-hidden="true" className={size === 'lg' ? 'size-6' : 'size-5'} />}
      <span>{children}</span>
    </>
  );
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest}>
      <Content icon={icon} size={size}>
        {children}
      </Content>
    </button>
  );
}

export function LinkButton({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className = '',
  ...rest
}: CommonProps & LinkProps) {
  return (
    <Link className={`${buttonClass(variant, size)} ${className}`} {...rest}>
      <Content icon={icon} size={size}>
        {children}
      </Content>
    </Link>
  );
}
