# HRMS API Documentation

Comprehensive REST API reference for the Modernized Human Resource Management System.

- **Base URL:** `http://localhost:5000/api/v1`
- **Health Check:** `http://localhost:5000/api/health`
- **Default Authentication:** Bearer JWT in `Authorization` header (`Bearer <access_token>`)
- **Default Content-Type:** `application/json`

---

## Table of Contents
1. [Authentication & Password Management](#1-authentication--password-management)
2. [Employee & User Management](#2-employee--user-management)
3. [Attendance, Geofencing & Shift Rules](#3-attendance-geofencing--shift-rules)
4. [Attendance Regularization](#4-attendance-regularization)
5. [Leave Management & Leave Balances](#5-leave-management--leave-balances)
6. [Centralized Multi-Level Approvals Engine](#6-centralized-multi-level-approvals-engine)
7. [Payroll & Compensation](#7-payroll--compensation)
8. [Loans & Salary Advances](#8-loans--salary-advances)
9. [Expense Claims & Allowances](#9-expense-claims--allowances)
10. [Out-Duty & Field Passes](#10-out-duty--field-passes)
11. [Organization, Departments & Holidays](#11-organization-departments--holidays)
12. [Dynamic Feature Management](#12-dynamic-feature-management)
13. [System Audit Trail & Compliance](#13-system-audit-trail--compliance)
14. [Notifications & Alerts](#14-notifications--alerts)
15. [HR Helpdesk & Query System](#15-hr-helpdesk--query-system)
16. [Documents & Employee Dossier](#16-documents--employee-dossier)
17. [Statutory Policies & Live Sync](#17-statutory-policies--live-sync)
18. [Roles & Permissions Access Control](#18-roles--permissions-access-control)
19. [Company & Tenant Administration](#19-company--tenant-administration)
20. [Super Admin Platform Console](#20-super-admin-platform-console)
21. [Dashboards & Analytics](#21-dashboards--analytics)

---

## 1. Authentication & Password Management

Prefix: `/api/v1/auth` & `/api/v1/password-reset`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register initial company/admin account |
| `POST` | `/auth/login` | Public (Rate-limited: 10/15m) | Authenticate user; returns JWT access & refresh tokens |
| `POST` | `/auth/refresh-token` | Public (Rate-limited: 10/15m) | Rotate and refresh access token |
| `POST` | `/auth/logout` | Authenticated | Invalidate refresh token and end active session |
| `GET` | `/auth/me` | Authenticated | Retrieve current user profile and permissions |
| `PUT` | `/auth/change-password` | Authenticated | Change current password with old password verification |
| `POST` | `/password-reset/request` | Public (Rate-limited) | Send SHA-256 password reset link to user email |
| `POST` | `/password-reset/reset` | Public (Rate-limited) | Verify token and reset password (invalidates all sessions) |

---

## 2. Employee & User Management

Prefix: `/api/v1/users`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/users/profile` | Authenticated | Get current employee's complete profile |
| `PUT` | `/users/profile` | Authenticated | Update personal/contact profile details |
| `GET` | `/users` | Admin, HR | List company employees (search, pagination, filters) |
| `POST` | `/users` | Admin, HR | Create a new employee record with role and salary |
| `GET` | `/users/:id` | Admin, HR | Get detailed profile of an employee |
| `PUT` | `/users/:id` | Admin, HR | Update employee information, department, or manager |
| `DELETE`| `/users/:id` | Admin, HR | Deactivate / remove an employee record |

---

## 3. Attendance, Geofencing & Shift Rules

Prefix: `/api/v1/attendance` & `/api/v1/attendance-rules`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/attendance/check-in` | Authenticated | Daily punch-in (supports GPS geofencing & work mode) |
| `POST` | `/attendance/check-out` | Authenticated | Daily punch-out with automated working-hours calculation |
| `GET` | `/attendance/today` | Authenticated | Check today's punch status and shift progress |
| `GET` | `/attendance/me` | Authenticated | Monthly summary of logged-in employee's attendance |
| `GET` | `/attendance/my-history` | Authenticated | Paginated punch log history for employee |
| `GET` | `/attendance/all` | Admin, HR, Manager | Company-wide daily/monthly attendance list |
| `GET` | `/attendance/report` | Admin, HR | Comprehensive monthly attendance summary and report |
| `GET` | `/attendance-rules` | Authenticated | Get company work timings, grace period, and geofence rules |
| `PUT` | `/attendance-rules` | Admin, HR, Super Admin| Update company attendance configuration & geofencing |

---

## 4. Attendance Regularization

Prefix: `/api/v1/regularization`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/regularization` | Authenticated | Submit correction request for missing punch/status |
| `GET` | `/regularization/my` | Authenticated | List employee's regularization request history |
| `GET` | `/regularization` | Admin, HR, Super Admin| List company regularization requests |
| `PATCH`| `/regularization/:id/status`| Admin, HR, Manager | 2-stage approval/rejection (auto-updates attendance record) |

---

## 5. Leave Management & Leave Balances

Prefix: `/api/v1/leaves` & `/api/v1/leave-balances`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/leaves/apply` | Authenticated | Apply for leave (casual, sick, earned, WFH, etc.) |
| `GET` | `/leaves/my-leaves` | Authenticated | Get current employee's leave applications |
| `GET` | `/leaves/balance` | Authenticated | Get dynamic computed leave balances |
| `GET` | `/leaves` | Admin, HR, Manager | List all company leaves with filters |
| `PUT/PATCH`| `/leaves/:id/approve` | Reporting Manager / HR | Stage 1 (Manager) or Stage 2 (HR) approval (auto-deducts balance) |
| `PUT/PATCH`| `/leaves/:id/reject` | Reporting Manager / HR | Reject leave application at current stage |
| `PUT/PATCH`| `/leaves/:id/cancel` | Authenticated | Cancel pending leave application |
| `GET` | `/leave-balances/my` | Authenticated | View yearly quota and breakdown (used, pending, available) |
| `GET` | `/leave-balances` | Admin, HR, Super Admin| View leave balances for all employees in a given year |
| `GET` | `/leave-balances/:userId` | Admin, HR | View specific employee leave balance breakdown |
| `PUT` | `/leave-balances/:userId` | Admin, HR | Override / set specific leave quotas and carry-forward for an employee |
| `PATCH`| `/leave-balances/:userId/adjust` | Admin, HR | Manually adjust allocated quota (+/- delta) with audit log |
| `POST`| `/leave-balances/bulk-adjust` | Admin, HR | Bulk adjust, set quotas, or reset to defaults for team or department |
| `GET` | `/leave-balances/policy` | Admin, HR, Super Admin| Retrieve company leave and carry-forward policy configuration |
| `PUT` | `/leave-balances/policy` | Admin, HR, Super Admin| Customize carry-forward rules, max caps, eligible types, and quotas |
| `POST`| `/leave-balances/carry-forward/preview` | Admin, HR | Preview year-end carry forward calculation across all employees |
| `POST`| `/leave-balances/carry-forward/execute` | Admin, HR | Execute carry-forward rollover and credit into target year balances |

---

## 6. Centralized Multi-Level Approvals Engine

Prefix: `/api/v1/approvals`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/approvals/workflows` | Admin, HR, Super Admin| List all configured approval workflows for the company |
| `GET` | `/approvals/workflows/:requestType` | Admin, HR | Get workflow configuration for a specific module |
| `POST` | `/approvals/workflows` | Admin, Super Admin | Configure/update multi-stage workflow, SLA, and approver rules |
| `GET` | `/approvals/queue` | Manager, HR, Admin | View pending requests awaiting current user's review |
| `GET` | `/approvals/my-requests` | Authenticated | Track multi-stage progression of requests submitted by user |
| `POST` | `/approvals/:id/decision` | Authorized Approver | Approve, reject, or return request for correction |

---

## 7. Payroll & Compensation

Prefix: `/api/v1/payroll`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/payroll/my` | Authenticated | Get current employee's generated payslips |
| `GET` | `/payroll/:id` | Owner, HR, Admin | View full payslip breakdown with earnings & deductions |
| `GET` | `/payroll` | Admin, HR | List all employee payslips for a given month/year |
| `POST` | `/payroll` | Admin, HR | Generate monthly payslip for an employee |
| `GET` | `/payroll/summary` | Admin, HR | Get company payroll financial summary (gross, deductions, net) |
| `PATCH`| `/payroll/:id/publish` | Admin, HR | Publish draft payslip to employee portal |
| `PATCH`| `/payroll/:id/paid` | Admin, HR | Mark payslip as disbursed/paid with timestamp |

---

## 8. Loans & Salary Advances

Prefix: `/api/v1/loans`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/loans` | Authenticated | Apply for employee loan or salary advance |
| `GET` | `/loans/my` | Authenticated | View logged-in employee's loans and repayment schedule |
| `GET` | `/loans` | Admin, HR, Manager | List all company loan applications |
| `PATCH`| `/loans/:id/status` | Reporting Manager / HR | 2-stage approval/rejection with deduction month setting |

---

## 9. Expense Claims & Allowances

Prefix: `/api/v1/expenses` & `/api/v1/allowances`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/expenses` | Authenticated | Submit an expense reimbursement claim with receipts |
| `GET` | `/expenses/my` | Authenticated | View employee's submitted expense claims |
| `GET` | `/expenses` | Admin, HR, Super Admin| View all expense claims across the organization |
| `PATCH`| `/expenses/:id/status` | Reporting Manager / HR | Stage 1 (Manager) or Stage 2 (HR) expense approval |
| `POST` | `/allowances` | Authenticated | Submit recurring allowance claim (mobile, internet, etc.) |
| `GET` | `/allowances/my` | Authenticated | List employee's allowance claims |
| `GET` | `/allowances` | Admin, HR, Manager | List company allowance claims |
| `PATCH`| `/allowances/:id/status`| Reporting Manager / HR | Approve or reject allowance claim |

---

## 10. Out-Duty & Field Passes

Prefix: `/api/v1/out-duty`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/out-duty` | Authenticated | Apply for on-site client visit / field duty pass |
| `GET` | `/out-duty/my` | Authenticated | View logged-in employee's out-duty history |
| `GET` | `/out-duty` | Admin, HR, Manager | List company out-duty requests |
| `PATCH`| `/out-duty/:id/status` | Reporting Manager / HR | 2-stage approval (auto-marks attendance as Present/On-Duty) |

---

## 11. Organization, Departments & Holidays

Prefix: `/api/v1/departments`, `/api/v1/holidays`, `/api/v1/announcements`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/departments` | Authenticated | List active company departments |
| `POST` | `/departments` | Admin | Create a new department |
| `GET` | `/departments/:id` | Authenticated | Get department details and member count |
| `PUT` | `/departments/:id` | Admin | Update department name, head, or status |
| `DELETE`| `/departments/:id` | Admin | Delete / deactivate department |
| `GET` | `/holidays` | Authenticated | View company holiday calendar |
| `POST` | `/holidays` | Admin, HR | Add a holiday |
| `PUT` | `/holidays/:id` | Admin, HR | Update holiday details |
| `DELETE`| `/holidays/:id` | Admin, HR | Remove a holiday |
| `GET` | `/announcements` | Authenticated | View public/company announcements |
| `POST` | `/announcements` | Admin, HR | Broadcast a new announcement |
| `PUT` | `/announcements/:id` | Admin, HR | Edit an announcement |
| `DELETE`| `/announcements/:id` | Admin, HR | Delete an announcement |

---

## 12. Dynamic Feature Management

Prefix: `/api/v1/features`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/features` | Authenticated | List all modules/features with company override states |
| `GET` | `/features/:featureKey` | Authenticated | Get enabled/disabled state of a specific feature |
| `PATCH`| `/features/:featureKey/toggle` | Super Admin, Admin, HR | Toggle feature state for company with reason & audit log |
| `POST` | `/features/seed` | Super Admin | Seed/sync default feature definitions catalog |

---

## 13. System Audit Trail & Compliance

Prefix: `/api/v1/audit-logs`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/audit-logs` | Admin, HR, Super Admin| Paginated audit trail with filters (actor, module, action, date) |
| `GET` | `/audit-logs/modules`| Admin, HR, Super Admin| List distinct audited modules for filter dropdowns |

---

## 14. Notifications & Alerts

Prefix: `/api/v1/notifications`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/notifications` | Authenticated | Get user notifications feed (paginated) |
| `GET` | `/notifications/unread-count` | Authenticated | Get count of unread notifications |
| `PUT` | `/notifications/:id/read` | Authenticated | Mark a notification as read |
| `PUT` | `/notifications/mark-all-read` | Authenticated | Mark all notifications as read |

---

## 15. HR Helpdesk & Query System

Prefix: `/api/v1/helpdesk`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/helpdesk/tickets` | Authenticated | Create a helpdesk ticket with collision-free ticket ID |
| `GET` | `/helpdesk/tickets/my-tickets` | Authenticated | View employee's helpdesk tickets |
| `GET` | `/helpdesk/tickets` | Admin, HR | View and filter all company tickets |
| `GET` | `/helpdesk/tickets/:id` | Authenticated | Get ticket thread and response conversation |
| `POST` | `/helpdesk/tickets/:id/responses` | Authenticated | Reply to ticket thread |
| `PATCH`| `/helpdesk/tickets/:id/status` | Admin, HR | Update ticket status (in-progress, resolved, closed) |
| `PATCH`| `/helpdesk/tickets/:id/assign` | Admin, HR | Assign ticket to an HR agent |
| `GET` | `/helpdesk/stats` | Admin, HR | Helpdesk performance metrics |
| `GET` | `/helpdesk/hr-agents` | Admin, HR | List available HR assignees |

---

## 16. Documents & Employee Dossier

Prefix: `/api/v1/documents`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/documents` | Authenticated | Upload employee document (Locks re-uploading if verified) |
| `GET` | `/documents/my` | Authenticated | View current employee's uploaded documents |
| `GET` | `/documents/requirements/:userId?` | Authenticated | Compliance requirements status with verification/lock status |
| `GET` | `/documents/user/:userId` | Admin, HR, Manager | View complete document dossier for a specific employee |
| `DELETE`| `/documents/:id` | Authenticated | Remove document (Strictly blocks employee deletion of verified documents) |
| `GET` | `/documents` | Admin, HR | List and filter all company employee documents |
| `PATCH`| `/documents/:id/verify` | Admin, HR | Verify (locks upload) or reject (unlocks for re-upload) document |

---

## 17. Statutory Policies & Live Sync

Prefix: `/api/v1/government-policies`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/government-policies` | Authenticated | View applicable statutory government policies |
| `GET` | `/government-policies/summary` | Authenticated | Summary of active compliance policies |
| `GET` | `/government-policies/:id` | Authenticated | Detailed view of a policy |
| `POST` | `/government-policies/:id/acknowledge`| Authenticated | Record employee acknowledgement of a statutory policy |
| `POST` | `/government-policies` | Super Admin | Create new global statutory policy |
| `PUT` | `/government-policies/:id` | Super Admin | Update global policy guidelines |
| `DELETE`| `/government-policies/:id` | Super Admin | Remove statutory policy |
| `PUT` | `/government-policies/:id/company-control`| Admin, HR | Enable or disable policy adherence for company |
| `POST` | `/government-policies/sync-live` | Super Admin | Trigger live statutory policies refresh |

---

## 18. Roles & Permissions Access Control

Prefix: `/api/v1/roles-permissions`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/roles-permissions/matrix` | Admin, Super Admin | View global and company role permission matrix |
| `GET` | `/roles-permissions/users` | Admin, Super Admin | List users with their custom assigned permission overrides |
| `PUT` | `/roles-permissions/users/:id` | Admin, Super Admin | Update custom granular permission flags for a user |

---

## 19. Company & Tenant Administration

Prefix: `/api/v1/companies`, `/api/v1/plans`, `/api/v1/promocodes`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/companies/my/subscription`| Admin, HR, Manager | Get active company plan, limits, and expiry |
| `GET` | `/companies` | Super Admin | List all registered tenant organizations |
| `POST` | `/companies` | Super Admin | Provision a new tenant company |
| `GET` | `/companies/:id` | Super Admin | View tenant organization details |
| `PUT` | `/companies/:id` | Super Admin | Update company profile and settings |
| `DELETE`| `/companies/:id` | Super Admin | Remove / archive company tenant |
| `PATCH`| `/companies/:id/status` | Super Admin | Suspend or reactivate tenant company |
| `POST` | `/companies/:id/admin` | Super Admin | Provision first administrator for a company |
| `POST` | `/companies/:id/assign-plan`| Super Admin | Assign subscription plan to company |
| `GET` | `/plans` | Authenticated | View available public subscription plans |
| `POST` | `/plans/validate-promo` | Authenticated | Validate discount promotional code |
| `GET` | `/plans/all` | Super Admin | List all plans including archived |
| `POST` | `/plans` | Super Admin | Create subscription tier plan |
| `PUT` | `/plans/:id` | Super Admin | Update subscription tier plan |
| `DELETE`| `/plans/:id` | Super Admin | Delete subscription tier plan |
| `GET` | `/promocodes` | Super Admin | List promotional discount codes |
| `POST` | `/promocodes` | Super Admin | Create promotional code |
| `DELETE`| `/promocodes/:id` | Super Admin | Deactivate promotional code |

---

## 20. Super Admin Platform Console

Prefix: `/api/v1/superadmin` & `/api/health`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/superadmin/dashboard` | Super Admin | Platform-level KPI metrics (tenants, revenue, users) |
| `GET` | `/superadmin/admins` | Super Admin | List all company administrators across tenants |
| `GET` | `/superadmin/health` | Super Admin | Database & service health status |
| `GET` | `/api/health` | Public | System uptime, environment, and operational heartbeat |

---

## 21. Dashboards & Analytics

Prefix: `/api/v1/dashboard` & `/api/v1/reports`

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/dashboard/admin` | Admin, HR, Manager | Organization KPI cards (headcount, attendance, pending approvals) |
| `GET` | `/dashboard/employee` | Authenticated | Employee self-service dashboard summary |
| `GET` | `/reports/analytics` | Admin, HR | Aggregate workforce distribution and trends |
| `GET` | `/reports/summary` | Admin, HR | Headcount, absenteeism, and department breakdown summary |
