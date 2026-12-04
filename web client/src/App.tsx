import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider, useAuth, getRedirectPathForUser } from '@/contexts/AuthContext';
import { RealtimeProvider } from '@/contexts/RealtimeContext';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { EmployeesPage } from '@/pages/admin/EmployeesPage';
import { EmployeeDetailPage } from '@/pages/admin/EmployeeDetailPage';
import { AdminAttendancePage } from '@/pages/admin/AdminAttendancePage';
import { AdminAttendanceRulesPage } from '@/pages/admin/AdminAttendanceRulesPage';
import { AdminLeavesApprovalsPage } from '@/pages/admin/AdminLeavesApprovalsPage';
import { AdminLeaveManagementPage } from '@/pages/admin/AdminLeaveManagementPage';
import { AdminPayrollPage } from '@/pages/admin/AdminPayrollPage';
import { AdminDepartmentsPage } from '@/pages/admin/AdminDepartmentsPage';
import { AdminDesignationsPage } from '@/pages/admin/AdminDesignationsPage';
import { AdminHolidaysPage } from '@/pages/admin/AdminHolidaysPage';
import { AdminAnnouncementsPage } from '@/pages/admin/AdminAnnouncementsPage';
import { AdminHelpdeskPage } from '@/pages/admin/AdminHelpdeskPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminRolesPermissionsPage } from '@/pages/admin/AdminRolesPermissionsPage';
import { AdminSubscriptionPage } from '@/pages/admin/AdminSubscriptionPage';
import { AdminPoliciesPage } from '@/pages/admin/AdminPoliciesPage';
import { AdminModulesPage } from '@/pages/admin/AdminModulesPage';
import { AdminFeatureManagementPage } from '@/pages/admin/AdminFeatureManagementPage';
import { AdminAuditLogPage } from '@/pages/admin/AdminAuditLogPage';
import { AdminDocumentsPage } from '@/pages/admin/AdminDocumentsPage';
import { EmployeeDashboardPage } from '@/pages/employee/EmployeeDashboardPage';
import { EmployeeAttendancePage } from '@/pages/employee/EmployeeAttendancePage';
import { EmployeeLeavesPage } from '@/pages/employee/EmployeeLeavesPage';
import { EmployeePayslipsPage } from '@/pages/employee/EmployeePayslipsPage';
import { EmployeeRequestsPage } from '@/pages/employee/EmployeeRequestsPage';
import { EmployeeDocumentsPage } from '@/pages/employee/EmployeeDocumentsPage';
import { EmployeeHelpdeskPage } from '@/pages/employee/EmployeeHelpdeskPage';
import { EmployeePoliciesPage } from '@/pages/employee/EmployeePoliciesPage';
import { EmployeeProfilePage } from '@/pages/employee/EmployeeProfilePage';
import { SuperAdminDashboardPage } from '@/pages/superadmin/SuperAdminDashboardPage';
import { AppLayout } from '@/components/layout/AppLayout';

function RootRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-9 h-9 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getRedirectPathForUser(user)} replace />;
}

function LoginRoute() {
  return <LoginPage />;
}

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-9 h-9 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout />;
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <RealtimeProvider>
            <BrowserRouter>
            <Routes>
              {/* Default Root Redirects to /login when unauthenticated */}
              <Route path="/" element={<RootRedirect />} />

              {/* Login Page */}
              <Route path="/login" element={<LoginRoute />} />

              {/* Public password-reset pages (no auth required) */}
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ForgotPasswordPage />} />

              {/* Authenticated Layout and Pages */}
              <Route element={<ProtectedRoute />}>
                {/* Admin Management Routes */}
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/employees" element={<EmployeesPage />} />
                <Route path="/admin/employees/:id" element={<EmployeeDetailPage />} />
                <Route path="/admin/attendance" element={<AdminAttendancePage />} />
                <Route path="/admin/attendance-rules" element={<AdminAttendanceRulesPage />} />
                <Route path="/admin/leave-management" element={<AdminLeaveManagementPage />} />
                <Route path="/admin/leaves" element={<AdminLeaveManagementPage />} />
                <Route path="/admin/payroll" element={<AdminPayrollPage />} />
                <Route path="/admin/departments" element={<AdminDepartmentsPage />} />
                <Route path="/admin/designations" element={<AdminDesignationsPage />} />
                <Route path="/admin/holidays" element={<AdminHolidaysPage />} />
                <Route path="/admin/announcements" element={<AdminAnnouncementsPage />} />
                <Route path="/admin/helpdesk" element={<AdminHelpdeskPage />} />
                <Route path="/admin/reports" element={<AdminReportsPage />} />
                <Route path="/admin/roles-permissions" element={<AdminRolesPermissionsPage />} />
                <Route path="/admin/subscription" element={<AdminSubscriptionPage />} />
                <Route path="/admin/policies" element={<AdminPoliciesPage />} />
                <Route path="/admin/modules" element={<AdminModulesPage />} />
                <Route path="/admin/features" element={<AdminFeatureManagementPage />} />
                <Route path="/admin/audit-logs" element={<AdminAuditLogPage />} />
                <Route path="/admin/documents" element={<AdminDocumentsPage />} />

                {/* HR Operations Routes */}
                <Route path="/hr" element={<AdminDashboardPage />} />
                <Route path="/hr/employees" element={<EmployeesPage />} />
                <Route path="/hr/employees/:id" element={<EmployeeDetailPage />} />
                <Route path="/hr/managers" element={<EmployeesPage />} />
                <Route path="/hr/attendance" element={<AdminAttendancePage />} />
                <Route path="/hr/attendance-rules" element={<AdminAttendanceRulesPage />} />
                <Route path="/hr/leave-management" element={<AdminLeaveManagementPage />} />
                <Route path="/hr/leaves" element={<AdminLeaveManagementPage />} />
                <Route path="/hr/payroll" element={<AdminPayrollPage />} />
                <Route path="/hr/departments" element={<AdminDepartmentsPage />} />
                <Route path="/hr/holidays" element={<AdminHolidaysPage />} />
                <Route path="/hr/announcements" element={<AdminAnnouncementsPage />} />
                <Route path="/hr/helpdesk" element={<AdminHelpdeskPage />} />
                <Route path="/hr/reports" element={<AdminReportsPage />} />
                <Route path="/hr/policies" element={<AdminPoliciesPage />} />
                <Route path="/hr/documents" element={<AdminDocumentsPage />} />
                <Route path="/hr/*" element={<AdminDashboardPage />} />

                {/* Employee Self-Service Routes */}
                <Route path="/employee" element={<EmployeeDashboardPage />} />
                <Route path="/employee/attendance" element={<EmployeeAttendancePage />} />
                <Route path="/employee/leaves" element={<EmployeeLeavesPage />} />
                <Route path="/employee/payslips" element={<EmployeePayslipsPage />} />
                <Route path="/employee/requests" element={<EmployeeRequestsPage />} />
                <Route path="/employee/documents" element={<EmployeeDocumentsPage />} />
                <Route path="/employee/helpdesk" element={<EmployeeHelpdeskPage />} />
                <Route path="/employee/policies" element={<EmployeePoliciesPage />} />
                <Route path="/employee/profile" element={<EmployeeProfilePage />} />
                <Route path="/employee/*" element={<EmployeeDashboardPage />} />

                {/* Super Admin Platform Console */}
                <Route path="/super-admin" element={<SuperAdminDashboardPage />} />
                <Route path="/super-admin/*" element={<SuperAdminDashboardPage />} />
              </Route>

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </RealtimeProvider>
      </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
