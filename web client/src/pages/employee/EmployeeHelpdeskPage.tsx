import React, { useState, useEffect } from 'react';
import { LifeBuoy, Plus, RefreshCw, MessageSquare, Clock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { CreateTicketModal } from '@/components/helpdesk/CreateTicketModal';
import { TicketDetailModal } from '@/components/admin/helpdesk/TicketDetailModal';
import { employeeHelpdeskService } from '@/services/employee.service';
import { formatDate } from '@/utils/formatters';
import type { HelpdeskTicket } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

export const EmployeeHelpdeskPage: React.FC = () => {
  const { user } = useAuth();
  const { success } = useToast();
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<HelpdeskTicket | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await employeeHelpdeskService.getMyTickets();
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

  const handleCreateTicket = async (ticketData: Partial<HelpdeskTicket>) => {
    try {
      await employeeHelpdeskService.create(ticketData);
      const newTkt: HelpdeskTicket = {
        _id: `tkt_${Date.now()}`,
        id: `tkt_${Date.now()}`,
        ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
        subject: ticketData.subject || '',
        category: ticketData.category || 'general',
        priority: ticketData.priority || 'medium',
        status: 'open',
        description: ticketData.description || '',
        employee: user,
        companyId: 'comp_akshay_001',
        responses: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setTickets([newTkt, ...tickets]);
      success('Support inquiry ticket submitted! HR SLA is 24 hours.');
    } catch {
      const newTkt: HelpdeskTicket = {
        _id: `tkt_${Date.now()}`,
        id: `tkt_${Date.now()}`,
        ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
        subject: ticketData.subject || '',
        category: ticketData.category || 'general',
        priority: ticketData.priority || 'medium',
        status: 'open',
        description: ticketData.description || '',
        employee: user,
        companyId: 'comp_akshay_001',
        responses: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setTickets([newTkt, ...tickets]);
      success('Support inquiry ticket submitted!');
    } finally {
      setIsCreateModalOpen(false);
    }
  };

  const handleSendReply = async (ticketId: string, message: string) => {
    const replyObj = {
      message,
      responder: user || { firstName: 'Akshay', lastName: 'User', role: 'employee' },
      createdAt: new Date().toISOString(),
    };

    try {
      await employeeHelpdeskService.reply(ticketId, message);
    } catch (_) {}

    setTickets((prev) =>
      prev.map((t) => {
        const id = t._id || t.id;
        if (id === ticketId) {
          const updatedReplies = [...(t.responses || []), replyObj as any];
          const updatedTicket = { ...t, responses: updatedReplies };
          if (selectedTicket && (selectedTicket._id || selectedTicket.id) === ticketId) {
            setSelectedTicket(updatedTicket);
          }
          return updatedTicket;
        }
        return t;
      })
    );
    success('Reply posted.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Internal Support
            </span>
            <span className="text-xs text-slate-500">HR Operations SLA: 24h</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-indigo-600" />
            Employee Helpdesk & Grievances
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit inquiries regarding payroll slips, EPF deductions, workplace facilities, and track resolution status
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
            Raise Ticket
          </Button>
        </div>
      </div>

      {/* Tickets List */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
          My Active & Past Support Inquiries
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 -my-2">
          {tickets.map((tkt) => (
            <div
              key={tkt._id || tkt.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 rounded-2xl p-2 -mx-2 transition-colors cursor-pointer"
              onClick={() => setSelectedTicket(tkt)}
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400">
                    {tkt.ticketNumber}
                  </span>
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                    {tkt.subject}
                  </span>
                  <Badge
                    variant={tkt.status === 'open' ? 'warning' : tkt.status === 'resolved' ? 'success' : 'info'}
                    size="sm"
                  >
                    {tkt.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-1 line-clamp-1">{tkt.description}</p>
                <div className="text-[10px] text-slate-400 mt-1">
                  Category: {tkt.category} • Priority: {tkt.priority?.toUpperCase()} • {formatDate(tkt.createdAt)}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<MessageSquare className="w-3.5 h-3.5" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTicket(tkt);
                  }}
                >
                  View Thread ({tkt.responses?.length || 0})
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ticket Details & Conversation Thread Modal */}
      <TicketDetailModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
        onSendReply={handleSendReply}
        onUpdateStatus={async () => {}}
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
