import { TicketCategory, TicketPriority, TicketStatus } from '../types';

export interface CategoryMeta {
  key: TicketCategory;
  label: string;
  icon: string;
  color: string;
  bg: string;
  description: string;
}

export const HELPDESK_CATEGORIES: CategoryMeta[] = [
  {
    key: 'payroll',
    label: 'Payroll & Salary',
    icon: 'cash-outline',
    color: '#059669',
    bg: '#D1FAE5',
    description: 'Payslips, tax deductions (TDS), reimbursements, allowances',
  },
  {
    key: 'leave_attendance',
    label: 'Leave & Attendance',
    icon: 'calendar-outline',
    color: '#4F46E5',
    bg: '#EEF2FF',
    description: 'Leave balance, punch corrections, WFH approvals',
  },
  {
    key: 'benefits',
    label: 'Benefits & Mediclaim',
    icon: 'medkit-outline',
    color: '#DB2777',
    bg: '#FCE7F3',
    description: 'Corporate health insurance, PF/ESI, corporate perks',
  },
  {
    key: 'policy_compliance',
    label: 'Policy & Compliance',
    icon: 'document-text-outline',
    color: '#D97706',
    bg: '#FEF3C7',
    description: 'Statutory rules, company handbook, grievance procedures',
  },
  {
    key: 'it_equipment',
    label: 'IT & Hardware Assets',
    icon: 'laptop-outline',
    color: '#0284C7',
    bg: '#E0F2FE',
    description: 'Laptop requisition, monitors, peripherals, software access',
  },
  {
    key: 'workplace_facilities',
    label: 'Facilities & Workplace',
    icon: 'business-outline',
    color: '#EA580C',
    bg: '#FFEDD5',
    description: 'Access cards, desk seating, cafeteria, office logistics',
  },
  {
    key: 'performance_appraisal',
    label: 'Performance & Appraisals',
    icon: 'trending-up-outline',
    color: '#8B5CF6',
    bg: '#F5F3FF',
    description: 'Annual appraisal, KPI reviews, promotion queries',
  },
  {
    key: 'general',
    label: 'General HR Inquiry',
    icon: 'help-circle-outline',
    color: '#64748B',
    bg: '#F1F5F9',
    description: 'Any other general questions or guidance from HR team',
  },
];

export const TICKET_PRIORITIES: Record<TicketPriority, { label: string; color: string; bg: string }> = {
  low: { label: 'Low', color: '#64748B', bg: '#F1F5F9' },
  medium: { label: 'Medium', color: '#D97706', bg: '#FEF3C7' },
  high: { label: 'High', color: '#EA580C', bg: '#FFEDD5' },
  urgent: { label: 'Urgent', color: '#DC2626', bg: '#FEE2E2' },
};

export const TICKET_STATUS_CONFIG: Record<
  TicketStatus,
  { label: string; color: string; bg: string; icon: string }
> = {
  open: { label: 'Open', color: '#2563EB', bg: '#DBEAFE', icon: 'ellipse' },
  in_progress: { label: 'In Progress', color: '#D97706', bg: '#FEF3C7', icon: 'time-outline' },
  waiting_for_employee: {
    label: 'Waiting for Employee',
    color: '#8B5CF6',
    bg: '#F5F3FF',
    icon: 'chatbubble-ellipses-outline',
  },
  resolved: { label: 'Resolved', color: '#16A34A', bg: '#DCFCE7', icon: 'checkmark-circle-outline' },
  closed: { label: 'Closed', color: '#475569', bg: '#E2E8F0', icon: 'lock-closed-outline' },
};

export function getCategoryMeta(key: string): CategoryMeta {
  const found = HELPDESK_CATEGORIES.find((c) => c.key === key);
  return (
    found || {
      key,
      label: key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      icon: 'help-circle-outline',
      color: '#64748B',
      bg: '#F1F5F9',
      description: 'General inquiry',
    }
  );
}
