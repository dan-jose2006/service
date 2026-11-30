import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'emerald' | 'amber' | 'blue' | 'red' | 'purple' | 'neutral' | 'demo';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'emerald',
  size = 'md',
  className = '',
  ...props
}) => {
  const variantStyles = {
    emerald: 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60',
    amber: 'bg-amber-950/50 text-amber-300 border-amber-800/60',
    blue: 'bg-blue-950/50 text-blue-300 border-blue-800/60',
    red: 'bg-red-950/50 text-red-300 border-red-800/60',
    purple: 'bg-purple-950/50 text-purple-300 border-purple-800/60',
    neutral: 'bg-[#1A2328] text-[#9CA3AF] border-[#2A353A]',
    demo: 'bg-amber-950/40 text-amber-300 border-amber-600/70 border-dashed font-semibold tracking-wide',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
