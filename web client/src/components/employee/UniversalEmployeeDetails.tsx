import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  User as UserIcon,
  Briefcase,
  Landmark,
  Shield,
  FileText,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  Clock,
  Upload,
  Download,
  Trash2,
  Edit2,
  Save,
  X,
  Eye,
  EyeOff,
  Building2,
  Mail,
  Phone,
  Calendar,
  CreditCard,
  Banknote,
  ShieldCheck,
  UserCheck,
  RefreshCw,
  ArrowLeft,
  Sparkles,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useRealtime, useRealtimeListener } from '@/contexts/RealtimeContext';
import { employeeDocumentService } from '@/services/employee.service';
import { formatCurrency, formatDate, getInitials } from '@/utils/formatters';
import api from '@/services/api';
import type { User, EmployeeDocument, ComplianceRequirement } from '@/types';

interface UniversalEmployeeDetailsProps {
  employeeId?: string;
  initialData?: User;
  onBack?: () => void;
  isModal?: boolean;
}

export const UniversalEmployeeDetails: React.FC<UniversalEmployeeDetailsProps> = ({
  employeeId,
  initialData,
  onBack,
  isModal = false,
}) => {
  const { user: currentUser, isSuperAdmin, isAdmin, isHR } = useAuth();
  const { success, error: toastError, info } = useToast();
  const { broadcastLocal } = useRealtime();

  // Role permissions
  const isHRAdmin = isSuperAdmin || isAdmin || isHR;

  // Active tab state
  const [activeTab, setActiveTab] = useState<'personal' | 'official' | 'compensation' | 'banking' | 'documents'>('personal');

  // Employee data state
  const [employee, setEmployee] = useState<User | null>(initialData || null);
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [saving, setSaving] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());

  // Privacy toggles for sensitive financial/statutory data
  const [showMaskedBank, setShowMaskedBank] = useState<boolean>(false);
  const [showMaskedTax, setShowMaskedTax] = useState<boolean>(false);

  // Editable form states
  const [isEditingPersonal, setIsEditingPersonal] = useState<boolean>(false);
  const [isEditingOfficial, setIsEditingOfficial] = useState<boolean>(false);
  const [isEditingCompensation, setIsEditingCompensation] = useState<boolean>(false);
  const [isEditingBanking, setIsEditingBanking] = useState<boolean>(false);

  // Personal form values
  const [personalForm, setPersonalForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    gender: 'male' as 'male' | 'female' | 'other',
    bloodGroup: '',
    maritalStatus: '',
    nationality: '',
    avatar: '',
    address: { street: '', city: '', state: '', country: '', zipCode: '' },
    emergencyContact: { name: '', relationship: '', phone: '' },
  });

  // Official form values (HR edit only)
  const [officialForm, setOfficialForm] = useState({
    employeeId: '',
    role: 'employee' as 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee',
    department: '',
    designation: '',
    reportingManager: '',
    reportingManagerName: '',
    employmentType: 'Full Time',
    dateOfJoining: '',
    employeeStatus: 'Active' as 'Active' | 'On Leave' | 'Inactive',
    grade: 'G5',
    experience: '3.2 Years',
    workMode: 'office',
    workLocation: 'Bangalore, India',
    shiftTiming: 'General (09:30 AM - 06:30 PM)',
  });

  // Compensation form values (HR edit only)
  const [compForm, setCompForm] = useState({
    annualSalary: 850000,
    basic: 45000,
    hra: 18000,
    transport: 5000,
    medical: 3000,
    special: 9000,
  });

  // Banking & KYC form values (HR edit only)
  const [bankForm, setBankForm] = useState({
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: '',
    branchName: '',
    panNumber: '',
    aadhaarNumber: '',
    uanNumber: '',
    esiNumber: '',
  });

  // Department & Manager options for dropdowns
  const [departments, setDepartments] = useState<{ _id: string; name: string }[]>([]);
  const [managers, setManagers] = useState<{ _id: string; firstName: string; lastName: string; designation: string }[]>([]);

  // Documents state
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [complianceList, setComplianceList] = useState<ComplianceRequirement[]>([]);
  const [docsLoading, setDocsLoading] = useState<boolean>(false);

  // Document modal states
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [selectedReqForUpload, setSelectedReqForUpload] = useState<ComplianceRequirement | null>(null);
  const [uploadDocType, setUploadDocType] = useState<string>('other');
  const [uploadTitle, setUploadTitle] = useState<string>('');
  const [uploadCategory, setUploadCategory] = useState<string>('personal');
  const [uploadDescription, setUploadDescription] = useState<string>('');
  const [uploadFileName, setUploadFileName] = useState<string>('Aadhaar_Document.pdf');

  // Document Review / Verification Modal (HR)
  const [reviewDocModal, setReviewDocModal] = useState<{
    isOpen: boolean;
    doc: EmployeeDocument | null;
    action: 'verified' | 'rejected';
    notes: string;
    rejectionReason: string;
  }>({
    isOpen: false,
    doc: null,
    action: 'verified',
    notes: '',
    rejectionReason: '',
  });

  // Determine whether current user is viewing their own profile
  const targetId = employeeId || currentUser?.id || currentUser?._id;
  const isSelf = !!(currentUser && (currentUser.id === targetId || currentUser._id === targetId));

  // Determine permissions
  const canEditPersonal = isSelf || isHRAdmin;
  const canEditOfficial = isHRAdmin;
  const canEditCompensation = isHRAdmin;
  const canEditBanking = isHRAdmin;
  const canVerifyDocuments = isHRAdmin;

  // Initialize form values from employee record
  const syncFormsFromEmployee = useCallback((emp: User) => {
    setPersonalForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      phone: emp.phone || '',
      dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.split('T')[0] : '1995-08-15',
      gender: emp.gender || 'male',
      bloodGroup: emp.bloodGroup || 'O+ Positive',
      maritalStatus: emp.maritalStatus || 'Single',
      nationality: emp.nationality || 'Indian',
      avatar: emp.avatar || '',
      address: {
        street: emp.address?.street || 'Flat 402, Green Valley Apartments',
        city: emp.address?.city || 'Bangalore',
        state: emp.address?.state || 'Karnataka',
        country: emp.address?.country || 'India',
        zipCode: emp.address?.zipCode || '560001',
      },
      emergencyContact: {
        name: emp.emergencyContact?.name || 'Sunita Kumar',
        relationship: emp.emergencyContact?.relationship || 'Spouse',
        phone: emp.emergencyContact?.phone || '+91 98765 11223',
      },
    });

    const deptVal = typeof emp.department === 'object' && emp.department ? emp.department._id || emp.department.name : emp.department || '';
    const mgrVal = typeof emp.reportingManager === 'object' && emp.reportingManager ? emp.reportingManager._id : emp.reportingManager || '';

    setOfficialForm({
      employeeId: emp.employeeId || '',
      role: (emp.role || 'employee') as any,
      department: String(deptVal),
      designation: emp.designation || 'Software Engineer',
      reportingManager: String(mgrVal),
      reportingManagerName: emp.reportingManagerName || '',
      employmentType: emp.employmentType || 'Full Time',
      dateOfJoining: emp.dateOfJoining ? emp.dateOfJoining.split('T')[0] : '2023-01-15',
      employeeStatus: emp.employeeStatus || (emp.isActive ? 'Active' : 'Inactive'),
      grade: emp.grade || 'G5',
      experience: emp.experience || '3.2 Years',
      workMode: emp.workMode || 'office',
      workLocation: emp.workLocation || 'Bangalore, India',
      shiftTiming: emp.shiftTiming || 'General (09:30 AM - 06:30 PM)',
    });

    const salary = emp.salary || { basic: 45000, hra: 18000, transport: 5000, medical: 3000, special: 9000 };
    setCompForm({
      annualSalary: emp.annualSalary || 850000,
      basic: salary.basic || 45000,
      hra: salary.hra || 18000,
      transport: salary.transport || 5000,
      medical: salary.medical || 3000,
      special: salary.special || 9000,
    });

    setBankForm({
      bankName: emp.bankDetails?.bankName || 'HDFC Bank Ltd.',
      accountNumber: emp.bankDetails?.accountNumber || '50100293847291',
      ifscCode: emp.bankDetails?.ifscCode || 'HDFC0001248',
      accountHolderName: emp.bankDetails?.accountHolderName || `${emp.firstName} ${emp.lastName}`.trim(),
      branchName: emp.bankDetails?.branchName || 'Indiranagar Branch, Bangalore',
      panNumber: emp.panNumber || 'ABCDE1234F',
      aadhaarNumber: emp.aadhaarNumber || '9876 5432 1098',
      uanNumber: emp.uanNumber || '101490284729',
      esiNumber: emp.esiNumber || '31004829100001',
    });
  }, []);

  // Fetch full employee record
  const fetchEmployee = useCallback(async () => {
    if (!targetId) return;
    try {
      setLoading(true);
      const endpoint = isSelf ? '/users/profile' : `/users/${targetId}`;
      const res = await api.get(endpoint);
      const data = res.data?.data || res.data;
      if (data) {
        setEmployee(data);
        syncFormsFromEmployee(data);
        setLastSyncedAt(new Date());
      }
    } catch (err: any) {
      console.warn('Could not fetch employee details from live API:', err?.message);
      if (initialData) {
        setEmployee(initialData);
        syncFormsFromEmployee(initialData);
      }
    } finally {
      setLoading(false);
    }
  }, [targetId, isSelf, initialData, syncFormsFromEmployee]);

  // Fetch auxiliary options (Departments and Managers)
  const fetchDropdownOptions = useCallback(async () => {
    try {
      const [deptRes, userRes] = await Promise.allSettled([
        api.get('/departments'),
        api.get('/users', { params: { limit: 100 } }),
      ]);

      if (deptRes.status === 'fulfilled' && deptRes.value.data?.data) {
        setDepartments(deptRes.value.data.data);
      }
      if (userRes.status === 'fulfilled') {
        const uPayload = userRes.value.data?.data;
        const uList = uPayload?.users || (Array.isArray(uPayload) ? uPayload : []);
        setManagers(uList);
      }
    } catch (_) {}
  }, []);

  // Fetch documents and compliance checklist for this employee
  const fetchDocuments = useCallback(async () => {
    if (!targetId) return;
    try {
      setDocsLoading(true);
      const [docsRes, reqsRes] = await Promise.allSettled([
        isSelf ? employeeDocumentService.getMyDocuments() : employeeDocumentService.getUserDocuments(targetId),
        employeeDocumentService.getRequirements(targetId),
      ]);

      if (docsRes.status === 'fulfilled' && docsRes.value?.data) {
        setDocuments(Array.isArray(docsRes.value.data) ? docsRes.value.data : []);
      }
      if (reqsRes.status === 'fulfilled' && reqsRes.value?.data) {
        setComplianceList(Array.isArray(reqsRes.value.data) ? reqsRes.value.data : []);
      }
    } catch (err: any) {
      console.warn('Could not fetch documents:', err?.message);
    } finally {
      setDocsLoading(false);
    }
  }, [targetId, isSelf]);

  useEffect(() => {
    fetchEmployee();
    fetchDropdownOptions();
    fetchDocuments();
  }, [fetchEmployee, fetchDropdownOptions, fetchDocuments]);

  // Real-Time Event Subscriptions
  useRealtimeListener('employee:updated', (data: any) => {
    const updatedId = data?.id || data?._id;
    if (updatedId && targetId && String(updatedId) === String(targetId)) {
      setEmployee(data);
      syncFormsFromEmployee(data);
      setLastSyncedAt(new Date());
    }
  });

  useRealtimeListener('document:uploaded', (data: any) => {
    if (data && (data.user === targetId || data.user?._id === targetId || isSelf)) {
      fetchDocuments();
      setLastSyncedAt(new Date());
    }
  });

  useRealtimeListener('document:verified', (data: any) => {
    if (data && (data.user === targetId || data.user?._id === targetId || isSelf)) {
      fetchDocuments();
      setLastSyncedAt(new Date());
      if (isSelf) {
        if (data.status === 'verified') {
          info(`HR approved and verified your document: "${data.title}". It is now securely locked.`);
        } else if (data.status === 'rejected') {
          toastError(`HR requested corrections for: "${data.title}". Reason: ${data.rejectionReason || 'Please re-upload'}`);
        }
      }
    }
  });

  useRealtimeListener('document:deleted', () => {
    fetchDocuments();
    setLastSyncedAt(new Date());
  });

  // ─── SAVE HANDLERS ─────────────────────────────────────────────────────────

  // 1. Save Personal Details (Permitted for both Employee self and HR)
  const handleSavePersonal = async () => {
    try {
      setSaving(true);
      const payload = {
        firstName: personalForm.firstName.trim(),
        lastName: personalForm.lastName.trim(),
        phone: personalForm.phone.trim(),
        dateOfBirth: personalForm.dateOfBirth,
        gender: personalForm.gender,
        bloodGroup: personalForm.bloodGroup,
        maritalStatus: personalForm.maritalStatus,
        nationality: personalForm.nationality,
        address: personalForm.address,
        emergencyContact: personalForm.emergencyContact,
      };

      const res = isSelf
        ? await api.put('/users/profile', payload)
        : await api.put(`/users/${targetId}`, payload);

      const updated = res.data?.data || res.data;
      if (updated) {
        setEmployee(updated);
        syncFormsFromEmployee(updated);
        broadcastLocal('employee:updated', updated);
      }
      setIsEditingPersonal(false);
      success('Personal demographics updated and synced across modules!');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update personal details');
    } finally {
      setSaving(false);
    }
  };

  // 2. Save Official Employment Records (HR Administrators ONLY)
  const handleSaveOfficial = async () => {
    if (!isHRAdmin) {
      toastError('Access Denied: Only HR Administrators can edit official records.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        employeeId: officialForm.employeeId.trim(),
        role: officialForm.role,
        department: officialForm.department,
        designation: officialForm.designation.trim(),
        reportingManager: officialForm.reportingManager || null,
        employmentType: officialForm.employmentType,
        dateOfJoining: officialForm.dateOfJoining,
        employeeStatus: officialForm.employeeStatus,
        grade: officialForm.grade,
        experience: officialForm.experience,
        workMode: officialForm.workMode,
        workLocation: officialForm.workLocation,
        shiftTiming: officialForm.shiftTiming,
      };

      const res = await api.put(`/users/${targetId}`, payload);
      const updated = res.data?.data || res.data;
      if (updated) {
        setEmployee(updated);
        syncFormsFromEmployee(updated);
        broadcastLocal('employee:updated', updated);
      }
      setIsEditingOfficial(false);
      success('Official employment records updated and synced in real-time!');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update official records');
    } finally {
      setSaving(false);
    }
  };

  // 3. Save Compensation & Payroll (HR Administrators ONLY)
  const handleSaveCompensation = async () => {
    if (!isHRAdmin) {
      toastError('Access Denied: Only HR Administrators can alter compensation structures.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        annualSalary: Number(compForm.annualSalary),
        salary: {
          basic: Number(compForm.basic),
          hra: Number(compForm.hra),
          transport: Number(compForm.transport),
          medical: Number(compForm.medical),
          special: Number(compForm.special),
        },
      };

      const res = await api.put(`/users/${targetId}`, payload);
      const updated = res.data?.data || res.data;
      if (updated) {
        setEmployee(updated);
        syncFormsFromEmployee(updated);
        broadcastLocal('employee:updated', updated);
      }
      setIsEditingCompensation(false);
      success('Compensation package updated! Reflected in payroll engine.');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update compensation details');
    } finally {
      setSaving(false);
    }
  };

  // 4. Save Banking & Statutory KYC (HR Administrators ONLY)
  const handleSaveBanking = async () => {
    if (!isHRAdmin) {
      toastError('Access Denied: Only HR Administrators can edit bank details and statutory IDs.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        bankDetails: {
          bankName: bankForm.bankName.trim(),
          accountNumber: bankForm.accountNumber.trim(),
          ifscCode: bankForm.ifscCode.trim(),
          accountHolderName: bankForm.accountHolderName.trim(),
          branchName: bankForm.branchName.trim(),
        },
        panNumber: bankForm.panNumber.trim().toUpperCase(),
        aadhaarNumber: bankForm.aadhaarNumber.trim(),
        uanNumber: bankForm.uanNumber.trim(),
        esiNumber: bankForm.esiNumber.trim(),
      };

      const res = await api.put(`/users/${targetId}`, payload);
      const updated = res.data?.data || res.data;
      if (updated) {
        setEmployee(updated);
        syncFormsFromEmployee(updated);
        broadcastLocal('employee:updated', updated);
      }
      setIsEditingBanking(false);
      success('Statutory banking and KYC IDs successfully updated and locked!');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update banking details');
    } finally {
      setSaving(false);
    }
  };

  // ─── DOCUMENT WORKFLOW HANDLERS ──────────────────────────────────────────

  // Open Upload Modal for a specific requirement or ad-hoc
  const handleOpenUpload = (req?: ComplianceRequirement) => {
    if (req) {
      if (req.isLocked && !isHRAdmin) {
        toastError('This document has already been verified and locked by HR. Re-uploading is not permitted.');
        return;
      }
      setSelectedReqForUpload(req);
      setUploadDocType(req.documentType);
      setUploadTitle(req.title);
      setUploadCategory(req.category);
      setUploadDescription(req.description || '');
      setUploadFileName(`${req.documentType.toUpperCase()}_Document.pdf`);
    } else {
      setSelectedReqForUpload(null);
      setUploadDocType('other');
      setUploadTitle('');
      setUploadCategory('personal');
      setUploadDescription('');
      setUploadFileName(`Document_${Date.now()}.pdf`);
    }
    setIsUploadModalOpen(true);
  };

  // Submit Uploaded Document
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      toastError('Please enter a document title.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: uploadTitle.trim(),
        documentType: uploadDocType,
        category: uploadCategory as any,
        description: uploadDescription.trim(),
        fileType: 'pdf',
        fileSize: '1.8 MB',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        userId: targetId,
      };

      const res = await employeeDocumentService.upload(payload);
      const uploaded = res.data?.data || res.data;
      if (uploaded) {
        broadcastLocal('document:uploaded', uploaded);
      }
      setIsUploadModalOpen(false);
      fetchDocuments();
      success(isHRAdmin ? 'Document uploaded and verified by HR.' : 'Document submitted for HR compliance review!');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to upload document');
    } finally {
      setSaving(false);
    }
  };

  // HR Review & Verification Action
  const handleOpenReviewModal = (doc: EmployeeDocument, action: 'verified' | 'rejected') => {
    setReviewDocModal({
      isOpen: true,
      doc,
      action,
      notes: action === 'verified' ? 'Verified against statutory records & employee dossier.' : '',
      rejectionReason: action === 'rejected' ? 'Document image is blurred / incomplete. Please re-upload clear copy.' : '',
    });
  };

  const handleConfirmReview = async () => {
    if (!reviewDocModal.doc) return;
    try {
      setSaving(true);
      const docId = reviewDocModal.doc.id || reviewDocModal.doc._id!;
      const payload = {
        status: reviewDocModal.action,
        notes: reviewDocModal.notes,
        rejectionReason: reviewDocModal.action === 'rejected' ? reviewDocModal.rejectionReason : '',
      };

      const res = await employeeDocumentService.verify(docId, payload);
      const updatedDoc = res.data?.data || res.data;
      if (updatedDoc) {
        broadcastLocal('document:verified', updatedDoc);
      }
      setReviewDocModal({ isOpen: false, doc: null, action: 'verified', notes: '', rejectionReason: '' });
      fetchDocuments();
      success(
        reviewDocModal.action === 'verified'
          ? 'Document verified and upload locked for employee!'
          : 'Document rejected with feedback. Upload unlocked for employee re-submission.'
      );
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update document status');
    } finally {
      setSaving(false);
    }
  };

  // Delete Document Handler
  const handleDeleteDocument = async (doc: EmployeeDocument) => {
    if (doc.isLocked && !isHRAdmin) {
      toastError('Action locked: Verified official documents cannot be deleted by employees.');
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${doc.title}"?`)) return;

    try {
      setSaving(true);
      const docId = doc.id || doc._id!;
      await employeeDocumentService.delete(docId);
      broadcastLocal('document:deleted', { id: docId });
      fetchDocuments();
      success('Document removed from records.');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to delete document');
    } finally {
      setSaving(false);
    }
  };

  // Computed Compensation Totals
  const grossMonthly =
    Number(compForm.basic || 0) +
    Number(compForm.hra || 0) +
    Number(compForm.transport || 0) +
    Number(compForm.medical || 0) +
    Number(compForm.special || 0);

  const annualGross = grossMonthly * 12;

  // Masking helpers
  const maskString = (val?: string, visibleChars = 4) => {
    if (!val) return '••••••••••••';
    if (val.length <= visibleChars) return val;
    return '•••• •••• •••• ' + val.slice(-visibleChars);
  };

  if (loading && !employee) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Loading Universal Employee Dossier...</p>
        <span className="text-xs text-slate-400 mt-1">Connecting to real-time sync service</span>
      </div>
    );
  }

  const activeEmp = employee || initialData;
  if (!activeEmp) {
    return (
      <div className="p-8 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Employee Record Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">The requested personnel profile could not be retrieved.</p>
        {onBack && (
          <Button variant="outline" size="sm" onClick={onBack} className="mt-4">
            Return to Directory
          </Button>
        )}
      </div>
    );
  }

  const deptDisplay = typeof activeEmp.department === 'object' && activeEmp.department ? activeEmp.department.name : activeEmp.department || 'General';
  const managerDisplay = activeEmp.reportingManagerName || (typeof activeEmp.reportingManager === 'object' && activeEmp.reportingManager ? `${activeEmp.reportingManager.firstName} ${activeEmp.reportingManager.lastName}` : 'Executive Leadership / Admin');

  return (
    <div className="space-y-6">
      {/* ─── Top Bar with Back Navigation & Live Sync Pill ─────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="outline"
              size="sm"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={onBack}
            >
              Back
            </Button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {isHRAdmin ? 'HR Administration Console' : 'Employee Self-Service'}
              </span>
              <span className="text-xs text-slate-300 dark:text-slate-700">•</span>
              <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                {activeEmp.employeeId}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {activeEmp.firstName} {activeEmp.lastName}
            </h1>
          </div>
        </div>

        {/* Live Real-time Sync Telemetry Badge */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Real-time Synced</span>
            <span className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 font-mono">
              {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={() => {
              fetchEmployee();
              fetchDocuments();
            }}
            title="Force refresh data"
          />
        </div>
      </div>

      {/* ─── Hero Profile Header Banner ────────────────────────────────────── */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-900/40 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            {activeEmp.avatar ? (
              <img
                src={activeEmp.avatar}
                alt={activeEmp.firstName}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-indigo-400/40 shadow-lg shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-indigo-600/40 shrink-0">
                {getInitials(activeEmp.firstName, activeEmp.lastName)}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-black tracking-tight text-white">
                  {activeEmp.firstName} {activeEmp.lastName}
                </h2>
                <Badge variant={activeEmp.role === 'admin' ? 'primary' : activeEmp.role === 'hr' ? 'warning' : 'neutral'} size="sm">
                  {activeEmp.role?.toUpperCase()}
                </Badge>
                <Badge variant={activeEmp.employeeStatus === 'Active' || activeEmp.isActive ? 'success' : 'danger'} size="sm">
                  {activeEmp.employeeStatus || (activeEmp.isActive ? 'ACTIVE' : 'INACTIVE')}
                </Badge>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">
                {activeEmp.designation} • <span className="text-indigo-300 font-semibold">{deptDisplay}</span>
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mt-2.5">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-indigo-400" />
                  {activeEmp.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-indigo-400" />
                  {activeEmp.phone || '+91 98765 43210'}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  {activeEmp.workLocation || 'Bangalore, India'}
                </span>
                <span className="flex items-center gap-1.5 text-indigo-300">
                  <UserCheck className="w-3.5 h-3.5" />
                  Reports to: <strong className="text-white ml-0.5">{managerDisplay}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Role Access Banner Info */}
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs max-w-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{isHRAdmin ? 'HR Administrator Privileges Active' : 'Self-Service Profile Mode'}</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isHRAdmin
                ? 'You have full edit permissions across all employee fields, payroll, bank accounts, and document verification.'
                : 'You can update your personal contact details. Restricted official records, bank details, and verified documents are protected by HR.'}
            </p>
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs Switcher ─────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto">
        <button
          onClick={() => setActiveTab('personal')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'personal'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          <span>Personal & Demographics</span>
        </button>

        <button
          onClick={() => setActiveTab('official')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'official'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Official Employment Records</span>
          {!canEditOfficial && (
            <span title="Restricted to HR">
              <Lock className="w-3 h-3 text-slate-400 ml-1" />
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('compensation')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'compensation'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Banknote className="w-4 h-4" />
          <span>Compensation & Payroll</span>
          {!canEditCompensation && (
            <span title="Restricted to HR">
              <Lock className="w-3 h-3 text-slate-400 ml-1" />
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('banking')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'banking'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Banking & Statutory KYC</span>
          {!canEditBanking && (
            <span title="Restricted to HR">
              <Lock className="w-3 h-3 text-slate-400 ml-1" />
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'documents'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Document Management & Dossier</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-600 font-bold">
            {documents.length}
          </span>
        </button>
      </div>

      {/* ─── TAB 1: PERSONAL & DEMOGRAPHICS ─────────────────────────────────── */}
      {activeTab === 'personal' && (
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-indigo-600" />
                Personal Demographics & Residential Coordinates
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {canEditPersonal
                  ? 'Editable by employee and HR administrators'
                  : 'Employee contact details and residential address'}
              </p>
            </div>

            <div>
              {canEditPersonal && (
                isEditingPersonal ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => {
                        syncFormsFromEmployee(activeEmp);
                        setIsEditingPersonal(false);
                      }}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Save className="w-3.5 h-3.5" />}
                      onClick={handleSavePersonal}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => setIsEditingPersonal(true)}
                  >
                    Edit Personal Details
                  </Button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
            {/* First Name */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">First Name</label>
              {isEditingPersonal ? (
                <input
                  type="text"
                  value={personalForm.firstName}
                  onChange={(e) => setPersonalForm({ ...personalForm, firstName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{personalForm.firstName}</p>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Last Name</label>
              {isEditingPersonal ? (
                <input
                  type="text"
                  value={personalForm.lastName}
                  onChange={(e) => setPersonalForm({ ...personalForm, lastName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{personalForm.lastName}</p>
              )}
            </div>

            {/* Email (Official) */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Corporate Email Address</label>
              <p className="font-mono font-semibold text-slate-900 dark:text-slate-100">{activeEmp.email}</p>
              <span className="text-[10px] text-slate-400">Single Sign-On login identifier</span>
            </div>

            {/* Phone */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Primary Phone Number</label>
              {isEditingPersonal ? (
                <input
                  type="tel"
                  value={personalForm.phone}
                  onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{personalForm.phone || 'Not provided'}</p>
              )}
            </div>

            {/* Date of Birth */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Date of Birth</label>
              {isEditingPersonal ? (
                <input
                  type="date"
                  value={personalForm.dateOfBirth}
                  onChange={(e) => setPersonalForm({ ...personalForm, dateOfBirth: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{formatDate(personalForm.dateOfBirth)}</p>
              )}
            </div>

            {/* Gender */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Gender</label>
              {isEditingPersonal ? (
                <select
                  value={personalForm.gender}
                  onChange={(e) => setPersonalForm({ ...personalForm, gender: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100 capitalize"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100 capitalize">{personalForm.gender}</p>
              )}
            </div>

            {/* Blood Group */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Blood Group</label>
              {isEditingPersonal ? (
                <input
                  type="text"
                  value={personalForm.bloodGroup}
                  onChange={(e) => setPersonalForm({ ...personalForm, bloodGroup: e.target.value })}
                  placeholder="e.g. O+ Positive"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{personalForm.bloodGroup}</p>
              )}
            </div>

            {/* Marital Status */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Marital Status</label>
              {isEditingPersonal ? (
                <input
                  type="text"
                  value={personalForm.maritalStatus}
                  onChange={(e) => setPersonalForm({ ...personalForm, maritalStatus: e.target.value })}
                  placeholder="e.g. Single, Married"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{personalForm.maritalStatus}</p>
              )}
            </div>

            {/* Nationality */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Nationality</label>
              {isEditingPersonal ? (
                <input
                  type="text"
                  value={personalForm.nationality}
                  onChange={(e) => setPersonalForm({ ...personalForm, nationality: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{personalForm.nationality}</p>
              )}
            </div>
          </div>

          {/* Residential Address & Emergency Contact Divider */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            {/* Residential Address */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
              <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-600" />
                Permanent Residential Address
              </h4>

              {isEditingPersonal ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Street Address / Flat No"
                    value={personalForm.address.street}
                    onChange={(e) => setPersonalForm({ ...personalForm, address: { ...personalForm.address, street: e.target.value } })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="City"
                      value={personalForm.address.city}
                      onChange={(e) => setPersonalForm({ ...personalForm, address: { ...personalForm.address, city: e.target.value } })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={personalForm.address.state}
                      onChange={(e) => setPersonalForm({ ...personalForm, address: { ...personalForm.address, state: e.target.value } })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Postal / Zip Code"
                      value={personalForm.address.zipCode}
                      onChange={(e) => setPersonalForm({ ...personalForm, address: { ...personalForm.address, zipCode: e.target.value } })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Country"
                      value={personalForm.address.country}
                      onChange={(e) => setPersonalForm({ ...personalForm, address: { ...personalForm.address, country: e.target.value } })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{personalForm.address.street}</p>
                  <p>{personalForm.address.city}, {personalForm.address.state} - {personalForm.address.zipCode}</p>
                  <p>{personalForm.address.country}</p>
                </div>
              )}
            </div>

            {/* Emergency Contact */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
              <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rose-600" />
                Primary Emergency Contact
              </h4>

              {isEditingPersonal ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={personalForm.emergencyContact.name}
                    onChange={(e) => setPersonalForm({ ...personalForm, emergencyContact: { ...personalForm.emergencyContact, name: e.target.value } })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Relationship (e.g. Spouse, Parent)"
                    value={personalForm.emergencyContact.relationship}
                    onChange={(e) => setPersonalForm({ ...personalForm, emergencyContact: { ...personalForm.emergencyContact, relationship: e.target.value } })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="tel"
                    placeholder="Emergency Phone Number"
                    value={personalForm.emergencyContact.phone}
                    onChange={(e) => setPersonalForm({ ...personalForm, emergencyContact: { ...personalForm.emergencyContact, phone: e.target.value } })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              ) : (
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{personalForm.emergencyContact.name}</p>
                  <p className="text-[11px] text-slate-500">Relationship: <strong className="text-slate-700 dark:text-slate-300">{personalForm.emergencyContact.relationship}</strong></p>
                  <p className="font-mono text-indigo-600 dark:text-indigo-400 font-semibold">{personalForm.emergencyContact.phone}</p>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ─── TAB 2: OFFICIAL EMPLOYMENT RECORDS ────────────────────────────── */}
      {activeTab === 'official' && (
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-indigo-600" />
                  Official Employment & Organization Structure
                </h3>
                {!canEditOfficial && (
                  <Badge variant="neutral" size="sm" className="flex items-center gap-1 font-mono">
                    <Lock className="w-3 h-3" />
                    RESTRICTED TO HR
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {canEditOfficial
                  ? 'HR Administrators have full permissions to reassign departments, managers, roles, and shift policies'
                  : 'Restricted Official Records: Managed exclusively by HR Administration for organizational governance.'}
              </p>
            </div>

            <div>
              {canEditOfficial ? (
                isEditingOfficial ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => {
                        syncFormsFromEmployee(activeEmp);
                        setIsEditingOfficial(false);
                      }}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Save className="w-3.5 h-3.5" />}
                      onClick={handleSaveOfficial}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Records'}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => setIsEditingOfficial(true)}
                  >
                    Edit Official Records
                  </Button>
                )
              ) : (
                <div className="p-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  Official Record Locked
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
            {/* Employee ID */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Employee ID Code</label>
              {isEditingOfficial ? (
                <input
                  type="text"
                  value={officialForm.employeeId}
                  onChange={(e) => setOfficialForm({ ...officialForm, employeeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold"
                />
              ) : (
                <p className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-100">{officialForm.employeeId}</p>
              )}
            </div>

            {/* Department */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Assigned Department</label>
              {isEditingOfficial ? (
                <select
                  value={officialForm.department}
                  onChange={(e) => setOfficialForm({ ...officialForm, department: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="">Select Department</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name}
                    </option>
                  ))}
                  <option value="Engineering">Engineering</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="Finance & Accounts">Finance & Accounts</option>
                  <option value="Operations">Operations</option>
                </select>
              ) : (
                <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{deptDisplay}</p>
              )}
            </div>

            {/* Designation */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Official Designation</label>
              {isEditingOfficial ? (
                <input
                  type="text"
                  value={officialForm.designation}
                  onChange={(e) => setOfficialForm({ ...officialForm, designation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{officialForm.designation}</p>
              )}
            </div>

            {/* Reporting Manager */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Reporting Manager (Tier 1 Approval)</label>
              {isEditingOfficial ? (
                <select
                  value={officialForm.reportingManager}
                  onChange={(e) => setOfficialForm({ ...officialForm, reportingManager: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="">Select Manager</option>
                  {managers.map((mgr) => (
                    <option key={mgr._id} value={mgr._id}>
                      {mgr.firstName} {mgr.lastName} ({mgr.designation || 'Manager'})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                  <UserCheck className="w-3.5 h-3.5" />
                  {managerDisplay}
                </p>
              )}
            </div>

            {/* Employment Type */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Employment Engagement Type</label>
              {isEditingOfficial ? (
                <select
                  value={officialForm.employmentType}
                  onChange={(e) => setOfficialForm({ ...officialForm, employmentType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="Full Time">Full Time</option>
                  <option value="Part Time">Part Time</option>
                  <option value="Contract">Contract</option>
                  <option value="Intern">Intern</option>
                </select>
              ) : (
                <Badge variant="indigo" size="sm">
                  {officialForm.employmentType}
                </Badge>
              )}
            </div>

            {/* System Access Role */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Portal Access Role</label>
              {isEditingOfficial ? (
                <select
                  value={officialForm.role}
                  onChange={(e) => setOfficialForm({ ...officialForm, role: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100 uppercase"
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="hr">HR Administrator</option>
                  <option value="admin">System Admin</option>
                </select>
              ) : (
                <Badge variant={officialForm.role === 'admin' ? 'primary' : 'neutral'} size="sm">
                  {officialForm.role.toUpperCase()}
                </Badge>
              )}
            </div>

            {/* Date of Joining */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Date of Joining</label>
              {isEditingOfficial ? (
                <input
                  type="date"
                  value={officialForm.dateOfJoining}
                  onChange={(e) => setOfficialForm({ ...officialForm, dateOfJoining: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{formatDate(officialForm.dateOfJoining)}</p>
              )}
            </div>

            {/* Employment Status */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Current Active Status</label>
              {isEditingOfficial ? (
                <select
                  value={officialForm.employeeStatus}
                  onChange={(e) => setOfficialForm({ ...officialForm, employeeStatus: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive / Suspended</option>
                </select>
              ) : (
                <Badge variant={officialForm.employeeStatus === 'Active' ? 'success' : 'neutral'} size="sm">
                  {officialForm.employeeStatus}
                </Badge>
              )}
            </div>

            {/* Grade / Band */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Corporate Grade / Band</label>
              {isEditingOfficial ? (
                <input
                  type="text"
                  value={officialForm.grade}
                  onChange={(e) => setOfficialForm({ ...officialForm, grade: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{officialForm.grade}</p>
              )}
            </div>

            {/* Work Mode */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Work Mode Arrangement</label>
              {isEditingOfficial ? (
                <select
                  value={officialForm.workMode}
                  onChange={(e) => setOfficialForm({ ...officialForm, workMode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100 capitalize"
                >
                  <option value="office">Office (On-Site Headquarters)</option>
                  <option value="remote">Remote (Work From Home)</option>
                  <option value="hybrid">Hybrid Work Policy</option>
                </select>
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100 capitalize">{officialForm.workMode}</p>
              )}
            </div>

            {/* Work Location Branch */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Base Office Location</label>
              {isEditingOfficial ? (
                <input
                  type="text"
                  value={officialForm.workLocation}
                  onChange={(e) => setOfficialForm({ ...officialForm, workLocation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{officialForm.workLocation}</p>
              )}
            </div>

            {/* Shift Timing */}
            <div>
              <label className="text-slate-400 font-semibold block mb-1">Assigned Attendance Shift</label>
              {isEditingOfficial ? (
                <input
                  type="text"
                  value={officialForm.shiftTiming}
                  onChange={(e) => setOfficialForm({ ...officialForm, shiftTiming: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100"
                />
              ) : (
                <p className="font-semibold text-slate-900 dark:text-slate-100">{officialForm.shiftTiming}</p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ─── TAB 3: COMPENSATION & PAYROLL RECORDS ─────────────────────────── */}
      {activeTab === 'compensation' && (
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Banknote className="w-5 h-5 text-indigo-600" />
                  Compensation Package & Monthly Salary Structure
                </h3>
                {!canEditCompensation && (
                  <Badge variant="neutral" size="sm" className="flex items-center gap-1 font-mono">
                    <Lock className="w-3 h-3" />
                    RESTRICTED TO HR
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {canEditCompensation
                  ? 'HR Administrators can reconfigure salary bands, basic pay, and allowances'
                  : 'Restricted Compensation Structure: Configured by HR Administration. Automatically generates monthly payslips.'}
              </p>
            </div>

            <div>
              {canEditCompensation ? (
                isEditingCompensation ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => {
                        syncFormsFromEmployee(activeEmp);
                        setIsEditingCompensation(false);
                      }}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Save className="w-3.5 h-3.5" />}
                      onClick={handleSaveCompensation}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Structure'}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => setIsEditingCompensation(true)}
                  >
                    Edit Salary Structure
                  </Button>
                )
              ) : (
                <div className="p-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  Salary Protected by HR
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Monthly Earnings Breakdown Table */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                Monthly Earnings Components
              </h4>

              <div className="space-y-3 text-xs">
                {/* Basic Salary */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">Basic Salary</span>
                    <span className="text-[10px] text-slate-400">Core base taxable compensation</span>
                  </div>
                  {isEditingCompensation ? (
                    <input
                      type="number"
                      value={compForm.basic}
                      onChange={(e) => setCompForm({ ...compForm, basic: Number(e.target.value) })}
                      className="w-32 px-2.5 py-1 text-right font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  ) : (
                    <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {formatCurrency(compForm.basic)}
                    </span>
                  )}
                </div>

                {/* HRA */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">House Rent Allowance (HRA)</span>
                    <span className="text-[10px] text-slate-400">Section 10(13A) tax exemptible allowance</span>
                  </div>
                  {isEditingCompensation ? (
                    <input
                      type="number"
                      value={compForm.hra}
                      onChange={(e) => setCompForm({ ...compForm, hra: Number(e.target.value) })}
                      className="w-32 px-2.5 py-1 text-right font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  ) : (
                    <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {formatCurrency(compForm.hra)}
                    </span>
                  )}
                </div>

                {/* Transport */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">Transport Allowance</span>
                    <span className="text-[10px] text-slate-400">Commute & conveyance reimbursement</span>
                  </div>
                  {isEditingCompensation ? (
                    <input
                      type="number"
                      value={compForm.transport}
                      onChange={(e) => setCompForm({ ...compForm, transport: Number(e.target.value) })}
                      className="w-32 px-2.5 py-1 text-right font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  ) : (
                    <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {formatCurrency(compForm.transport)}
                    </span>
                  )}
                </div>

                {/* Medical */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">Medical Allowance</span>
                    <span className="text-[10px] text-slate-400">Standard health & wellness support</span>
                  </div>
                  {isEditingCompensation ? (
                    <input
                      type="number"
                      value={compForm.medical}
                      onChange={(e) => setCompForm({ ...compForm, medical: Number(e.target.value) })}
                      className="w-32 px-2.5 py-1 text-right font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  ) : (
                    <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {formatCurrency(compForm.medical)}
                    </span>
                  )}
                </div>

                {/* Special Project Allowance */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">Special Project Allowance</span>
                    <span className="text-[10px] text-slate-400">Performance & role incentive allowance</span>
                  </div>
                  {isEditingCompensation ? (
                    <input
                      type="number"
                      value={compForm.special}
                      onChange={(e) => setCompForm({ ...compForm, special: Number(e.target.value) })}
                      className="w-32 px-2.5 py-1 text-right font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  ) : (
                    <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {formatCurrency(compForm.special)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Compensation Summary Card */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                Total Compensation Telemetry
              </h4>

              <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/60 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-indigo-200/40 dark:border-indigo-800/40">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Total Monthly Gross</span>
                  <span className="text-xl font-black text-indigo-700 dark:text-indigo-300 font-mono">
                    {formatCurrency(grossMonthly)}
                  </span>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-indigo-200/40 dark:border-indigo-800/40">
                  <div>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">Annualized CTC (Cost-to-Company)</span>
                    <span className="text-[10px] text-slate-400">Includes direct compensation & company statutory share</span>
                  </div>
                  {isEditingCompensation ? (
                    <input
                      type="number"
                      value={compForm.annualSalary}
                      onChange={(e) => setCompForm({ ...compForm, annualSalary: Number(e.target.value) })}
                      className="w-36 px-2.5 py-1 text-right font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                    />
                  ) : (
                    <span className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono">
                      {formatCurrency(compForm.annualSalary || annualGross)}
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-indigo-100 dark:border-indigo-900 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
                    <Sparkles className="w-3.5 h-3.5" />
                    Automated Payroll Engine Connected
                  </p>
                  <p>
                    All adjustments saved here sync immediately to the payroll computation module, generating compliant payslips with accurate PF, ESIC, and TDS deductions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ─── TAB 4: BANKING & STATUTORY KYC ─────────────────────────────────── */}
      {activeTab === 'banking' && (
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-indigo-600" />
                  Banking Credentials & Statutory KYC Identifiers
                </h3>
                {!canEditBanking && (
                  <Badge variant="neutral" size="sm" className="flex items-center gap-1 font-mono">
                    <Lock className="w-3 h-3" />
                    RESTRICTED TO HR
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {canEditBanking
                  ? 'HR Administrators have full permissions to update salary disbursement accounts and government tax IDs'
                  : 'Restricted Banking & Tax IDs: Locked by HR Administration to prevent unauthorized redirection and ensure statutory compliance.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                icon={showMaskedBank ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                onClick={() => setShowMaskedBank(!showMaskedBank)}
              >
                {showMaskedBank ? 'Mask Numbers' : 'Reveal Account'}
              </Button>

              {canEditBanking ? (
                isEditingBanking ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => {
                        syncFormsFromEmployee(activeEmp);
                        setIsEditingBanking(false);
                      }}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Save className="w-3.5 h-3.5" />}
                      onClick={handleSaveBanking}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Bank Details'}
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => setIsEditingBanking(true)}
                  >
                    Edit Bank & KYC
                  </Button>
                )
              ) : (
                <div className="p-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  Bank Account Locked
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Primary Salary Disbursement Account */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  Primary Salary Disbursement Account
                </h4>
                <Badge variant="success" size="sm">
                  VERIFIED KYC
                </Badge>
              </div>

              <div className="space-y-3 text-xs">
                {/* Bank Name */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Bank Name</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.bankName}
                      onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    />
                  ) : (
                    <p className="font-bold text-sm text-slate-900 dark:text-slate-100">{bankForm.bankName}</p>
                  )}
                </div>

                {/* Account Number */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Account Number</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.accountNumber}
                      onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  ) : (
                    <p className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {showMaskedBank ? bankForm.accountNumber : maskString(bankForm.accountNumber)}
                    </p>
                  )}
                </div>

                {/* Account Holder Name */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Account Holder Name</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.accountHolderName}
                      onChange={(e) => setBankForm({ ...bankForm, accountHolderName: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    />
                  ) : (
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{bankForm.accountHolderName}</p>
                  )}
                </div>

                {/* IFSC Code */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">IFSC Branch Code</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.ifscCode}
                      onChange={(e) => setBankForm({ ...bankForm, ifscCode: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  ) : (
                    <p className="font-mono font-bold text-slate-900 dark:text-slate-100">{bankForm.ifscCode}</p>
                  )}
                </div>

                {/* Branch Name */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Bank Branch Location</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.branchName}
                      onChange={(e) => setBankForm({ ...bankForm, branchName: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    />
                  ) : (
                    <p className="text-slate-600 dark:text-slate-400">{bankForm.branchName}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Statutory Compliance Identifiers */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Statutory KYC & Tax Identifiers
                </h4>
                <Badge variant="indigo" size="sm">
                  TAX COMPLIANT
                </Badge>
              </div>

              <div className="space-y-3 text-xs">
                {/* PAN Number */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Permanent Account Number (PAN)</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.panNumber}
                      onChange={(e) => setBankForm({ ...bankForm, panNumber: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  ) : (
                    <p className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">{bankForm.panNumber || 'ABCDE1234F'}</p>
                  )}
                </div>

                {/* Aadhaar Number */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Aadhaar Card UID Number</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.aadhaarNumber}
                      onChange={(e) => setBankForm({ ...bankForm, aadhaarNumber: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  ) : (
                    <p className="font-mono font-bold text-slate-900 dark:text-slate-100">
                      {showMaskedBank ? bankForm.aadhaarNumber : maskString(bankForm.aadhaarNumber)}
                    </p>
                  )}
                </div>

                {/* UAN Number */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Universal Account Number (UAN / EPFO)</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.uanNumber}
                      onChange={(e) => setBankForm({ ...bankForm, uanNumber: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  ) : (
                    <p className="font-mono font-bold text-slate-900 dark:text-slate-100">{bankForm.uanNumber || '101490284729'}</p>
                  )}
                </div>

                {/* ESI Number */}
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">ESIC Insurance Number</label>
                  {isEditingBanking ? (
                    <input
                      type="text"
                      value={bankForm.esiNumber}
                      onChange={(e) => setBankForm({ ...bankForm, esiNumber: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
                    />
                  ) : (
                    <p className="font-mono font-bold text-slate-900 dark:text-slate-100">{bankForm.esiNumber || '31004829100001'}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ─── TAB 5: DOCUMENT MANAGEMENT WORKFLOW & COMPLIANCE DOSSIER ──────── */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          {/* Header & Upload Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
                  Compliance Dossier
                </span>
                <span className="text-xs text-slate-500">Document Review & Verification Engine</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Mandatory Compliance Documents & Employee Vault
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Employees upload required compliance proofs. Once marked as verified by HR, uploads are strictly locked against modifications.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<RefreshCw className={`w-3.5 h-3.5 ${docsLoading ? 'animate-spin' : ''}`} />}
                onClick={fetchDocuments}
                disabled={docsLoading}
              >
                Refresh
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Upload className="w-4 h-4" />}
                onClick={() => handleOpenUpload()}
              >
                Upload New Document
              </Button>
            </div>
          </div>

          {/* Compliance Checklist Cards */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Standard Compliance Requirements Matrix
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {complianceList.map((req) => {
                const doc = req.document;
                const isVerified = req.isVerified || doc?.status === 'verified';
                const isRejected = doc?.status === 'rejected';
                const isPending = doc?.status === 'pending';
                const isMissing = !doc;
                const isLocked = req.isLocked || isVerified;

                return (
                  <div
                    key={req.documentType}
                    className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                      isVerified
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/80 shadow-xs'
                        : isRejected
                        ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/80 shadow-xs'
                        : isPending
                        ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/80 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      {/* Top status header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 shadow-xs border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-center shrink-0">
                          {isVerified ? (
                            <Lock className="w-5 h-5 text-emerald-600" />
                          ) : isRejected ? (
                            <AlertCircle className="w-5 h-5 text-rose-600" />
                          ) : isPending ? (
                            <Clock className="w-5 h-5 text-amber-600" />
                          ) : (
                            <FileText className="w-5 h-5 text-slate-400" />
                          )}
                        </div>

                        <div className="text-right">
                          {isVerified && (
                            <Badge variant="success" size="sm" className="flex items-center gap-1 font-mono">
                              <Lock className="w-3 h-3" />
                              VERIFIED & LOCKED
                            </Badge>
                          )}
                          {isPending && (
                            <Badge variant="warning" size="sm" className="flex items-center gap-1 font-mono">
                              <Clock className="w-3 h-3" />
                              PENDING HR REVIEW
                            </Badge>
                          )}
                          {isRejected && (
                            <Badge variant="danger" size="sm" className="flex items-center gap-1 font-mono">
                              <AlertCircle className="w-3 h-3" />
                              ACTION REQUIRED
                            </Badge>
                          )}
                          {isMissing && (
                            <Badge variant="neutral" size="sm" className="font-mono">
                              NOT UPLOADED
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Title & Description */}
                      <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 line-clamp-1 mb-1">
                        {req.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mb-3">
                        {req.description}
                      </p>

                      {/* Document Details if uploaded */}
                      {doc && (
                        <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 text-[11px] space-y-1 mb-3">
                          <div className="flex justify-between text-slate-500">
                            <span>File Info:</span>
                            <span className="font-mono text-slate-700 dark:text-slate-300">
                              {doc.fileSize || '1.8 MB'} • {doc.fileType?.toUpperCase() || 'PDF'}
                            </span>
                          </div>
                          {doc.verifiedAt && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-medium">
                              <span>Verified on:</span>
                              <span>{formatDate(doc.verifiedAt)}</span>
                            </div>
                          )}
                          {isRejected && doc.rejectionReason && (
                            <div className="p-2 rounded-lg bg-rose-100/70 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 text-[10px] font-semibold mt-1">
                              HR Note: {doc.rejectionReason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions Row */}
                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        {doc ? (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<Download className="w-3.5 h-3.5" />}
                            onClick={() => window.open(doc.fileUrl, '_blank')}
                          >
                            Preview
                          </Button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Mandatory on boarding proof</span>
                        )}

                        {/* Upload / Re-upload Option */}
                        {isLocked && !isHRAdmin ? (
                          <div
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-100/70 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-semibold cursor-not-allowed"
                            title="Verified and locked by HR. Re-uploading is disabled."
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Upload Locked</span>
                          </div>
                        ) : (
                          <Button
                            variant={isRejected ? 'primary' : 'outline'}
                            size="sm"
                            icon={<Upload className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenUpload(req)}
                          >
                            {isRejected ? 'Re-upload Fix' : doc ? 'Replace File' : 'Upload Proof'}
                          </Button>
                        )}
                      </div>

                      {/* HR Administrator Verification Controls */}
                      {canVerifyDocuments && doc && (
                        <div className="pt-2 border-t border-slate-200/40 dark:border-slate-800/40 flex items-center justify-between gap-1.5">
                          {doc.status !== 'verified' ? (
                            <button
                              type="button"
                              onClick={() => handleOpenReviewModal(doc, 'verified')}
                              className="flex-1 py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Verify & Lock
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenReviewModal(doc, 'rejected')}
                              className="flex-1 py-1 px-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Unlock className="w-3 h-3 text-amber-500" />
                              Unlock / Re-audit
                            </button>
                          )}

                          {doc.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleOpenReviewModal(doc, 'rejected')}
                              className="py-1 px-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-[11px] font-semibold cursor-pointer border border-rose-200 dark:border-rose-900"
                            >
                              Reject
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteDocument(doc)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                            title="Delete document"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All Uploaded Documents Dossier Table */}
          <Card className="p-6">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4 flex items-center justify-between">
              <span>Complete Uploaded Documents Archive ({documents.length})</span>
            </h4>

            {documents.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No documents uploaded yet for this employee.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Document Title</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Lock State</th>
                      <th className="px-4 py-3 font-semibold">Uploaded Date</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {documents.map((d) => (
                      <tr key={d.id || d._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                          {d.title}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500 capitalize">
                          {d.category?.replace('_', ' ')}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            variant={d.status === 'verified' ? 'success' : d.status === 'rejected' ? 'danger' : 'warning'}
                            size="sm"
                          >
                            {d.status?.toUpperCase() || 'PENDING'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px]">
                          {d.isLocked || d.status === 'verified' ? (
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                              <Lock className="w-3 h-3" />
                              Locked
                            </span>
                          ) : (
                            <span className="text-slate-400 flex items-center gap-1">
                              <Unlock className="w-3 h-3" />
                              Unlocked
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {formatDate(d.createdAt || new Date().toISOString())}
                        </td>
                        <td className="px-4 py-3.5 text-right space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(d.fileUrl, '_blank')}
                          >
                            Download
                          </Button>

                          {canVerifyDocuments && d.status !== 'verified' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-emerald-600 border-emerald-300"
                              onClick={() => handleOpenReviewModal(d, 'verified')}
                            >
                              Verify
                            </Button>
                          )}

                          {/* Delete option: enabled for HR, or employee only if unlocked */}
                          {(canVerifyDocuments || (!d.isLocked && d.status !== 'verified')) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => handleDeleteDocument(d)}
                            >
                              Delete
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ─── UPLOAD DOCUMENT MODAL ─────────────────────────────────────────── */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title={selectedReqForUpload ? `Upload ${selectedReqForUpload.title}` : 'Upload Official Compliance Document'}
        description="Documents submitted will be reviewed and verified by HR Administration"
        size="md"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Document Title
            </label>
            <input
              type="text"
              placeholder="e.g. Aadhaar Card Front & Back"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Classification Category
            </label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
            >
              <option value="personal">Identity & KYC (Aadhaar / PAN / Passport)</option>
              <option value="company">Company HR & Employment Agreements</option>
              <option value="academic">Academic & Prior Experience Letters</option>
              <option value="tax_payroll">Tax & Banking (Cancelled Cheque / Form 16)</option>
              <option value="medical">Medical & Health Fitness</option>
              <option value="other">Other Official Record</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Remarks / Attestation Details (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Self-attested copy for annual compliance verification"
              value={uploadDescription}
              onChange={(e) => setUploadDescription(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            />
          </div>

          {/* File Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Document File (PDF, PNG, JPG)
            </label>
            <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-500">
              <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
              <span className="font-mono text-slate-700 dark:text-slate-300 truncate">{uploadFileName}</span>
              <button
                type="button"
                className="ml-auto text-indigo-600 hover:text-indigo-500 font-semibold text-[11px]"
                onClick={() => setUploadFileName(`Document_${Date.now()}.pdf`)}
              >
                Browse File
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Maximum file size: 10 MB. High resolution PDF preferred.</p>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="ghost" type="button" onClick={() => setIsUploadModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" icon={<Upload className="w-4 h-4" />} disabled={saving}>
              {saving ? 'Uploading...' : 'Submit Document'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ─── HR REVIEW & VERIFY MODAL ─────────────────────────────────────── */}
      <Modal
        isOpen={reviewDocModal.isOpen}
        onClose={() => setReviewDocModal({ ...reviewDocModal, isOpen: false })}
        title={reviewDocModal.action === 'verified' ? 'Verify & Lock Compliance Document' : 'Reject Document with Feedback'}
        description={`Audit review for: ${reviewDocModal.doc?.title}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Employee:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{activeEmp.firstName} {activeEmp.lastName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Document:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{reviewDocModal.doc?.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Action Effect:</span>
              <span className={`font-bold ${reviewDocModal.action === 'verified' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {reviewDocModal.action === 'verified'
                  ? 'Marks verified & locks employee upload/modification'
                  : 'Rejects & unlocks upload so employee can re-submit'}
              </span>
            </div>
          </div>

          {reviewDocModal.action === 'verified' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Verification Audit Notes (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Verified against official government UIDAI records. Attested by HR."
                value={reviewDocModal.notes}
                onChange={(e) => setReviewDocModal({ ...reviewDocModal, notes: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1">
                Reason for Rejection (Required feedback for employee)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Document copy is illegible. Please upload clear scan of both sides."
                value={reviewDocModal.rejectionReason}
                onChange={(e) => setReviewDocModal({ ...reviewDocModal, rejectionReason: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-rose-300 dark:border-rose-700 text-xs text-rose-900 dark:text-rose-100"
                required
              />
            </div>
          )}

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setReviewDocModal({ ...reviewDocModal, isOpen: false })}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant={reviewDocModal.action === 'verified' ? 'primary' : 'danger'}
              type="button"
              onClick={handleConfirmReview}
              disabled={saving || (reviewDocModal.action === 'rejected' && !reviewDocModal.rejectionReason.trim())}
            >
              {saving ? 'Processing...' : reviewDocModal.action === 'verified' ? 'Confirm & Lock Document' : 'Confirm Rejection'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
