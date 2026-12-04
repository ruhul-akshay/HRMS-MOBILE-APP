export function formatCurrency(amount: number = 0, currency: string = 'INR'): string {
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateString?: string | Date | null): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return String(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  } catch {
    return String(dateString);
  }
}

export function formatTime(timeString?: string | Date | null): string {
  if (!timeString) return '—';
  try {
    const d = new Date(timeString);
    if (isNaN(d.getTime())) {
      // Check if it's already HH:mm
      if (/^\d{2}:\d{2}/.test(String(timeString))) return String(timeString);
      return String(timeString);
    }
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return String(timeString);
  }
}

export function formatDateTime(dateString?: string | Date | null): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return String(dateString);
    return `${formatDate(d)} at ${formatTime(d)}`;
  } catch {
    return String(dateString);
  }
}

export function formatDuration(hours?: number): string {
  if (hours === undefined || hours === null || isNaN(hours)) return '0h 0m';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
}

export function getInitials(firstName?: string, lastName?: string): string {
  const f = (firstName || '').trim().charAt(0).toUpperCase();
  const l = (lastName || '').trim().charAt(0).toUpperCase();
  return `${f}${l}` || 'HR';
}

export function getStatusBadgeVariant(status?: string): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  const s = (status || '').toLowerCase().trim();
  switch (s) {
    case 'present':
    case 'approved':
    case 'paid':
    case 'active':
    case 'verified':
    case 'compliant':
    case 'disbursed':
    case 'resolved':
      return {
        bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-500/20',
        label: s.replace(/_/g, ' ').toUpperCase(),
      };
    case 'absent':
    case 'rejected':
    case 'canceled':
    case 'expired':
    case 'urgent':
      return {
        bg: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-500/20',
        label: s.replace(/_/g, ' ').toUpperCase(),
      };
    case 'late':
    case 'pending':
    case 'waiting_for_employee':
    case 'trial':
    case 'in_progress':
    case 'high':
      return {
        bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-500/20',
        label: s.replace(/_/g, ' ').toUpperCase(),
      };
    case 'half_day':
    case 'half day':
    case 'draft':
    case 'wfh':
    case 'work_from_home':
    case 'open':
    case 'medium':
      return {
        bg: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
        text: 'text-indigo-700 dark:text-indigo-400',
        border: 'border-indigo-500/20',
        label: s.replace(/_/g, ' ').toUpperCase(),
      };
    case 'closed':
    case 'inactive':
    case 'suspended':
    case 'low':
    default:
      return {
        bg: 'bg-slate-500/10 text-slate-700 dark:text-slate-400',
        text: 'text-slate-700 dark:text-slate-400',
        border: 'border-slate-500/20',
        label: s ? s.replace(/_/g, ' ').toUpperCase() : 'UNKNOWN',
      };
  }
}
