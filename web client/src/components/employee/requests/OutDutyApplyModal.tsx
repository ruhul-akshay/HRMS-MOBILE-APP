import React, { useState } from 'react';
import { MapPin, Briefcase, Send } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import type { OutDutyRequest } from '@/types';

interface OutDutyApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: Partial<OutDutyRequest>) => Promise<void>;
}

export const OutDutyApplyModal: React.FC<OutDutyApplyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [dutyType, setDutyType] = useState<OutDutyRequest['dutyType']>('client_visit');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [transportMode, setTransportMode] = useState('Office Vehicle');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !location.trim() || !purpose.trim()) return;

    try {
      setLoading(true);
      await onSubmit({
        dutyType,
        clientName: clientName.trim(),
        location: location.trim(),
        startDate,
        endDate,
        transportMode,
        purpose: purpose.trim(),
        status: 'pending_manager',
        approvalStage: 'manager',
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Request Out-Duty Visit Pass"
      description="2-tier approval workflow: Manager client verification followed by HR attendance adjustment"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Duty Category
            </label>
            <select
              value={dutyType}
              onChange={(e) => setDutyType(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
            >
              <option value="client_visit">Client Site Visit</option>
              <option value="business_travel">Outstation Business Travel</option>
              <option value="conference">Industry Conference / Summit</option>
              <option value="field_work">Field Operations / Inspection</option>
              <option value="training">External Corporate Training</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Client / Organization Name
            </label>
            <input
              type="text"
              placeholder="e.g. Tata Consultancy Services, Infosys"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Destination Location & City
            </label>
            <input
              type="text"
              placeholder="e.g. Electronic City, Bengaluru"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mode of Travel
            </label>
            <select
              value={transportMode}
              onChange={(e) => setTransportMode(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
            >
              <option value="Office Vehicle">Office Vehicle</option>
              <option value="Cab / Taxi">Cab / Taxi (Uber/Ola)</option>
              <option value="Own Car / Bike">Own Vehicle (Fuel Reimbursement)</option>
              <option value="Flight">Domestic Flight</option>
              <option value="Train">Express Train</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Purpose & Agenda of Visit
          </label>
          <textarea
            rows={3}
            placeholder="Describe deliverables, client meetings, or project milestones..."
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            required
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            icon={<Send className="w-4 h-4" />}
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Visit Request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
