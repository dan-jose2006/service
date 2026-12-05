import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center max-w-full font-medium tracking-[-0.01em] rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.96] select-none text-center leading-snug';

  const variantStyles = {
    primary: 'liquid-glass-cta hover:brightness-105',
    secondary: 'liquid-glass-pill text-[#1d1d1f] hover:brightness-105',
    outline:
      'bg-white/55 hover:bg-white/80 backdrop-blur-xl text-[#1d1d1f] border border-white/80 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.04)]',
    danger:
      'bg-[#FF3B30]/12 hover:bg-[#FF3B30]/18 backdrop-blur-xl text-[#D70015] border border-[#FF3B30]/25 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.6)]',
    ghost:
      'bg-transparent hover:bg-white/50 text-[#1d1d1f]/65 hover:text-[#1d1d1f]',
  };

  const sizeStyles = {
    sm: 'text-xs px-4 py-1.5 gap-1.5 min-h-[32px]',
    md: 'text-[13px] px-5 py-2.5 gap-2 min-h-[38px]',
    lg: 'text-sm px-6 py-3 gap-2.5 min-h-[44px]',
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        icon && <span className="inline-flex shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
};
