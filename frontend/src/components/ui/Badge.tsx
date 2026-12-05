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
    emerald: 'bg-emerald-500/12 text-emerald-700 border-emerald-400/30',
    amber: 'bg-amber-500/14 text-amber-800 border-amber-400/30',
    blue: 'bg-[#0071E3]/12 text-[#0066cc] border-[#0071E3]/25',
    red: 'bg-red-500/12 text-red-700 border-red-400/30',
    purple: 'bg-purple-500/12 text-purple-700 border-purple-400/30',
    neutral: 'bg-white/65 text-[#1d1d1f]/70 border-white/80',
    demo: 'bg-amber-500/12 text-amber-800 border-amber-500/35 border-dashed font-semibold',
  };

  const sizeStyles = {
    sm: 'text-[10.5px] px-2.5 py-0.5',
    md: 'text-[11px] px-3 py-1',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium rounded-full border backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] tracking-[-0.01em] ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
