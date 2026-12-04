import React from 'react';
import { Megaphone, Trash2, Clock, User } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import type { Announcement } from '@/types';
import { formatDate } from '@/utils/formatters';

interface AnnouncementCardProps {
  announcement: Announcement;
  onDelete?: (id: string) => void;
  className?: string;
}

export const AnnouncementCard: React.FC<AnnouncementCardProps> = ({
  announcement,
  onDelete,
  className = '',
}) => {
  const getPriorityBadge = (priority?: string) => {
    switch (priority) {
      case 'high':
        return <Badge variant="danger" size="sm">URGENT PRIORITY</Badge>;
      case 'medium':
        return <Badge variant="warning" size="sm">IMPORTANT</Badge>;
      default:
        return <Badge variant="indigo" size="sm">GENERAL NOTICE</Badge>;
    }
  };

  return (
    <div
      className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${className}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {announcement.title}
            </h4>
          </div>
          {getPriorityBadge(announcement.priority)}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2 whitespace-pre-wrap">
          {announcement.content}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-slate-400" />
          <span>{announcement.author || 'HR Executive'} • {formatDate(announcement.createdAt)}</span>
        </div>

        {onDelete && (
          <button
            onClick={() => {
              if (confirm(`Delete announcement "${announcement.title}"?`)) {
                onDelete(announcement.id);
              }
            }}
            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
            title="Delete Announcement"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
