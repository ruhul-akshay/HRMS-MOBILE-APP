import React from 'react';
import { getStatusBadgeVariant } from '@/utils/formatters';

interface BadgeProps {
  status?: string;
  variant?: 'primary' | 'indigo' | 'purple' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  children?: React.ReactNode;
  className?: string;
  dot?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  variant,
  children,
  className = '',
  dot = false,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };

  if (status && !variant) {
    const config = getStatusBadgeVariant(status);
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-wide border ${sizeClasses[size]} ${config.bg} ${config.border} ${className}`}
      >
        {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
        {children || config.label}
      </span>
    );
  }

  const variants = {
    primary: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
    purple: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20',
    success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    danger: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
    info: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20',
    neutral: 'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20',
  };

  const selected = variants[variant || 'neutral'];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-wide border ${sizeClasses[size]} ${selected} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
};
