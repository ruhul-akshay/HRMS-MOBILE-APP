import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, ShieldCheck, UserCheck } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { adminDepartmentService } from '@/services/admin.service';
import type { User, Department } from '@/types';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (employee: Partial<User>) => void;
}

const FALLBACK_DESIGNATIONS = [
  { _id: 'des-1', title: 'Software Engineer', department: 'Engineering' },
  { _id: 'des-2', title: 'Senior Software Engineer', department: 'Engineering' },
  { _id: 'des-3', title: 'Frontend Developer', department: 'Engineering' },
  { _id: 'des-4', title: 'Backend Engineer', department: 'Engineering' },
  { _id: 'des-5', title: 'Technical Team Lead', department: 'Engineering' },
  { _id: 'des-6', title: 'Engineering Manager', department: 'Engineering' },
  { _id: 'des-7', title: 'Product Manager', department: 'Product' },
  { _id: 'des-8', title: 'UI / UX Designer', department: 'Design' },
  { _id: 'des-9', title: 'QA Engineer', department: 'Quality Assurance' },
  { _id: 'des-10', title: 'HR Generalist / Executive', department: 'Human Resources' },
  { _id: 'des-11', title: 'HR Operations Lead', department: 'Human Resources' },
  { _id: 'des-12', title: 'Operations Associate', department: 'Operations' },
  { _id: 'des-13', title: 'Business Analyst', department: 'Business' },
];

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const { success, error } = useToast();
  const { isHR } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'admin' | 'hr' | 'manager' | 'employee'>('employee');
  const [department, setDepartment] = useState('Engineering');
  const [designation, setDesignation] = useState('Software Engineer');
  const [reportingManager, setReportingManager] = useState('');
  const [basicSalary, setBasicSalary] = useState('50000');
  const [managersList, setManagersList] = useState<User[]>([]);
  const [departmentsList, setDepartmentsList] = useState<Department[]>([]);
  const [designationsList, setDesignationsList] = useState<any[]>(FALLBACK_DESIGNATIONS);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load available managers, departments, and designations when modal opens
  useEffect(() => {
    if (isOpen) {
      adminDepartmentService.getAll()
        .then((res) => {
          const list = res?.data || [];
          if (Array.isArray(list)) {
            setDepartmentsList(list);
            if (list.length > 0 && !department) {
              setDepartment(list[0].name);
            }
          }
        })
        .catch(() => {});

      // 1. Fetch managers
      api.get('/users', { params: { limit: 100 } })
        .then((res) => {
          const payload = res.data?.data || res.data;
          const userList = payload?.users || (Array.isArray(payload) ? payload : []);
          if (Array.isArray(userList)) {
            setManagersList(userList);
          }
        })
        .catch((err) => {
          console.warn('Failed to fetch managers list for dropdown:', err?.message);
        });

      // 2. Fetch designations managed by Admin
      api.get('/designations')
        .then((res) => {
          const list = res.data?.data || [];
          if (Array.isArray(list) && list.length > 0) {
            setDesignationsList(list);
            if (!designation) {
              setDesignation(list[0].title);
              if (list[0].department) setDepartment(list[0].department);
            }
          }
        })
        .catch((err) => {
          console.warn('Failed to fetch designations list for dropdown:', err?.message);
        });
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim() || !designation.trim()) {
      error('Please fill in all mandatory fields');
      return;
    }

    if (!password.trim() || password.length < 6) {
      error('Please provide an initial password of at least 6 characters');
      return;
    }

    try {
      setIsSubmitting(true);
      const basic = Number(basicSalary) || 50000;
      const selectedMgr = managersList.find((m) => (m.id || (m as any)._id) === reportingManager);

      const payload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim() || undefined,
        role,
        department,
        designation: designation.trim(),
        reportingManager: reportingManager || undefined,
        reportingManagerName: selectedMgr ? `${selectedMgr.firstName} ${selectedMgr.lastName}`.trim() : undefined,
        salary: {
          basic,
          hra: Math.round(basic * 0.4),
          transport: 8000,
          medical: 6000,
          special: Math.round(basic * 0.2),
        },
      };

      const res = await api.post('/users', payload);
      const createdUser = res.data?.data || res.data;

      success(`Successfully registered ${firstName} ${lastName}! Login credentials & welcome email dispatched.`);
      onAdd(createdUser);

      // Reset
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setDesignation('');
      setReportingManager('');
      setRole('employee');
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to create user account.';
      error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Employee / Team Member"
      description="Register an account, configure role, assign reporting manager, and dispatch credentials"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name Fields */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              First Name *
            </label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Rahul"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Last Name
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Sen"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Contact info */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Corporate Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahul@astpl.com"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Mobile Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 00000"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Credentials Password */}
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Initial Login Password * (Dispatched via Welcome Email)
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters (e.g. 123456)"
              className="w-full px-3 py-2 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            The employee can securely change this password upon their first login.
          </p>
        </div>

        {/* Role & Department */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              System Access Role *
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager / Team Leader</option>
              {!isHR && <option value="hr">HR Specialist</option>}
              {!isHR && <option value="admin">Company Administrator</option>}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Department *
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {departmentsList.length > 0 ? (
                departmentsList.map((d) => (
                  <option key={d._id || d.id} value={d.name}>
                    {d.name}
                  </option>
                ))
              ) : (
                <option value="Engineering">Engineering</option>
              )}
            </select>
          </div>
        </div>

        {/* Designation & Conditional Reporting Manager */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Designation / Job Title *
            </label>
            <select
              required
              value={designation}
              onChange={(e) => {
                const val = e.target.value;
                setDesignation(val);
                const matched = designationsList.find((d) => d.title === val);
                if (matched?.department) {
                  setDepartment(matched.department);
                }
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">-- Select Designation --</option>
              {designationsList.map((d: any) => (
                <option key={d._id || d.title} value={d.title}>
                  {d.title} ({d.department || 'General'})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Admin-managed master job titles
            </p>
          </div>

          <div>
            {role === 'employee' ? (
              <>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Reporting Manager / Team Lead *
                </label>
                <select
                  value={reportingManager}
                  onChange={(e) => setReportingManager(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">-- No Direct Lead (Direct to Admin) --</option>
                  {managersList.map((m: any) => {
                    const id = m._id || m.id;
                    const name = `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.email;
                    const roleTag = m.role ? `(${m.role.toUpperCase()})` : '';
                    return (
                      <option key={id} value={id}>
                        {name} {roleTag}
                      </option>
                    );
                  })}
                </select>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Select the supervisor responsible for Step-1 approvals.
                </p>
              </>
            ) : (
              <div className="h-full flex flex-col justify-center">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Supervisory Hierarchy
                </label>
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Team Lead / Manager Account</span>
                  </div>
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5 leading-tight">
                    Reports directly to Executive Management. Subordinate staff report to this account.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Salary */}
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Monthly Basic Pay (INR) *
          </label>
          <input
            type="number"
            required
            value={basicSalary}
            onChange={(e) => setBasicSalary(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Standard allowances (HRA 40%, Transport ₹8,000, Medical ₹6,000, Special 20%) will be automatically computed.
          </p>
        </div>

        {/* Actions */}
        <div className="pt-2 flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            Create & Dispatch Welcome Email
          </Button>
        </div>
      </form>
    </Modal>
  );
};
