import React, { useState } from 'react';
import {
  LifeBuoy,
  Send,
  CheckCircle2,
  Clock,
  User,
  Shield,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { HelpdeskTicket } from '@/types';
import { formatDate } from '@/utils/formatters';

interface TicketDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: HelpdeskTicket | null;
  onSendReply: (ticketId: string, message: string) => Promise<void>;
  onUpdateStatus: (ticketId: string, status: string, notes?: string) => Promise<void>;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({
  isOpen,
  onClose,
  ticket,
  onSendReply,
  onUpdateStatus,
}) => {
  const [replyMessage, setReplyMessage] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(ticket?.status || 'open');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);

  if (!ticket) return null;

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    const ticketId = ticket._id || ticket.id;
    if (!ticketId) return;

    try {
      setSending(true);
      await onSendReply(ticketId, replyMessage.trim());
      setReplyMessage('');
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async () => {
    const ticketId = ticket._id || ticket.id;
    if (!ticketId) return;

    try {
      setUpdating(true);
      await onUpdateStatus(ticketId, selectedStatus, resolutionNotes.trim());
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${ticket.ticketNumber || 'Ticket'}: ${ticket.subject}`}
      description={`Category: ${(ticket.category || 'general').replace('_', ' ')} • Priority: ${ticket.priority.toUpperCase()}`}
      size="xl"
    >
      <div className="space-y-4">
        {/* Status Control Bar */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Current Lifecycle:
            </span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="px-2.5 py-1 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting_for_employee">Waiting for Employee</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleStatusChange}
            disabled={updating || selectedStatus === ticket.status}
          >
            {updating ? 'Updating...' : 'Update Status'}
          </Button>
        </div>

        {/* Initial Problem Statement */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {ticket.employee?.firstName} {ticket.employee?.lastName} (Employee)
            </span>
            <span>{formatDate(ticket.createdAt)}</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {ticket.description}
          </p>
        </div>

        {/* Message Thread History */}
        <div className="space-y-3 max-h-64 overflow-y-auto p-1">
          {ticket.responses && ticket.responses.length > 0 ? (
            ticket.responses.map((resp, idx) => {
              const isHR = resp.senderRole === 'hr' || resp.senderRole === 'admin' || resp.senderRole === 'super_admin';
              return (
                <div
                  key={resp._id || idx}
                  className={`p-3.5 rounded-2xl border text-xs max-w-lg ${
                    isHR
                      ? 'ml-auto bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900/50 text-indigo-950 dark:text-indigo-200'
                      : 'mr-auto bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1 text-[10px] text-slate-400">
                    <span className="font-bold">
                      {isHR ? 'HR Support Executive' : `${ticket.employee?.firstName || 'Employee'}`}
                    </span>
                    <span>{formatDate(resp.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{resp.message}</p>
                </div>
              );
            })
          ) : (
            <p className="text-center py-4 text-xs text-slate-400">
              No previous conversation thread. Be the first to reply.
            </p>
          )}
        </div>

        {/* Reply Input Box */}
        <form onSubmit={handleReply} className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <textarea
            rows={3}
            required
            value={replyMessage}
            onChange={(e) => setReplyMessage(e.target.value)}
            placeholder="Type your official response or resolution instructions to the employee..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="flex justify-end gap-2">
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={sending}
              icon={<Send className="w-3.5 h-3.5" />}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {sending ? 'Sending...' : 'Send Message'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
