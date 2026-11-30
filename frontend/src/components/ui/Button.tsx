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
    'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0B0F10] disabled:opacity-50 disabled:cursor-not-allowed select-none';

  const variantStyles = {
    primary:
      'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm hover:shadow-emerald-500/10 focus:ring-emerald-500 active:bg-emerald-700',
    secondary:
      'bg-[#1A2328] hover:bg-[#222E34] text-[#F3F4F6] border border-[#2D3C43] focus:ring-[#2D3C43]',
    outline:
      'bg-transparent hover:bg-[#161E22] text-[#F3F4F6] border border-[#2A353A] hover:border-[#38464E] focus:ring-emerald-500',
    danger:
      'bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/60 focus:ring-red-500',
    ghost:
      'bg-transparent hover:bg-[#161E22] text-[#9CA3AF] hover:text-[#F3F4F6] focus:ring-[#2A353A]',
  };

  const sizeStyles = {
    sm: 'text-xs px-2.5 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2 gap-2',
    lg: 'text-base px-5 py-2.5 gap-2.5',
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
