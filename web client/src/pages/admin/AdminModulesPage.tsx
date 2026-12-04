import React from 'react';
import { useLocation } from 'react-router-dom';
import { AdminAttendancePage } from './AdminAttendancePage';
import { AdminAttendanceRulesPage } from './AdminAttendanceRulesPage';
import { AdminLeavesApprovalsPage } from './AdminLeavesApprovalsPage';
import { AdminPayrollPage } from './AdminPayrollPage';
import { AdminDepartmentsPage } from './AdminDepartmentsPage';
import { AdminHolidaysPage } from './AdminHolidaysPage';
import { AdminAnnouncementsPage } from './AdminAnnouncementsPage';
import { AdminHelpdeskPage } from './AdminHelpdeskPage';
import { AdminReportsPage } from './AdminReportsPage';
import { AdminRolesPermissionsPage } from './AdminRolesPermissionsPage';
import { AdminSubscriptionPage } from './AdminSubscriptionPage';
import { AdminPoliciesPage } from './AdminPoliciesPage';

export const AdminModulesPage: React.FC = () => {
  const location = useLocation();
  const path = location.pathname;
  const section = path.split('/')[2] || 'attendance';

  switch (section) {
    case 'attendance':
      return <AdminAttendancePage />;
    case 'attendance-rules':
      return <AdminAttendanceRulesPage />;
    case 'leaves':
      return <AdminLeavesApprovalsPage />;
    case 'payroll':
      return <AdminPayrollPage />;
    case 'departments':
      return <AdminDepartmentsPage />;
    case 'holidays':
      return <AdminHolidaysPage />;
    case 'announcements':
      return <AdminAnnouncementsPage />;
    case 'helpdesk':
      return <AdminHelpdeskPage />;
    case 'reports':
      return <AdminReportsPage />;
    case 'roles-permissions':
      return <AdminRolesPermissionsPage />;
    case 'subscription':
      return <AdminSubscriptionPage />;
    case 'policies':
      return <AdminPoliciesPage />;
    default:
      return <AdminAttendancePage />;
  }
};
