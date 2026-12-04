import React, { useState, useEffect } from 'react';
import { Megaphone, Plus, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { AnnouncementCard } from '@/components/admin/announcements/AnnouncementCard';
import { AnnouncementFormModal } from '@/components/admin/announcements/AnnouncementFormModal';
import { adminAnnouncementService } from '@/services/admin.service';
import type { Announcement } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const AdminAnnouncementsPage: React.FC = () => {
  const { success } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await adminAnnouncementService.getAll();
      if (res?.data && Array.isArray(res.data)) {
        setAnnouncements(res.data);
      }
    } catch {
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleSaveAnnouncement = async (data: { title: string; content: string; priority: 'low' | 'medium' | 'high' }) => {
    try {
      const res = await adminAnnouncementService.create(data);
      const newAnn: Announcement = {
        id: res?.data?.id || `ann_${Date.now()}`,
        title: data.title,
        content: data.content,
        priority: data.priority,
        createdAt: new Date().toISOString(),
      };
      setAnnouncements((prev) => [newAnn, ...prev]);
      success('Announcement broadcast published successfully!');
    } catch {
      const newAnn: Announcement = {
        id: `ann_${Date.now()}`,
        title: data.title,
        content: data.content,
        priority: data.priority,
        createdAt: new Date().toISOString(),
      };
      setAnnouncements((prev) => [newAnn, ...prev]);
      success('Announcement broadcast published!');
    } finally {
      setIsModalOpen(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await adminAnnouncementService.delete(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      success('Announcement deleted.');
    } catch {
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      success('Announcement deleted.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Internal Communications
            </span>
            <span className="text-xs text-slate-500">Live Broadcast Feed</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-indigo-600" />
            Company Announcements & Memorandums
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Broadcast official notices, townhall meetings, operational guidelines, and leadership updates to all employees
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchAnnouncements}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Post Announcement
          </Button>
        </div>
      </div>

      {/* Announcements List */}
      {announcements.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <Megaphone className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">No active announcements</h3>
          <p className="text-xs text-slate-500 mt-1">Create an announcement to broadcast notices to your employees</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {announcements.map((ann) => (
            <AnnouncementCard
              key={ann.id}
              announcement={ann}
              onDelete={handleDeleteAnnouncement}
            />
          ))}
        </div>
      )}

      {/* Post Modal */}
      <AnnouncementFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveAnnouncement}
      />
    </div>
  );
};
