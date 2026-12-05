import React from 'react';
import { Sprout } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center p-10 text-center rounded-[24px] border border-dashed border-white/80 bg-white/45 backdrop-blur-xl ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#0071E3]/12 border border-white/80 flex items-center justify-center text-[#0066cc] mb-4 shadow-sm">
        {icon || <Sprout className="w-6 h-6" />}
      </div>
      <h4 className="text-[15px] font-semibold text-[#1d1d1f] tracking-[-0.02em] mb-1">{title}</h4>
      <p className="text-xs text-[#1d1d1f]/60 max-w-sm mb-5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
