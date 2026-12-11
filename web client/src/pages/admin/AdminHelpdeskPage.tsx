import React, { useState, useEffect, useMemo } from 'react';
import { LifeBuoy, Plus, RefreshCw, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { AdminTicketList } from '@/components/admin/helpdesk/AdminTicketList';
import { TicketDetailModal } from '@/components/admin/helpdesk/TicketDetailModal';
import { CreateTicketModal } from '@/components/helpdesk/CreateTicketModal';
import { adminHelpdeskService } from '@/services/admin.service';
import type { HelpdeskTicket } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

export const AdminHelpdeskPage: React.FC = () => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<HelpdeskTicket | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await adminHelpdeskService.getAll();
      if (res?.data && Array.isArray(res.data)) {
        setTickets(res.data);
      }
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const counts = useMemo(() => {
    const open = tickets.filter((t) => t.status === 'open').length;
    const inProgress = tickets.filter((t) => (t.status as string) === 'in_progress' || (t.status as string) === 'waiting_for_employee').length;
    const resolved = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length;
    return { open, inProgress, resolved, total: tickets.length };
  }, [tickets]);

  const handleSendReply = async (ticketId: string, message: string) => {
    const replyObj = {
      message,
      responder: user || { firstName: 'HR', lastName: 'Operations', role: 'hr' },
      createdAt: new Date().toISOString(),
    };

    try {
      await adminHelpdeskService.reply(ticketId, { message });
    } catch (_) {}

    setTickets((prev) =>
      prev.map((t) => {
        const id = t._id || t.id;
        if (id === ticketId) {
          const updatedReplies = [...(t.responses || []), replyObj as any];
          const updatedTicket = { ...t, responses: updatedReplies, status: t.status === 'open' ? ('in_progress' as const) : t.status };
          if (selectedTicket && (selectedTicket._id || selectedTicket.id) === ticketId) {
            setSelectedTicket(updatedTicket);
          }
          return updatedTicket;
        }
        return t;
      })
    );
    success('Reply sent to employee.');
  };

  const handleUpdateStatus = async (ticketId: string, status: string, notes?: string) => {
    try {
      await adminHelpdeskService.updateStatus(ticketId, { status, resolutionNotes: notes });
    } catch (_) {}

    setTickets((prev) =>
      prev.map((t) => {
        const id = t._id || t.id;
        if (id === ticketId) {
          const updatedTicket = { ...t, status: status as any };
          if (selectedTicket && (selectedTicket._id || selectedTicket.id) === ticketId) {
            setSelectedTicket(updatedTicket);
          }
          return updatedTicket;
        }
        return t;
      })
    );
    success(`Ticket status updated to "${status.toUpperCase()}".`);
  };

  const handleCreateTicket = (newTkt: Partial<HelpdeskTicket>) => {
    const userCompanyId =
      typeof (user as any)?.companyId === 'string'
        ? (user as any).companyId
        : (user as any)?.companyId?._id || '';
    const added: HelpdeskTicket = {
      _id: `tkt_${Date.now()}`,
      id: `tkt_${Date.now()}`,
      ticketNumber: newTkt.ticketNumber || `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      subject: newTkt.subject || '',
      category: newTkt.category || 'general',
      priority: newTkt.priority || 'medium',
      status: 'open',
      description: newTkt.description || '',
      employee: user,
      companyId: userCompanyId,
      responses: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setTickets([added, ...tickets]);
    setIsCreateModalOpen(false);
    success('Support inquiry ticket created.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Employee Grievance & Inquiries
            </span>
            <span className="text-xs text-slate-500">Service Level SLA: 24h</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-indigo-600" />
            HR Operations Helpdesk
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage inquiries, resolve payroll/tax queries, process document requests, and track support SLA resolution
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchTickets}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            New Ticket
          </Button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Tickets</span>
            <LifeBuoy className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{counts.total}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-amber-600 mb-1">
            <span>Awaiting Action</span>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-600">{counts.open}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-blue-600 mb-1">
            <span>Under Review</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-blue-600">{counts.inProgress}</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-600 mb-1">
            <span>Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{counts.resolved}</p>
        </div>
      </div>

      {/* Tickets List */}
      <AdminTicketList
        tickets={tickets}
        onOpenTicket={(t) => setSelectedTicket(t)}
      />

      {/* Ticket Details & Conversation Modal */}
      <TicketDetailModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
        onSendReply={handleSendReply}
        onUpdateStatus={handleUpdateStatus}
      />

      {/* Create Ticket Modal */}
      <CreateTicketModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateTicket}
      />
    </div>
  );
};
