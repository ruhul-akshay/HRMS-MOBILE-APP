import User from '../models/User.js';
import Attendance from '../models/Attendance.js';
import Leave from '../models/Leave.js';
import Department from '../models/Department.js';
import Holiday from '../models/Holiday.js';
import Notification from '../models/Notification.js';
import Interview from '../models/Interview.js';
import Company from '../models/Company.js';
import Announcement from '../models/Announcement.js';
import HelpdeskTicket from '../models/HelpdeskTicket.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { formatDate } from '../utils/helpers.js';
import { LEAVE_STATUS, ATTENDANCE_STATUS, DEFAULT_LEAVE_BALANCE, ROLES } from '../config/constants.js';
import { getTenantFilter } from '../middleware/auth.js';

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;
  
  if (!isSuperAdmin && !req.companyId) {
    const userCompany = req.user?.companyId?._id || req.user?.companyId;
    if (userCompany) {
      req.companyId = userCompany;
    } else {
      const fallbackCompany = await Company.findOne();
      if (fallbackCompany) {
        req.companyId = fallbackCompany._id;
      } else {
        return res.status(403).json(ApiResponse.error('Organization context required for administrative dashboard'));
      }
    }
  }

  const tenantFilter = getTenantFilter(req);

  // 1. Total employees in the organization (all staff except platform super_admin)
  const totalEmployees = await User.countDocuments({ ...tenantFilter, role: { $ne: ROLES.SUPER_ADMIN } });
  const activeEmployees = await User.countDocuments({ ...tenantFilter, role: { $ne: ROLES.SUPER_ADMIN }, isActive: true });
  const totalDepartments = await Department.countDocuments({ ...tenantFilter, isActive: true });

  // 2. Attendance today (Date range match for start and end of current local day)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const todayAttendances = await Attendance.find({
    ...tenantFilter,
    date: { $gte: todayStart, $lt: todayEnd },
  })
    .populate('user', 'firstName lastName avatar designation employeeId email')
    .sort({ checkIn: -1, createdAt: -1 })
    .lean();

  let todayPresent = 0, todayAbsent = 0, todayLate = 0, todayWFH = 0;
  todayAttendances.forEach(a => {
    if (a.status === ATTENDANCE_STATUS.PRESENT || a.status === ATTENDANCE_STATUS.HALF_DAY) todayPresent++;
    else if (a.status === ATTENDANCE_STATUS.ABSENT) todayAbsent++;
    else if (a.status === ATTENDANCE_STATUS.LATE) {
      todayPresent++;
      todayLate++;
    }
    else if (a.status === ATTENDANCE_STATUS.WFH || a.status === ATTENDANCE_STATUS.WORK_FROM_HOME) todayWFH++;
  });

  // Count employees currently on approved leave today
  const todayOnLeave = await Leave.countDocuments({
    ...tenantFilter,
    status: LEAVE_STATUS.APPROVED,
    startDate: { $lte: todayEnd },
    endDate:   { $gte: todayStart },
  });

  const presentCount = todayPresent;
  const onLeaveCount = todayOnLeave;
  const wfhCount = todayWFH;
  const absentCount = Math.max(0, totalEmployees - (presentCount + wfhCount + onLeaveCount));
  const attendanceRate = totalEmployees > 0 ? Math.round(((presentCount + wfhCount) / totalEmployees) * 100) : 0;

  const openPositionsCount = await Interview.countDocuments({ ...tenantFilter, status: 'scheduled' });

  // 3. Pending & Recent Leaves
  const pendingLeaves = await Leave.countDocuments({ ...tenantFilter, status: LEAVE_STATUS.PENDING });
  const recentLeaves = await Leave.find({ ...tenantFilter, status: LEAVE_STATUS.PENDING })
    .populate('user', 'firstName lastName avatar designation employeeId email')
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  // 4. Recent Announcements
  const recentAnnouncements = await Announcement.find({
    ...tenantFilter,
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .lean();

  // 5. Helpdesk Ticket Statistics
  const [openTicketsCount, totalTicketsCount] = await Promise.all([
    HelpdeskTicket.countDocuments({ ...tenantFilter, status: { $in: ['open', 'in_progress', 'pending_approval'] } }),
    HelpdeskTicket.countDocuments({ ...tenantFilter }),
  ]);

  // 6. Upcoming Interviews
  const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dbInterviews = await Interview.find({ ...tenantFilter, status: 'scheduled' })
    .populate('interviewer', 'firstName lastName')
    .sort({ date: 1 })
    .limit(4);

  const upcomingInterviews = dbInterviews.map((item) => {
    const d = item.date ? new Date(item.date) : new Date();
    return {
      id:            item._id.toString(),
      _id:           item._id.toString(),
      candidateName: item.candidateName || 'Candidate',
      role:          item.role || 'Applicant',
      dateDay:       String(d.getDate()).padStart(2, '0'),
      dateMonth:     MONTH_NAMES[d.getMonth()],
      time:          item.time || '',
      round:         item.round || '',
      status:        item.status,
    };
  });

  const unreadNotifications = await Notification.countDocuments({ recipient: req.user.id, isRead: false });

  // 7. Dynamic Recent Activities from Audit Logs + Real System Events
  const rawAuditLogs = await AuditLog.find(tenantFilter)
    .populate('actor', 'firstName lastName role')
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  const auditActivities = (rawAuditLogs || []).map((log) => {
    let title = 'System Activity';
    let icon = 'notifications-outline';
    let color = '#2563EB';
    let bg = '#DBEAFE';

    const act = (log.action || '').toUpperCase();
    if (act.includes('LEAVE_APPROVED') || act.includes('APPROVE_LEAVE')) {
      title = 'Leave request approved';
      icon = 'checkmark-circle';
      color = '#16A34A';
      bg = '#DCFCE7';
    } else if (act.includes('LEAVE_REJECTED') || act.includes('REJECT_LEAVE')) {
      title = 'Leave request rejected';
      icon = 'close-circle';
      color = '#EF4444';
      bg = '#FEE2E2';
    } else if (act.includes('USER_CREATED') || act.includes('CREATE_USER')) {
      title = 'New employee onboarded';
      icon = 'person-add';
      color = '#7C3AED';
      bg = '#F5F3FF';
    } else if (act.includes('EXPENSE')) {
      title = 'Expense request processed';
      icon = 'wallet';
      color = '#F97316';
      bg = '#FFF7ED';
    } else if (act.includes('REGULARIZATION')) {
      title = 'Attendance regularized';
      icon = 'time';
      color = '#0D9488';
      bg = '#CCFBF1';
    } else if (act.includes('HELPDESK') || act.includes('TICKET')) {
      title = 'Helpdesk update';
      icon = 'chatbubbles';
      color = '#8B5CF6';
      bg = '#F5F3FF';
    } else {
      title = log.action ? log.action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : 'System Audit';
    }

    const actor = log.actorName || (log.actor ? `${log.actor.firstName || ''} ${log.actor.lastName || ''}`.trim() : 'Admin');
    const subtitle = log.targetDescription || `${actor} • ${log.module || 'Operations'}`;

    return {
      id: log._id.toString(),
      title,
      subtitle,
      icon,
      color,
      bg,
      timestamp: log.createdAt,
    };
  });

  const fallbackActivities = [];

  (recentLeaves || []).forEach((l) => {
    const userName = l.user ? `${l.user.firstName || ''} ${l.user.lastName || ''}`.trim() : 'Employee';
    const isApproved = l.status === LEAVE_STATUS.APPROVED;
    const isRejected = l.status === LEAVE_STATUS.REJECTED;
    fallbackActivities.push({
      id: `leave_${l._id}`,
      title: isApproved ? 'Leave approved' : isRejected ? 'Leave rejected' : 'Leave request submitted',
      subtitle: `${userName} • ${l.leaveType || 'Leave'} (${l.totalDays || 1}d)`,
      icon: isApproved ? 'checkmark-circle' : isRejected ? 'close-circle' : 'calendar-outline',
      color: isApproved ? '#16A34A' : isRejected ? '#EF4444' : '#D97706',
      bg: isApproved ? '#DCFCE7' : isRejected ? '#FEE2E2' : '#FEF3C7',
      timestamp: l.updatedAt || l.createdAt,
    });
  });

  (todayAttendances || []).slice(0, 4).forEach((a) => {
    const userName = a.user ? `${a.user.firstName || ''} ${a.user.lastName || ''}`.trim() : 'Employee';
    fallbackActivities.push({
      id: `att_${a._id}`,
      title: 'Employee check-in',
      subtitle: `${userName} • ${a.status || 'Present'}${a.workMode ? ` (${a.workMode})` : ''}`,
      icon: 'checkmark-done-circle',
      color: '#16A34A',
      bg: '#DCFCE7',
      timestamp: a.checkIn || a.createdAt,
    });
  });

  const [recentTickets, recentNewUsers] = await Promise.all([
    HelpdeskTicket.find(tenantFilter).populate('employee', 'firstName lastName').sort({ createdAt: -1 }).limit(3).lean(),
    User.find({ ...tenantFilter, role: { $ne: ROLES.SUPER_ADMIN } }).sort({ createdAt: -1 }).limit(3).lean(),
  ]);

  (recentTickets || []).forEach((t) => {
    const empName = t.employee ? `${t.employee.firstName || ''} ${t.employee.lastName || ''}`.trim() : 'Employee';
    fallbackActivities.push({
      id: `ticket_${t._id}`,
      title: `Helpdesk #${t.ticketNumber || String(t._id).slice(-4)} (${t.status || 'open'})`,
      subtitle: `${empName} • ${t.subject || 'Support ticket'}`,
      icon: 'chatbubbles',
      color: '#8B5CF6',
      bg: '#F5F3FF',
      timestamp: t.updatedAt || t.createdAt,
    });
  });

  (recentNewUsers || []).forEach((u) => {
    fallbackActivities.push({
      id: `user_${u._id}`,
      title: 'Employee onboarded',
      subtitle: `${u.firstName || ''} ${u.lastName || ''} • ${u.designation || u.role || 'Staff'}`,
      icon: 'person-add',
      color: '#2563EB',
      bg: '#DBEAFE',
      timestamp: u.createdAt,
    });
  });

  const combinedActivities = [...auditActivities, ...fallbackActivities]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  // 8. Dynamic Weekly Attendance Trend
  const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const trendDays = [];
  let totalPctSum = 0;
  let recordedDaysCount = 0;

  const nowTime = new Date();
  const currentDayOfWeek = nowTime.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const distToMon = (currentDayOfWeek + 6) % 7;
  const startOfMon = new Date(nowTime);
  startOfMon.setDate(nowTime.getDate() - distToMon);
  startOfMon.setHours(0, 0, 0, 0);

  const prevWeekMon = new Date(startOfMon);
  prevWeekMon.setDate(startOfMon.getDate() - 7);

  // Fetch attendances across the two-week window
  const twoWeeksAttendances = await Attendance.find({
    ...tenantFilter,
    date: { $gte: prevWeekMon, $lt: new Date(startOfMon.getTime() + 7 * 86400000) },
  }).lean();

  const countPresentInRange = (startDate, endDate) => {
    return twoWeeksAttendances.filter((a) => {
      const aDate = new Date(a.date).getTime();
      const inRange = aDate >= startDate.getTime() && aDate < endDate.getTime();
      if (!inRange) return false;
      const st = (a.status || '').toLowerCase();
      return st === 'present' || st === 'half_day' || st === 'late' || st === 'wfh' || st === 'work_from_home';
    }).length;
  };

  // Previous week average
  let prevWeekTotalPresent = 0;
  for (let i = 0; i < 5; i++) {
    const dStart = new Date(prevWeekMon);
    dStart.setDate(prevWeekMon.getDate() + i);
    dStart.setHours(0, 0, 0, 0);
    const dEnd = new Date(dStart);
    dEnd.setDate(dStart.getDate() + 1);
    prevWeekTotalPresent += countPresentInRange(dStart, dEnd);
  }
  const prevWeekAvgPct = totalEmployees > 0 
    ? Math.round((prevWeekTotalPresent / (totalEmployees * 5)) * 100) 
    : 0;

  // Current week Mon-Fri
  for (let i = 0; i < 5; i++) {
    const dStart = new Date(startOfMon);
    dStart.setDate(startOfMon.getDate() + i);
    dStart.setHours(0, 0, 0, 0);
    const dEnd = new Date(dStart);
    dEnd.setDate(dStart.getDate() + 1);

    const isFuture = dStart > nowTime;
    const isToday = dStart <= nowTime && dEnd > nowTime;

    let dayPct = 0;
    if (isToday) {
      dayPct = attendanceRate;
      totalPctSum += dayPct;
      recordedDaysCount++;
    } else if (!isFuture) {
      const pCount = countPresentInRange(dStart, dEnd);
      dayPct = totalEmployees > 0 ? Math.min(100, Math.round((pCount / totalEmployees) * 100)) : 0;
      totalPctSum += dayPct;
      recordedDaysCount++;
    } else {
      // For future days of current week, look up last week's corresponding day
      const prevDStart = new Date(prevWeekMon);
      prevDStart.setDate(prevWeekMon.getDate() + i);
      const prevDEnd = new Date(prevDStart);
      prevDEnd.setDate(prevDStart.getDate() + 1);
      const prevPCount = countPresentInRange(prevDStart, prevDEnd);
      dayPct = totalEmployees > 0 ? Math.min(100, Math.round((prevPCount / totalEmployees) * 100)) : 0;
    }

    trendDays.push({
      day: DAY_NAMES[i],
      pct: dayPct,
    });
  }

  const weeklyAverage = recordedDaysCount > 0 ? Math.round(totalPctSum / recordedDaysCount) : attendanceRate;
  const growthDiff = weeklyAverage - prevWeekAvgPct;
  const isPositiveGrowth = growthDiff >= 0;
  const trendGrowthText = prevWeekAvgPct > 0 
    ? `${growthDiff >= 0 ? '+' : ''}${growthDiff}% vs last week`
    : `${weeklyAverage}% rate`;

  const attendanceTrend = {
    weeklyAverage: `${weeklyAverage}%`,
    growthText: trendGrowthText,
    isPositive: isPositiveGrowth,
    data: trendDays,
  };

  res.status(200).json(ApiResponse.success({
    totalEmployees,
    activeEmployees,
    presentToday:        presentCount,
    onLeaveToday:        onLeaveCount,
    absentToday:         absentCount,
    wfhToday:            wfhCount,
    lateToday:           todayLate,
    attendanceRate,
    openPositions:       openPositionsCount,
    totalDepartments,
    pendingLeaves,
    leaveRequests:       recentLeaves,
    todayAttendances:    todayAttendances.slice(0, 10),
    recentAnnouncements,
    helpdeskStats: {
      openTickets:       openTicketsCount,
      totalTickets:      totalTicketsCount,
    },
    upcomingInterviews,
    unreadNotifications,
    recentActivities:    combinedActivities,
    attendanceTrend,
    role: req.user.role,
    userPermissions: req.userPermissions,
  }));
});

export const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const todayDate = formatDate(new Date());
  const attendanceToday = await Attendance.findOne({ user: req.user.id, date: todayDate });

  const currentYear = new Date().getFullYear();
  const startOfYear = new Date(currentYear, 0, 1);
  const endOfYear = new Date(currentYear, 11, 31);
  
  const approvedLeaves = await Leave.find({
    user: req.user.id,
    status: LEAVE_STATUS.APPROVED,
    startDate: { $gte: startOfYear, $lte: endOfYear }
  });

  const used = { casual: 0, sick: 0, earned: 0, wfh: 0, unpaid: 0, maternity: 0, paternity: 0 };
  approvedLeaves.forEach(l => {
    if (used[l.leaveType] !== undefined) used[l.leaveType] += l.totalDays;
  });

  const leaveBalances = Object.keys(DEFAULT_LEAVE_BALANCE).map(type => ({
    type,
    allocated: DEFAULT_LEAVE_BALANCE[type],
    used: used[type] || 0,
    remaining: Math.max(0, DEFAULT_LEAVE_BALANCE[type] - (used[type] || 0))
  }));

  const tenantFilter = getTenantFilter(req);

  const upcomingHolidays = await Holiday.find({
    ...tenantFilter,
    date: { $gte: new Date() },
    isActive: true
  }).sort({ date: 1 }).limit(3);

  const pendingLeavesCount = await Leave.countDocuments({ user: req.user.id, status: LEAVE_STATUS.PENDING });
  const unreadNotifications = await Notification.countDocuments({ recipient: req.user.id, isRead: false });

  res.status(200).json(ApiResponse.success({
    attendanceToday: attendanceToday || null,
    leaveBalances,
    upcomingHolidays,
    pendingLeavesCount,
    unreadNotifications,
    role: req.user.role,
    userPermissions: req.userPermissions,
  }));
});
