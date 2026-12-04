import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import Button from '@/src/components/ui/Button';
import { COLORS, SPACING, BORDER_RADIUS } from '@/src/constants/theme';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

// ─── PRESET DATA LISTS ────────────────────────────────────────────────────────

const DEFAULT_EMPLOYMENT_TYPES = [
  { _id: 'et1', title: 'Full-Time', description: 'Standard permanent corporate employee with full company benefits', color: '#4F46E5' },
  { _id: 'et2', title: 'Part-Time', description: 'Defined working hours per week, pro-rated statutory leaves', color: '#059669' },
  { _id: 'et3', title: 'Contract', description: 'Fixed-term employment based on project contract agreement', color: '#D97706' },
  { _id: 'et4', title: 'Intern', description: 'College graduate trainee or student intern on stipend', color: '#7C3AED' },
  { _id: 'et5', title: 'Probation', description: 'New recruit under probation period prior to confirmation', color: '#EA580C' },
  { _id: 'et6', title: 'Temporary', description: 'Short-term workforce support for seasonal operations', color: '#0284C7' },
  { _id: 'et7', title: 'Consultant', description: 'External domain expert or specialized advisory consultant', color: '#DB2777' },
];

const DEFAULT_DEPARTMENTS = [
  { _id: 'dept-1', name: 'Engineering', description: 'Software engineering, DevOps, & infrastructure' },
  { _id: 'dept-2', name: 'Human Resources', description: 'People operations, payroll & talent acquisition' },
  { _id: 'dept-3', name: 'Product & Design', description: 'Product roadmap, UX research & UI design' },
  { _id: 'dept-4', name: 'Sales & Business Dev', description: 'Enterprise sales, partnerships & growth' },
  { _id: 'dept-5', name: 'Marketing', description: 'Brand marketing, digital campaigns & PR' },
  { _id: 'dept-6', name: 'Operations', description: 'Project management & delivery operations' },
  { _id: 'dept-7', name: 'Finance & Accounts', description: 'Corporate finance, billing & audit' },
];

const DEFAULT_DESIGNATIONS = [
  { _id: 'd1', title: 'Software Engineer', department: 'Engineering', level: 'Mid' },
  { _id: 'd2', title: 'Senior Software Engineer', department: 'Engineering', level: 'Senior' },
  { _id: 'd3', title: 'Frontend Developer', department: 'Engineering', level: 'Mid' },
  { _id: 'd4', title: 'Backend Engineer', department: 'Engineering', level: 'Mid' },
  { _id: 'd5', title: 'Technical Team Lead', department: 'Engineering', level: 'Lead' },
  { _id: 'd6', title: 'Engineering Manager', department: 'Engineering', level: 'Manager' },
  { _id: 'd7', title: 'Product Manager', department: 'Product & Design', level: 'Senior' },
  { _id: 'd8', title: 'UI / UX Designer', department: 'Product & Design', level: 'Mid' },
  { _id: 'd9', title: 'QA / Test Automation Engineer', department: 'Engineering', level: 'Mid' },
  { _id: 'd10', title: 'HR Operations Lead', department: 'Human Resources', level: 'Senior' },
  { _id: 'd11', title: 'HR Generalist / Executive', department: 'Human Resources', level: 'Mid' },
  { _id: 'd12', title: 'Operations Associate', department: 'Operations', level: 'Junior' },
  { _id: 'd13', title: 'Business Analyst', department: 'Operations', level: 'Mid' },
  { _id: 'd14', title: 'Sales Executive', department: 'Sales & Business Dev', level: 'Mid' },
  { _id: 'd15', title: 'Marketing Specialist', department: 'Marketing', level: 'Mid' },
];

const PRESET_OFFICE_BRANCHES = [
  {
    name: 'Main Headquarters (Bangalore)',
    address: 'Embassy TechVillage, Outer Ring Road, Bellandur, Bangalore, KA 560103',
    latitude: 12.9279,
    longitude: 77.6833,
  },
  {
    name: 'Tech Park Hub (Hyderabad)',
    address: 'Cyber Towers, HITEC City, Madhapur, Hyderabad, TS 500081',
    latitude: 17.4435,
    longitude: 78.3772,
  },
  {
    name: 'Corporate Office (Mumbai)',
    address: 'One BKC, G Block, Bandra Kurla Complex, Mumbai, MH 400051',
    latitude: 19.0657,
    longitude: 72.8687,
  },
  {
    name: 'Innovation Center (Delhi NCR)',
    address: 'DLF Cyber City, Building 10, DLF Phase 2, Gurugram, HR 122002',
    latitude: 28.4949,
    longitude: 77.0895,
  },
  {
    name: 'Regional Branch (Pune)',
    address: 'Magarpatta Cybercity, Tower 7, Hadapsar, Pune, MH 411028',
    latitude: 18.5146,
    longitude: 73.9304,
  },
];

const SHIFT_OPTIONS = [
  'General (09:30 AM - 06:30 PM)',
  'Early Morning (07:00 AM - 04:00 PM)',
  'Afternoon Shift (01:00 PM - 10:00 PM)',
  'Night Shift (09:00 PM - 06:00 AM)',
  'Flexible Hours (Core: 11:00 AM - 04:00 PM)',
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed'];
const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const GENDERS = ['male', 'female', 'other'];

export default function HRAddEmployeeScreen() {
  const router = useRouter();

  // ─── 1. Role & Identity Credentials ─────────────────────────────────────────
  const [role, setRole] = useState<'employee' | 'manager'>('employee');
  const [employeeId, setEmployeeId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');

  // ─── 2. Organization, Designation & Department ──────────────────────────────
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departmentName, setDepartmentName] = useState('');
  const [reportingManager, setReportingManager] = useState('');

  // ─── 3. Employment Type (Configurable with CRUD) ─────────────────────────────
  const [employmentType, setEmploymentType] = useState('Full-Time');

  // ─── 4. Work Location Mode & Geofence Policy ─────────────────────────────────
  const [workMode, setWorkMode] = useState<'office' | 'remote' | 'hybrid'>('office');
  const [selectedBranch, setSelectedBranch] = useState(PRESET_OFFICE_BRANCHES[0].name);
  const [officeAddress, setOfficeAddress] = useState(PRESET_OFFICE_BRANCHES[0].address);
  const [officeLat, setOfficeLat] = useState(String(PRESET_OFFICE_BRANCHES[0].latitude));
  const [officeLng, setOfficeLng] = useState(String(PRESET_OFFICE_BRANCHES[0].longitude));

  // Remote & Hybrid Coordinates
  const [remoteAddress, setRemoteAddress] = useState('Home / Remote Workspace');
  const [remoteLat, setRemoteLat] = useState('12.9716');
  const [remoteLng, setRemoteLng] = useState('77.5946');
  const [remoteRadius, setRemoteRadius] = useState(200);

  // Hybrid Schedule
  const [hybridMandatoryDays, setHybridMandatoryDays] = useState<string[]>(['Monday', 'Wednesday']);
  const [hybridFrequencyCount, setHybridFrequencyCount] = useState<string>('2');
  const [hybridFrequencyPeriod, setHybridFrequencyPeriod] = useState<'week' | 'month'>('week');

  // ─── 5. Compensation & Payroll Details (NEW) ────────────────────────────────
  const [annualSalary, setAnnualSalary] = useState('850000');
  const [basicSalary, setBasicSalary] = useState('42500');
  const [hraSalary, setHraSalary] = useState('21250');
  const [grade, setGrade] = useState('G4');
  const [experience, setExperience] = useState('3.0 Years');

  // ─── 6. Statutory & Tax Compliance Identifiers (NEW) ─────────────────────────
  const [panNumber, setPanNumber] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [uanNumber, setUanNumber] = useState('');
  const [esiNumber, setEsiNumber] = useState('');

  // ─── 7. Banking & Disbursement Details (NEW) ─────────────────────────────────
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  // ─── 8. Work Shift & Schedule (NEW) ──────────────────────────────────────────
  const [shiftTiming, setShiftTiming] = useState(SHIFT_OPTIONS[0]);

  // ─── 9. Personal Demographics & Dates ───────────────────────────────────────
  const [dateOfJoining, setDateOfJoining] = useState(new Date().toISOString().split('T')[0]);
  const [dateOfBirth, setDateOfBirth] = useState('1996-05-15');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [maritalStatus, setMaritalStatus] = useState('Single');

  // ─── 10. Address & Emergency Contact ────────────────────────────────────────
  const [addressStreet, setAddressStreet] = useState('');
  const [addressCity, setAddressCity] = useState('Bangalore');
  const [addressState, setAddressState] = useState('Karnataka');
  const [addressZipCode, setAddressZipCode] = useState('560001');

  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactRelation, setEmergencyContactRelation] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // ─── Dropdown Lists & Search States ─────────────────────────────────────────
  const [availableManagers, setAvailableManagers] = useState<any[]>([]);
  const [availableDesignations, setAvailableDesignations] = useState<any[]>(DEFAULT_DESIGNATIONS);
  const [availableDepartments, setAvailableDepartments] = useState<any[]>(DEFAULT_DEPARTMENTS);
  const [availableEmploymentTypes, setAvailableEmploymentTypes] = useState<any[]>(DEFAULT_EMPLOYMENT_TYPES);

  const [deptSearch, setDeptSearch] = useState('');
  const [designationSearch, setDesignationSearch] = useState('');
  const [managerSearch, setManagerSearch] = useState('');
  const [empTypeSearch, setEmpTypeSearch] = useState('');

  // Modals visibility
  const [showMgrModal, setShowMgrModal] = useState(false);
  const [showDesignationModal, setShowDesignationModal] = useState(false);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showEmpTypeModal, setShowEmpTypeModal] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Department CRUD Sub-Modal State
  const [showDeptFormModal, setShowDeptFormModal] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptFormName, setDeptFormName] = useState('');
  const [deptFormDesc, setDeptFormDesc] = useState('');
  const [savingDept, setSavingDept] = useState(false);

  // Designation CRUD Sub-Modal State
  const [showDesigFormModal, setShowDesigFormModal] = useState(false);
  const [editingDesigId, setEditingDesigId] = useState<string | null>(null);
  const [desigFormTitle, setDesigFormTitle] = useState('');
  const [desigFormDept, setDesigFormDept] = useState('');
  const [desigFormLevel, setDesigFormLevel] = useState('Mid');
  const [desigFormDesc, setDesigFormDesc] = useState('');
  const [savingDesig, setSavingDesig] = useState(false);

  // Employment Type CRUD Sub-Modal State
  const [showEmpTypeFormModal, setShowEmpTypeFormModal] = useState(false);
  const [editingEmpTypeId, setEditingEmpTypeId] = useState<string | null>(null);
  const [empTypeFormTitle, setEmpTypeFormTitle] = useState('');
  const [empTypeFormDesc, setEmpTypeFormDesc] = useState('');
  const [empTypeFormColor, setEmpTypeFormColor] = useState('#4F46E5');
  const [savingEmpType, setSavingEmpType] = useState(false);

  // Helper to generate sequential EMP ID
  const generateNewEmpId = (chosenRole: 'employee' | 'manager') => {
    const prefix = chosenRole === 'manager' ? 'MGR' : 'EMP';
    const randNum = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${randNum}`;
  };

  const loadDepartments = async () => {
    try {
      const res = await api.get(ENDPOINTS.DEPARTMENTS.BASE);
      const list = res?.data?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setAvailableDepartments(list);
      }
    } catch (_) {}
  };

  const loadDesignations = async () => {
    try {
      const res = await api.get(ENDPOINTS.DESIGNATIONS.BASE);
      const list = res?.data?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setAvailableDesignations(list);
      }
    } catch (_) {}
  };

  const loadEmploymentTypes = async () => {
    try {
      const res = await api.get(ENDPOINTS.EMPLOYMENT_TYPES.BASE);
      const list = res?.data?.data || [];
      if (Array.isArray(list) && list.length > 0) {
        setAvailableEmploymentTypes(list);
      }
    } catch (_) {}
  };

  useEffect(() => {
    if (!employeeId) {
      setEmployeeId(generateNewEmpId(role));
    }

    // Fetch managers
    api
      .get(ENDPOINTS.USERS.BASE, { params: { limit: 100 } })
      .then((res: any) => {
        const payload = res?.data?.data || res?.data;
        const list = payload?.users || (Array.isArray(payload) ? payload : []);
        if (Array.isArray(list) && list.length > 0) {
          const filtered = list.filter(
            (u: any) =>
              u?.role === 'manager' ||
              u?.role === 'admin' ||
              /manager|lead|director|head|supervisor/i.test(u?.designation || '')
          );
          setAvailableManagers(filtered.length > 0 ? filtered : list);
        }
      })
      .catch(() => {});

    loadDepartments();
    loadDesignations();
    loadEmploymentTypes();
  }, []);

  // Recalculate monthly basic & HRA when annual CTC changes
  const handleAnnualSalaryChange = (val: string) => {
    setAnnualSalary(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      const monthlyGross = Math.round(num / 12);
      const basic = Math.round(monthlyGross * 0.5);
      const hra = Math.round(basic * 0.5);
      setBasicSalary(String(basic));
      setHraSalary(String(hra));
    }
  };

  const handleSelectBranch = (branch: typeof PRESET_OFFICE_BRANCHES[0]) => {
    setSelectedBranch(branch.name);
    setOfficeAddress(branch.address);
    setOfficeLat(String(branch.latitude));
    setOfficeLng(String(branch.longitude));
    setShowBranchModal(false);
  };

  const toggleHybridDay = (day: string) => {
    if (hybridMandatoryDays.includes(day)) {
      setHybridMandatoryDays(hybridMandatoryDays.filter((d) => d !== day));
    } else {
      setHybridMandatoryDays([...hybridMandatoryDays, day]);
    }
  };

  const handleDetectGPS = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6);
          const lng = pos.coords.longitude.toFixed(6);
          setRemoteLat(lat);
          setRemoteLng(lng);
          Alert.alert('GPS Coordinates Detected', `Latitude: ${lat}\nLongitude: ${lng}`);
        },
        () => {
          Alert.alert('Location Notice', 'Could not access GPS automatically. Please verify coordinate inputs.');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      Alert.alert('Manual Coordinates', 'Please enter your latitude and longitude numbers in the fields below.');
    }
  };

  // ─── DEPARTMENT CRUD ────────────────────────────────────────────────────────
  const openCreateDeptModal = () => {
    setEditingDeptId(null);
    setDeptFormName('');
    setDeptFormDesc('');
    setShowDeptFormModal(true);
  };

  const openEditDeptModal = (dept: any) => {
    setEditingDeptId(dept._id || dept.id);
    setDeptFormName(dept.name || '');
    setDeptFormDesc(dept.description || '');
    setShowDeptFormModal(true);
  };

  const handleSaveDept = async () => {
    if (!deptFormName.trim()) {
      Alert.alert('Validation Error', 'Department name is required.');
      return;
    }
    try {
      setSavingDept(true);
      if (editingDeptId) {
        await api.put(`${ENDPOINTS.DEPARTMENTS.BASE}/${editingDeptId}`, {
          name: deptFormName.trim(),
          description: deptFormDesc.trim(),
        });
        Alert.alert('Success', `Department "${deptFormName.trim()}" updated.`);
      } else {
        const res = await api.post(ENDPOINTS.DEPARTMENTS.BASE, {
          name: deptFormName.trim(),
          description: deptFormDesc.trim(),
        });
        const created = res?.data?.data;
        if (created) {
          setDepartmentId(created._id || created.id);
          setDepartmentName(created.name);
        }
        Alert.alert('Success', `Department "${deptFormName.trim()}" created.`);
      }
      setShowDeptFormModal(false);
      await loadDepartments();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not save department.');
    } finally {
      setSavingDept(false);
    }
  };

  const handleDeleteDept = (dept: any) => {
    const dId = dept._id || dept.id;
    Alert.alert(
      'Delete Department',
      `Are you sure you want to delete "${dept.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`${ENDPOINTS.DEPARTMENTS.BASE}/${dId}`);
              if (departmentId === dId) {
                setDepartmentId('');
                setDepartmentName('');
              }
              await loadDepartments();
              Alert.alert('Deleted', `Department "${dept.name}" deleted.`);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete department.');
            }
          },
        },
      ]
    );
  };

  // ─── DESIGNATION CRUD ───────────────────────────────────────────────────────
  const openCreateDesigModal = () => {
    setEditingDesigId(null);
    setDesigFormTitle('');
    setDesigFormDept(departmentName || 'Engineering');
    setDesigFormLevel('Mid');
    setDesigFormDesc('');
    setShowDesigFormModal(true);
  };

  const openEditDesigModal = (desig: any) => {
    setEditingDesigId(desig._id || desig.id);
    setDesigFormTitle(desig.title || '');
    setDesigFormDept(desig.department || departmentName || 'General');
    setDesigFormLevel(desig.level || 'Mid');
    setDesigFormDesc(desig.description || '');
    setShowDesigFormModal(true);
  };

  const handleSaveDesig = async () => {
    if (!desigFormTitle.trim()) {
      Alert.alert('Validation Error', 'Designation title is required.');
      return;
    }
    try {
      setSavingDesig(true);
      if (editingDesigId) {
        await api.put(`${ENDPOINTS.DESIGNATIONS.BASE}/${editingDesigId}`, {
          title: desigFormTitle.trim(),
          department: desigFormDept.trim(),
          level: desigFormLevel,
          description: desigFormDesc.trim(),
        });
        Alert.alert('Success', `Designation "${desigFormTitle.trim()}" updated.`);
      } else {
        const res = await api.post(ENDPOINTS.DESIGNATIONS.BASE, {
          title: desigFormTitle.trim(),
          department: desigFormDept.trim(),
          level: desigFormLevel,
          description: desigFormDesc.trim(),
        });
        const created = res?.data?.data;
        if (created) {
          setDesignation(created.title);
        }
        Alert.alert('Success', `Designation "${desigFormTitle.trim()}" created.`);
      }
      setShowDesigFormModal(false);
      await loadDesignations();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not save designation.');
    } finally {
      setSavingDesig(false);
    }
  };

  const handleDeleteDesig = (desig: any) => {
    const dId = desig._id || desig.id;
    Alert.alert(
      'Delete Designation',
      `Are you sure you want to delete "${desig.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`${ENDPOINTS.DESIGNATIONS.BASE}/${dId}`);
              if (designation === desig.title) {
                setDesignation('');
              }
              await loadDesignations();
              Alert.alert('Deleted', `Designation "${desig.title}" deleted.`);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete designation.');
            }
          },
        },
      ]
    );
  };

  // ─── EMPLOYMENT TYPE CRUD ───────────────────────────────────────────────────
  const openCreateEmpTypeModal = () => {
    setEditingEmpTypeId(null);
    setEmpTypeFormTitle('');
    setEmpTypeFormDesc('');
    setEmpTypeFormColor('#4F46E5');
    setShowEmpTypeFormModal(true);
  };

  const openEditEmpTypeModal = (typeItem: any) => {
    setEditingEmpTypeId(typeItem._id || typeItem.id);
    setEmpTypeFormTitle(typeItem.title || '');
    setEmpTypeFormDesc(typeItem.description || '');
    setEmpTypeFormColor(typeItem.color || '#4F46E5');
    setShowEmpTypeFormModal(true);
  };

  const handleSaveEmpType = async () => {
    if (!empTypeFormTitle.trim()) {
      Alert.alert('Validation Error', 'Employment type title is required.');
      return;
    }
    try {
      setSavingEmpType(true);
      if (editingEmpTypeId) {
        await api.put(`${ENDPOINTS.EMPLOYMENT_TYPES.BASE}/${editingEmpTypeId}`, {
          title: empTypeFormTitle.trim(),
          description: empTypeFormDesc.trim(),
          color: empTypeFormColor,
        });
        Alert.alert('Success', `Employment type "${empTypeFormTitle.trim()}" updated.`);
      } else {
        const res = await api.post(ENDPOINTS.EMPLOYMENT_TYPES.BASE, {
          title: empTypeFormTitle.trim(),
          description: empTypeFormDesc.trim(),
          color: empTypeFormColor,
        });
        const created = res?.data?.data;
        if (created) {
          setEmploymentType(created.title);
        }
        Alert.alert('Success', `Employment type "${empTypeFormTitle.trim()}" created.`);
      }
      setShowEmpTypeFormModal(false);
      await loadEmploymentTypes();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not save employment type.');
    } finally {
      setSavingEmpType(false);
    }
  };

  const handleDeleteEmpType = (typeItem: any) => {
    const tId = typeItem._id || typeItem.id;
    Alert.alert(
      'Delete Employment Type',
      `Are you sure you want to delete "${typeItem.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`${ENDPOINTS.EMPLOYMENT_TYPES.BASE}/${tId}`);
              if (employmentType === typeItem.title) {
                setEmploymentType('Full-Time');
              }
              await loadEmploymentTypes();
              Alert.alert('Deleted', `Employment type "${typeItem.title}" deleted.`);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete employment type.');
            }
          },
        },
      ]
    );
  };

  // Filtered lists
  const filteredDepartments = useMemo(() => {
    if (!deptSearch.trim()) return availableDepartments;
    const q = deptSearch.toLowerCase();
    return availableDepartments.filter(
      (d) => d?.name?.toLowerCase().includes(q) || d?.description?.toLowerCase().includes(q)
    );
  }, [availableDepartments, deptSearch]);

  const filteredDesignations = useMemo(() => {
    if (!designationSearch.trim()) return availableDesignations;
    const q = designationSearch.toLowerCase();
    return availableDesignations.filter(
      (d) =>
        d?.title?.toLowerCase().includes(q) ||
        d?.department?.toLowerCase().includes(q) ||
        d?.level?.toLowerCase().includes(q)
    );
  }, [availableDesignations, designationSearch]);

  const filteredEmploymentTypes = useMemo(() => {
    if (!empTypeSearch.trim()) return availableEmploymentTypes;
    const q = empTypeSearch.toLowerCase();
    return availableEmploymentTypes.filter(
      (t) => t?.title?.toLowerCase().includes(q) || t?.description?.toLowerCase().includes(q)
    );
  }, [availableEmploymentTypes, empTypeSearch]);

  const filteredManagers = useMemo(() => {
    if (!managerSearch.trim()) return availableManagers;
    const q = managerSearch.toLowerCase();
    return availableManagers.filter(
      (m) =>
        m?.firstName?.toLowerCase().includes(q) ||
        m?.lastName?.toLowerCase().includes(q) ||
        m?.email?.toLowerCase().includes(q) ||
        m?.designation?.toLowerCase().includes(q) ||
        m?.employeeId?.toLowerCase().includes(q)
    );
  }, [availableManagers, managerSearch]);

  const handleSelectDesignation = (selectedItem: any) => {
    setDesignation(selectedItem.title);
    if (selectedItem.department) {
      const matchedDept = availableDepartments.find(
        (d) => d?.name?.toLowerCase() === selectedItem.department?.toLowerCase()
      );
      if (matchedDept) {
        setDepartmentId(matchedDept._id);
        setDepartmentName(matchedDept.name);
      } else {
        setDepartmentName(selectedItem.department);
      }
    }
    setShowDesignationModal(false);
  };

  const handleSelectDepartment = (dept: any) => {
    setDepartmentId(dept._id);
    setDepartmentName(dept.name);
    setShowDeptModal(false);
  };

  const handleSelectEmploymentType = (typeItem: any) => {
    setEmploymentType(typeItem.title);
    setShowEmpTypeModal(false);
  };

  // ─── FINAL SUBMISSION ───────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!employeeId.trim()) {
      Alert.alert('Validation Error', 'Employee ID is required.');
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      Alert.alert('Validation Error', 'First name, last name, and work email are mandatory.');
      return;
    }
    if (!designation.trim()) {
      Alert.alert('Validation Error', 'Please select or create a Designation.');
      return;
    }
    if (!password.trim() || password.length < 6) {
      Alert.alert('Validation Error', 'Password must be at least 6 characters.');
      return;
    }

    try {
      setSaving(true);
      const selectedMgr = availableManagers.find(
        (m) => (m._id || m.id) === reportingManager
      );
      const mgrName = selectedMgr
        ? `${selectedMgr.firstName || ''} ${selectedMgr.lastName || ''}`.trim()
        : undefined;

      let descriptiveLocation = '';
      if (workMode === 'office') {
        descriptiveLocation = `${selectedBranch} (Office)`;
      } else if (workMode === 'remote') {
        descriptiveLocation = `Remote (${remoteAddress || 'Work from Home'})`;
      } else {
        descriptiveLocation = `Hybrid (${selectedBranch} + Remote)`;
      }

      const parsedOfficeLat = parseFloat(officeLat) || 12.9279;
      const parsedOfficeLng = parseFloat(officeLng) || 77.6833;
      const parsedRemoteLat = parseFloat(remoteLat) || 12.9716;
      const parsedRemoteLng = parseFloat(remoteLng) || 77.5946;
      const frequencyNum = parseInt(hybridFrequencyCount, 10) || 2;
      const numAnnualSalary = parseFloat(annualSalary) || 850000;
      const numBasic = parseFloat(basicSalary) || Math.round((numAnnualSalary / 12) * 0.5);
      const numHra = parseFloat(hraSalary) || Math.round(numBasic * 0.5);

      const payload: any = {
        employeeId: employeeId.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim() || undefined,
        designation: designation.trim(),
        department: departmentId || departmentName.trim() || undefined,
        role,
        reportingManager: reportingManager || undefined,
        reportingManagerName: mgrName,
        employmentType,
        workMode,
        workLocation: descriptiveLocation,
        workLocationPolicy: {
          type: workMode,
          officeBranch: selectedBranch,
          officeAddress: officeAddress.trim(),
          officeCoordinates: {
            latitude: parsedOfficeLat,
            longitude: parsedOfficeLng,
          },
          remoteCoordinates: {
            latitude: parsedRemoteLat,
            longitude: parsedRemoteLng,
          },
          remoteAddress: remoteAddress.trim(),
          hybridMandatoryDays,
          hybridFrequency: {
            count: frequencyNum,
            period: hybridFrequencyPeriod,
          },
          hybridNotes:
            workMode === 'hybrid'
              ? `Mandatory office days: ${hybridMandatoryDays.join(', ') || 'As chosen'} (${frequencyNum} days/${hybridFrequencyPeriod}). Remaining days are remote.`
              : '',
        },
        homeLocation: {
          latitude: parsedRemoteLat,
          longitude: parsedRemoteLng,
          address: remoteAddress.trim(),
          radiusMeters: remoteRadius,
          isApproved: true,
        },
        hybridSchedule: {
          officeDays: hybridMandatoryDays,
          minOfficeDaysPerWeek: frequencyNum,
        },
        // Compensation & Salary
        annualSalary: numAnnualSalary,
        salary: {
          basic: numBasic,
          hra: numHra,
          transport: 3000,
          medical: 2500,
          special: Math.max(0, Math.round(numAnnualSalary / 12) - (numBasic + numHra + 5500)),
        },
        grade: grade.trim() || 'G4',
        experience: experience.trim() || '3.0 Years',
        // Statutory details
        panNumber: panNumber.trim().toUpperCase() || undefined,
        aadhaarNumber: aadhaarNumber.trim() || undefined,
        uanNumber: uanNumber.trim() || undefined,
        esiNumber: esiNumber.trim() || undefined,
        // Banking details
        bankDetails: {
          bankName: bankName.trim() || 'HDFC Bank',
          accountNumber: accountNumber.trim() || undefined,
          ifscCode: ifscCode.trim().toUpperCase() || undefined,
        },
        // Work Schedule
        shiftTiming,
        // Dates & Demographics
        dateOfJoining: dateOfJoining || new Date().toISOString(),
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender,
        bloodGroup,
        maritalStatus,
        nationality: 'Indian',
        // Address
        address: {
          street: addressStreet.trim() || undefined,
          city: addressCity.trim() || undefined,
          state: addressState.trim() || undefined,
          zipCode: addressZipCode.trim() || undefined,
          country: 'India',
        },
      };

      if (emergencyContactName.trim()) {
        payload.emergencyContact = {
          name: emergencyContactName.trim(),
          relationship: emergencyContactRelation.trim() || 'Emergency Contact',
          phone: emergencyContactPhone.trim() || phone.trim() || '',
        };
      }

      await api.post(ENDPOINTS.USERS.BASE, payload);

      Alert.alert(
        'Staff Member Successfully Onboarded!',
        `Account for ${firstName} ${lastName} (${employeeId.trim()}) has been provisioned under ${departmentName || 'General'} as ${designation} with ${employmentType} (${workMode.toUpperCase()}) configuration.\n\nWelcome credentials dispatched to ${email}.`,
        [{ text: 'View Directory', onPress: () => router.back() }]
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to onboard staff member. Please check form inputs.';
      Alert.alert('Onboarding Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const selectedMgrObj = availableManagers.find((m) => (m._id || m.id) === reportingManager);
  const selectedMgrDisplayName = selectedMgrObj
    ? `${selectedMgrObj.firstName || ''} ${selectedMgrObj.lastName || ''}`.trim()
    : 'None (Direct Report to Company)';

  const selectedEmpTypeObj = availableEmploymentTypes.find((t) => t.title === employmentType);

  return (
    <ScreenWrapper>
      <Header
        title="Employee Onboarding"
        subtitle="Provision comprehensive staff account & policy"
        showBack
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Modern Top Hero Banner */}
        <LinearGradient
          colors={['#1E1B4B', '#312E81', '#4338CA']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={styles.heroHeaderRow}>
            <View style={styles.heroIconCircle}>
              <Ionicons name="person-add" size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>New Employee Profile</Text>
              <Text style={styles.heroSubtitle}>
                Complete identity, work policy, compensation & statutory registration
              </Text>
            </View>
          </View>

          {/* Quick Summary Strip */}
          <View style={styles.heroPillRow}>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>ID: {employeeId || '...'}</Text>
            </View>
            <View style={[styles.heroPill, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
              <Text style={styles.heroPillText}>{employmentType}</Text>
            </View>
            <View style={[styles.heroPill, { backgroundColor: 'rgba(74, 222, 128, 0.25)' }]}>
              <Text style={[styles.heroPillText, { color: '#86EFAC' }]}>{workMode.toUpperCase()}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* ─── SECTION 1: ROLE & BASIC CREDENTIALS ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#EEF2FF' }]}>
              <Text style={[styles.sectionNumText, { color: '#4338CA' }]}>1</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Account Role & Identity</Text>
              <Text style={styles.sectionSub}>Login credentials and system authorization level</Text>
            </View>
          </View>

          {/* Role Segment Selector */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Account Role <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.roleSegment}>
              <Pressable
                style={[styles.roleOption, role === 'employee' && styles.roleOptionActive]}
                onPress={() => {
                  setRole('employee');
                  setEmployeeId(generateNewEmpId('employee'));
                }}
              >
                <Ionicons
                  name="person-outline"
                  size={16}
                  color={role === 'employee' ? '#4338CA' : COLORS.textSecondary}
                />
                <Text style={[styles.roleOptionText, role === 'employee' && styles.roleOptionTextActive]}>
                  Staff Employee
                </Text>
              </Pressable>

              <Pressable
                style={[styles.roleOption, role === 'manager' && styles.roleOptionActive]}
                onPress={() => {
                  setRole('manager');
                  setEmployeeId(generateNewEmpId('manager'));
                  setReportingManager('');
                }}
              >
                <Ionicons
                  name="briefcase-outline"
                  size={16}
                  color={role === 'manager' ? '#4338CA' : COLORS.textSecondary}
                />
                <Text style={[styles.roleOptionText, role === 'manager' && styles.roleOptionTextActive]}>
                  Manager / Team Lead
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Employee ID */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                Employee ID <Text style={styles.required}>*</Text>
              </Text>
              <Pressable
                style={styles.autoGenButton}
                onPress={() => setEmployeeId(generateNewEmpId(role))}
              >
                <Ionicons name="sparkles" size={12} color="#4338CA" />
                <Text style={styles.autoGenButtonText}>Regenerate</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              placeholder="e.g. EMP-1042"
              placeholderTextColor={COLORS.textTertiary}
              value={employeeId}
              onChangeText={setEmployeeId}
            />
          </View>

          {/* First & Last Name */}
          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>
                First Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Rahul"
                placeholderTextColor={COLORS.textTertiary}
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>
                Last Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Sharma"
                placeholderTextColor={COLORS.textTertiary}
                value={lastName}
                onChangeText={setLastName}
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Work Email Address <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="rahul.sharma@company.com"
              placeholderTextColor={COLORS.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          {/* Password */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Initial Password <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Temporary login password (min 6 chars)"
                placeholderTextColor={COLORS.textTertiary}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <Pressable
                style={styles.passwordToggle}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>
          </View>

          {/* Phone */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Contact Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="+91 98765 43210"
              placeholderTextColor={COLORS.textTertiary}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>
        </View>

        {/* ─── SECTION 2: DESIGNATION & DEPARTMENT WITH INLINE CRUD ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#F0FDF4' }]}>
              <Text style={[styles.sectionNumText, { color: '#16A34A' }]}>2</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Designation & Department Management</Text>
              <Text style={styles.sectionSub}>Select, create, edit or delete organization titles & units</Text>
            </View>
          </View>

          {/* Designation Dropdown */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                Designation / Job Title <Text style={styles.required}>*</Text>
              </Text>
              <Pressable style={styles.manageBadge} onPress={openCreateDesigModal}>
                <Ionicons name="add-circle" size={13} color="#4338CA" />
                <Text style={styles.manageBadgeText}>+ New Designation</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.pickerTrigger}
              onPress={() => {
                setDesignationSearch('');
                setShowDesignationModal(true);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.pickerTriggerText,
                    !designation && { color: COLORS.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {designation || 'Tap to select or create Designation...'}
                </Text>
                {designation ? (
                  <Text style={styles.pickerTriggerSub}>
                    HR Managed • Tap to change, edit or delete
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {/* Department Dropdown */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                Department <Text style={styles.required}>*</Text>
              </Text>
              <Pressable style={styles.manageBadge} onPress={openCreateDeptModal}>
                <Ionicons name="add-circle" size={13} color="#4338CA" />
                <Text style={styles.manageBadgeText}>+ New Department</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.pickerTrigger}
              onPress={() => {
                setDeptSearch('');
                setShowDeptModal(true);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.pickerTriggerText,
                    !departmentName && { color: COLORS.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {departmentName || 'Tap to select or create Department...'}
                </Text>
                {departmentName ? (
                  <Text style={styles.pickerTriggerSub}>
                    HR Managed • Tap to change, edit or delete
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {/* Reporting Manager Dropdown */}
          {role === 'employee' ? (
            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Assigned Reporting Manager / Team Lead</Text>
              <Pressable
                style={styles.pickerTrigger}
                onPress={() => {
                  setManagerSearch('');
                  setShowMgrModal(true);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.pickerTriggerText,
                      !reportingManager && { color: COLORS.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {selectedMgrDisplayName}
                  </Text>
                  {selectedMgrObj && (
                    <Text style={styles.pickerTriggerSub}>
                      {selectedMgrObj.designation || 'Manager'} • {selectedMgrObj.email}
                    </Text>
                  )}
                </View>
                <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.managerNoticeCard}>
              <Ionicons name="shield-checkmark" size={18} color="#4338CA" />
              <View style={{ flex: 1 }}>
                <Text style={styles.managerNoticeTitle}>Leadership Role</Text>
                <Text style={styles.managerNoticeSub}>
                  Managers report directly to Executive Management. Subordinate team members can report under this profile.
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* ─── SECTION 3: EMPLOYMENT TYPE (DROPDOWN WITH CRUD) ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#FEF3C7' }]}>
              <Text style={[styles.sectionNumText, { color: '#D97706' }]}>3</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Employment Type (Configurable Dropdown)</Text>
              <Text style={styles.sectionSub}>Select or configure organization contract arrangements</Text>
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                Employment Type <Text style={styles.required}>*</Text>
              </Text>
              <Pressable style={styles.manageBadge} onPress={openCreateEmpTypeModal}>
                <Ionicons name="add-circle" size={13} color="#4338CA" />
                <Text style={styles.manageBadgeText}>+ New Type</Text>
              </Pressable>
            </View>

            {/* Interactive Dropdown Selector */}
            <Pressable
              style={styles.pickerTrigger}
              onPress={() => {
                setEmpTypeSearch('');
                setShowEmpTypeModal(true);
              }}
            >
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.pickerTriggerText}>{employmentType}</Text>
                  {selectedEmpTypeObj?.color && (
                    <View
                      style={[
                        styles.colorTagBadge,
                        { backgroundColor: selectedEmpTypeObj.color + '20' },
                      ]}
                    >
                      <Text style={[styles.colorTagBadgeText, { color: selectedEmpTypeObj.color }]}>
                        ACTIVE
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.pickerTriggerSub}>
                  {selectedEmpTypeObj?.description || 'Standard corporate employment agreement'}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* ─── SECTION 4: WORK LOCATION MANAGEMENT & DYNAMIC POLICIES ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#E0F2FE' }]}>
              <Text style={[styles.sectionNumText, { color: '#0284C7' }]}>4</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Work Location Management & Policies</Text>
              <Text style={styles.sectionSub}>Dynamic geofence & attendance mode provisioning</Text>
            </View>
          </View>

          {/* Work Mode Switcher */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              Work Location Mode <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.roleSegment}>
              <Pressable
                style={[styles.roleOption, workMode === 'office' && styles.roleOptionActive]}
                onPress={() => setWorkMode('office')}
              >
                <Ionicons
                  name="business-outline"
                  size={16}
                  color={workMode === 'office' ? '#4338CA' : COLORS.textSecondary}
                />
                <Text style={[styles.roleOptionText, workMode === 'office' && styles.roleOptionTextActive]}>
                  Office
                </Text>
              </Pressable>

              <Pressable
                style={[styles.roleOption, workMode === 'remote' && styles.roleOptionActive]}
                onPress={() => setWorkMode('remote')}
              >
                <Ionicons
                  name="home-outline"
                  size={16}
                  color={workMode === 'remote' ? '#4338CA' : COLORS.textSecondary}
                />
                <Text style={[styles.roleOptionText, workMode === 'remote' && styles.roleOptionTextActive]}>
                  Remote
                </Text>
              </Pressable>

              <Pressable
                style={[styles.roleOption, workMode === 'hybrid' && styles.roleOptionActive]}
                onPress={() => setWorkMode('hybrid')}
              >
                <Ionicons
                  name="git-compare-outline"
                  size={16}
                  color={workMode === 'hybrid' ? '#4338CA' : COLORS.textSecondary}
                />
                <Text style={[styles.roleOptionText, workMode === 'hybrid' && styles.roleOptionTextActive]}>
                  Hybrid
                </Text>
              </Pressable>
            </View>
          </View>

          {/* DYNAMIC OFFICE CARD */}
          {workMode === 'office' && (
            <View style={styles.workModeBox}>
              <View style={styles.workModeBoxHeader}>
                <Ionicons name="business" size={16} color="#059669" />
                <Text style={styles.workModeBoxTitle}>OFFICE / ON-SITE LOCATION CONFIGURATION</Text>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Select Office / Branch Location</Text>
                <Pressable
                  style={styles.pickerTrigger}
                  onPress={() => setShowBranchModal(true)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerTriggerText}>{selectedBranch}</Text>
                    <Text style={styles.pickerTriggerSub} numberOfLines={1}>
                      {officeAddress}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.coordsRow}>
                <View style={styles.coordCol}>
                  <Text style={styles.coordLabel}>Office Latitude</Text>
                  <TextInput
                    style={styles.coordInput}
                    value={officeLat}
                    onChangeText={setOfficeLat}
                    placeholder="12.9279"
                  />
                </View>
                <View style={styles.coordCol}>
                  <Text style={styles.coordLabel}>Office Longitude</Text>
                  <TextInput
                    style={styles.coordInput}
                    value={officeLng}
                    onChangeText={setOfficeLng}
                    placeholder="77.6833"
                  />
                </View>
              </View>

              <Text style={styles.infoHint}>
                ✓ Employee will be validated against this office geofence for daily check-in.
              </Text>
            </View>
          )}

          {/* DYNAMIC REMOTE CARD */}
          {workMode === 'remote' && (
            <View style={[styles.workModeBox, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' }]}>
              <View style={styles.workModeBoxHeader}>
                <Ionicons name="home" size={16} color="#0284C7" />
                <Text style={[styles.workModeBoxTitle, { color: '#0284C7' }]}>
                  REMOTE WORK LOCATION & GPS COORDINATES
                </Text>
              </View>

              <Text style={styles.workModeDesc}>
                Set the employee's remote/work-from-home geographical coordinates. Attendance punch-ins will verify against this remote geofence.
              </Text>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Remote Address / City</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. BTM Layout 2nd Stage, Bangalore"
                  value={remoteAddress}
                  onChangeText={setRemoteAddress}
                />
              </View>

              <View style={styles.coordsRow}>
                <View style={styles.coordCol}>
                  <Text style={styles.coordLabel}>Remote Latitude</Text>
                  <TextInput
                    style={styles.coordInput}
                    value={remoteLat}
                    onChangeText={setRemoteLat}
                    placeholder="12.9716"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.coordCol}>
                  <Text style={styles.coordLabel}>Remote Longitude</Text>
                  <TextInput
                    style={styles.coordInput}
                    value={remoteLng}
                    onChangeText={setRemoteLng}
                    placeholder="77.5946"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Pressable style={styles.gpsDetectBtn} onPress={handleDetectGPS}>
                <Ionicons name="locate" size={16} color="#0284C7" />
                <Text style={styles.gpsDetectBtnText}>Detect Current Device GPS Coordinates</Text>
              </Pressable>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Allowed Remote Radius</Text>
                <View style={styles.pillGroup}>
                  {[100, 200, 500, 1000].map((r) => (
                    <Pressable
                      key={r}
                      style={[styles.pill, remoteRadius === r && styles.pillActive]}
                      onPress={() => setRemoteRadius(r)}
                    >
                      <Text style={[styles.pillText, remoteRadius === r && styles.pillTextActive]}>
                        {r} Meters
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* DYNAMIC HYBRID CARD */}
          {workMode === 'hybrid' && (
            <View style={[styles.workModeBox, { backgroundColor: '#F5F3FF', borderColor: '#DDD6FE' }]}>
              <View style={styles.workModeBoxHeader}>
                <Ionicons name="git-compare" size={16} color="#7C3AED" />
                <Text style={[styles.workModeBoxTitle, { color: '#7C3AED' }]}>
                  HYBRID WORK POLICY & SCHEDULE CONFIGURATION
                </Text>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Designated Office Branch</Text>
                <Pressable
                  style={styles.pickerTrigger}
                  onPress={() => setShowBranchModal(true)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerTriggerText}>{selectedBranch}</Text>
                    <Text style={styles.pickerTriggerSub} numberOfLines={1}>
                      {officeAddress}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>
                  Mandatory Office Attendance Days (Specific Weekdays)
                </Text>
                <View style={styles.pillGroup}>
                  {WEEK_DAYS.map((day) => {
                    const isSelected = hybridMandatoryDays.includes(day);
                    return (
                      <Pressable
                        key={day}
                        style={[styles.pill, isSelected && styles.pillActivePurple]}
                        onPress={() => toggleHybridDay(day)}
                      >
                        <Text style={[styles.pillText, isSelected && styles.pillTextActivePurple]}>
                          {day.slice(0, 3)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Required Office Frequency</Text>
                <View style={styles.row}>
                  <View style={{ width: 80 }}>
                    <TextInput
                      style={styles.input}
                      value={hybridFrequencyCount}
                      onChangeText={setHybridFrequencyCount}
                      keyboardType="numeric"
                      placeholder="2"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.roleSegment}>
                      <Pressable
                        style={[styles.roleOption, hybridFrequencyPeriod === 'week' && styles.roleOptionActive]}
                        onPress={() => setHybridFrequencyPeriod('week')}
                      >
                        <Text style={[styles.roleOptionText, hybridFrequencyPeriod === 'week' && styles.roleOptionTextActive]}>
                          Days / Week
                        </Text>
                      </Pressable>
                      <Pressable
                        style={[styles.roleOption, hybridFrequencyPeriod === 'month' && styles.roleOptionActive]}
                        onPress={() => setHybridFrequencyPeriod('month')}
                      >
                        <Text style={[styles.roleOptionText, hybridFrequencyPeriod === 'month' && styles.roleOptionTextActive]}>
                          Days / Month
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.remoteDaysNotice}>
                <Ionicons name="information-circle" size={18} color="#7C3AED" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.remoteDaysNoticeTitle}>Remaining Days are Remote Working Days</Text>
                  <Text style={styles.remoteDaysNoticeSub}>
                    On days outside mandatory office attendance ({hybridMandatoryDays.join(', ') || 'as chosen'}), the employee is cleared for remote attendance.
                  </Text>
                </View>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Remote Work Location (Coordinates for Remote Days)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Remote Address / City"
                  value={remoteAddress}
                  onChangeText={setRemoteAddress}
                />
                <View style={[styles.coordsRow, { marginTop: 6 }]}>
                  <View style={styles.coordCol}>
                    <Text style={styles.coordLabel}>Remote Lat</Text>
                    <TextInput
                      style={styles.coordInput}
                      value={remoteLat}
                      onChangeText={setRemoteLat}
                      placeholder="12.9716"
                    />
                  </View>
                  <View style={styles.coordCol}>
                    <Text style={styles.coordLabel}>Remote Lng</Text>
                    <TextInput
                      style={styles.coordInput}
                      value={remoteLng}
                      onChangeText={setRemoteLng}
                      placeholder="77.5946"
                    />
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* ─── SECTION 5: COMPENSATION & SALARY BREAKDOWN (NEW) ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#DCFCE7' }]}>
              <Text style={[styles.sectionNumText, { color: '#16A34A' }]}>5</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Compensation & Payroll</Text>
              <Text style={styles.sectionSub}>Annual CTC, monthly basic salary and allowances</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Annual CTC (₹)</Text>
              <TextInput
                style={styles.input}
                value={annualSalary}
                onChangeText={handleAnnualSalaryChange}
                keyboardType="numeric"
                placeholder="850000"
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Job Grade</Text>
              <TextInput
                style={styles.input}
                value={grade}
                onChangeText={setGrade}
                placeholder="e.g. G4 / L3"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Monthly Basic (₹)</Text>
              <TextInput
                style={styles.input}
                value={basicSalary}
                onChangeText={setBasicSalary}
                keyboardType="numeric"
                placeholder="42500"
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Monthly HRA (₹)</Text>
              <TextInput
                style={styles.input}
                value={hraSalary}
                onChangeText={setHraSalary}
                keyboardType="numeric"
                placeholder="21250"
              />
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Total Relevant Experience</Text>
            <TextInput
              style={styles.input}
              value={experience}
              onChangeText={setExperience}
              placeholder="e.g. 3.5 Years"
            />
          </View>
        </View>

        {/* ─── SECTION 6: STATUTORY & COMPLIANCE IDENTIFIERS (NEW) ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#EDE9FE' }]}>
              <Text style={[styles.sectionNumText, { color: '#7C3AED' }]}>6</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Statutory & Tax Compliance</Text>
              <Text style={styles.sectionSub}>Tax deduction, EPF, and social security credentials</Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>PAN Card Number</Text>
              <TextInput
                style={styles.input}
                value={panNumber}
                onChangeText={(t) => setPanNumber(t.toUpperCase())}
                placeholder="ABCDE1234F"
                autoCapitalize="characters"
                maxLength={10}
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Aadhaar Number</Text>
              <TextInput
                style={styles.input}
                value={aadhaarNumber}
                onChangeText={setAadhaarNumber}
                placeholder="1234 5678 9012"
                keyboardType="numeric"
                maxLength={14}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>UAN (Provident Fund)</Text>
              <TextInput
                style={styles.input}
                value={uanNumber}
                onChangeText={setUanNumber}
                placeholder="100987654321"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>ESI Number (If applicable)</Text>
              <TextInput
                style={styles.input}
                value={esiNumber}
                onChangeText={setEsiNumber}
                placeholder="3100123456"
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        {/* ─── SECTION 7: BANKING & DISBURSEMENT DETAILS (NEW) ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#FEF3C7' }]}>
              <Text style={[styles.sectionNumText, { color: '#B45309' }]}>7</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Banking & Salary Disbursement</Text>
              <Text style={styles.sectionSub}>Direct bank account details for monthly salary credit</Text>
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Bank Name</Text>
            <TextInput
              style={styles.input}
              value={bankName}
              onChangeText={setBankName}
              placeholder="HDFC Bank / ICICI / SBI"
            />
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Account Number</Text>
              <TextInput
                style={styles.input}
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder="50100456789012"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>IFSC Code</Text>
              <TextInput
                style={styles.input}
                value={ifscCode}
                onChangeText={(t) => setIfscCode(t.toUpperCase())}
                placeholder="HDFC0001234"
                autoCapitalize="characters"
              />
            </View>
          </View>
        </View>

        {/* ─── SECTION 8: WORK SHIFT & SCHEDULE (NEW) ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#F1F5F9' }]}>
              <Text style={[styles.sectionNumText, { color: '#475569' }]}>8</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Assigned Work Shift Timing</Text>
              <Text style={styles.sectionSub}>Daily operating hours & attendance schedule</Text>
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Select Shift Schedule</Text>
            <View style={styles.pillGroup}>
              {SHIFT_OPTIONS.map((s) => {
                const isSelected = shiftTiming === s;
                return (
                  <Pressable
                    key={s}
                    style={[styles.pill, isSelected && styles.pillActive]}
                    onPress={() => setShiftTiming(s)}
                  >
                    <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                      {s}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* ─── SECTION 9: PERSONAL DEMOGRAPHICS & DATES ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#EEF2FF' }]}>
              <Text style={[styles.sectionNumText, { color: '#4338CA' }]}>9</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Joining Date & Personal Demographics</Text>
              <Text style={styles.sectionSub}>Employee profile and demographic information</Text>
            </View>
          </View>

          {/* Date of Joining */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Date of Joining (DOJ)</Text>
              <Pressable
                style={styles.autoGenButton}
                onPress={() => setDateOfJoining(new Date().toISOString().split('T')[0])}
              >
                <Ionicons name="today-outline" size={13} color="#4338CA" />
                <Text style={styles.autoGenButtonText}>Today</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.textTertiary}
              value={dateOfJoining}
              onChangeText={setDateOfJoining}
            />
          </View>

          {/* Date of Birth */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="1996-05-15"
              placeholderTextColor={COLORS.textTertiary}
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
            />
          </View>

          {/* Gender */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.pillGroup}>
              {GENDERS.map((g) => {
                const isSelected = gender === g;
                return (
                  <Pressable
                    key={g}
                    style={[styles.pill, isSelected && styles.pillActive]}
                    onPress={() => setGender(g as any)}
                  >
                    <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Blood Group */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Blood Group</Text>
            <View style={styles.pillGroup}>
              {BLOOD_GROUPS.map((bg) => {
                const isSelected = bloodGroup === bg;
                return (
                  <Pressable
                    key={bg}
                    style={[styles.pill, isSelected && styles.pillActive]}
                    onPress={() => setBloodGroup(bg)}
                  >
                    <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                      {bg}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Marital Status */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Marital Status</Text>
            <View style={styles.pillGroup}>
              {MARITAL_STATUSES.map((ms) => {
                const isSelected = maritalStatus === ms;
                return (
                  <Pressable
                    key={ms}
                    style={[styles.pill, isSelected && styles.pillActive]}
                    onPress={() => setMaritalStatus(ms)}
                  >
                    <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                      {ms}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* ─── SECTION 10: RESIDENTIAL ADDRESS & EMERGENCY CONTACT ─── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={[styles.sectionNumBadge, { backgroundColor: '#FEE2E2' }]}>
              <Text style={[styles.sectionNumText, { color: '#DC2626' }]}>10</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Residential Address & Emergency Contact</Text>
              <Text style={styles.sectionSub}>Permanent home address and emergency contact point</Text>
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Street Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Flat 302, Green Glen Layout"
              value={addressStreet}
              onChangeText={setAddressStreet}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>City</Text>
              <TextInput
                style={styles.input}
                placeholder="Bangalore"
                value={addressCity}
                onChangeText={setAddressCity}
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>State</Text>
              <TextInput
                style={styles.input}
                placeholder="Karnataka"
                value={addressState}
                onChangeText={setAddressState}
              />
            </View>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Postal / PIN Code</Text>
            <TextInput
              style={styles.input}
              placeholder="560001"
              value={addressZipCode}
              onChangeText={setAddressZipCode}
              keyboardType="numeric"
            />
          </View>

          <View style={[styles.fieldContainer, { marginTop: 6 }]}>
            <Text style={styles.label}>Emergency Contact Person Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Pooja Sharma"
              value={emergencyContactName}
              onChangeText={setEmergencyContactName}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Relationship</Text>
              <TextInput
                style={styles.input}
                placeholder="Spouse / Parent"
                value={emergencyContactRelation}
                onChangeText={setEmergencyContactRelation}
              />
            </View>
            <View style={styles.halfCol}>
              <Text style={styles.label}>Emergency Phone</Text>
              <TextInput
                style={styles.input}
                placeholder="+91 98765 00000"
                keyboardType="phone-pad"
                value={emergencyContactPhone}
                onChangeText={setEmergencyContactPhone}
              />
            </View>
          </View>
        </View>

        {/* ─── ACTION BUTTON ─── */}
        <View style={styles.buttonWrapper}>
          <Button
            title={saving ? 'Provisioning Staff Profile...' : 'Complete & Onboard Employee'}
            icon="person-add"
            onPress={handleSave}
            loading={saving}
            fullWidth
          />
        </View>
      </ScrollView>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: EMPLOYMENT TYPE SELECTION & CRUD
         ───────────────────────────────────────────────────────────── */}
      <Modal visible={showEmpTypeModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Employment Arrangements</Text>
                <Text style={styles.modalSheetSubtitle}>Select or manage employment classifications</Text>
              </View>
              <Pressable onPress={() => setShowEmpTypeModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <Pressable style={styles.modalAddAction} onPress={openCreateEmpTypeModal}>
              <Ionicons name="add-circle-outline" size={18} color="#4338CA" />
              <Text style={styles.modalAddActionText}>Create New Employment Type</Text>
            </Pressable>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search employment types..."
                placeholderTextColor={COLORS.textTertiary}
                value={empTypeSearch}
                onChangeText={setEmpTypeSearch}
              />
              {empTypeSearch ? (
                <Pressable onPress={() => setEmpTypeSearch('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {filteredEmploymentTypes.map((t, idx) => {
                const isSelected = employmentType === t.title;
                return (
                  <View
                    key={t._id || `${t.title || 'emptype'}_${idx}`}
                    style={[styles.managerItem, isSelected && styles.managerItemActive]}
                  >
                    <Pressable
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                      onPress={() => handleSelectEmploymentType(t)}
                    >
                      <View
                        style={[
                          styles.itemIconCircle,
                          { backgroundColor: (t.color || '#4F46E5') + '15' },
                        ]}
                      >
                        <Ionicons
                          name="id-card-outline"
                          size={18}
                          color={t.color || '#4F46E5'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.managerItemName,
                            isSelected && { color: '#4338CA', fontWeight: '700' },
                          ]}
                        >
                          {t.title}
                        </Text>
                        <Text style={styles.managerItemSub} numberOfLines={2}>
                          {t.description || 'Corporate employment arrangement'}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color="#4338CA" />
                      )}
                    </Pressable>

                    <View style={styles.inlineActionRow}>
                      <Pressable
                        style={styles.iconActionBtn}
                        onPress={() => openEditEmpTypeModal(t)}
                        hitSlop={8}
                      >
                        <Ionicons name="pencil-outline" size={17} color="#4F46E5" />
                      </Pressable>
                      <Pressable
                        style={styles.iconActionBtn}
                        onPress={() => handleDeleteEmpType(t)}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={17} color="#DC2626" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}

              {filteredEmploymentTypes.length === 0 && (
                <View style={styles.emptyList}>
                  <Text style={styles.emptyListText}>No employment types match "{empTypeSearch}"</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: CREATE / EDIT EMPLOYMENT TYPE SUB-MODAL
         ───────────────────────────────────────────────────────────── */}
      <Modal visible={showEmpTypeFormModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlayCenter}
        >
          <View style={styles.modalDialog}>
            <View style={styles.modalSheetHeader}>
              <Text style={styles.modalSheetTitle}>
                {editingEmpTypeId ? 'Edit Employment Type' : 'Create Employment Type'}
              </Text>
              <Pressable onPress={() => setShowEmpTypeFormModal(false)}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Trainee / Apprentice"
                value={empTypeFormTitle}
                onChangeText={setEmpTypeFormTitle}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, { height: 60 }]}
                multiline
                placeholder="Contract terms, leave allowances & shift expectations..."
                value={empTypeFormDesc}
                onChangeText={setEmpTypeFormDesc}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Badge Color</Text>
              <View style={styles.pillGroup}>
                {['#4F46E5', '#059669', '#D97706', '#7C3AED', '#EA580C', '#0284C7', '#DB2777'].map((c) => (
                  <Pressable
                    key={c}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: c },
                      empTypeFormColor === c && styles.colorCircleSelected,
                    ]}
                    onPress={() => setEmpTypeFormColor(c)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.dialogButtonRow}>
              <Pressable
                style={styles.dialogCancelBtn}
                onPress={() => setShowEmpTypeFormModal(false)}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.dialogSaveBtn}
                onPress={handleSaveEmpType}
                disabled={savingEmpType}
              >
                {savingEmpType ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.dialogSaveText}>
                    {editingEmpTypeId ? 'Save Changes' : 'Create Type'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: DEPARTMENT SELECTION & DIRECT CRUD
         ───────────────────────────────────────────────────────────── */}
      <Modal visible={showDeptModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Departments Directory</Text>
                <Text style={styles.modalSheetSubtitle}>Select or manage organizational departments</Text>
              </View>
              <Pressable onPress={() => setShowDeptModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <Pressable style={styles.modalAddAction} onPress={openCreateDeptModal}>
              <Ionicons name="add-circle-outline" size={18} color="#4338CA" />
              <Text style={styles.modalAddActionText}>Create New Department</Text>
            </Pressable>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search departments..."
                placeholderTextColor={COLORS.textTertiary}
                value={deptSearch}
                onChangeText={setDeptSearch}
              />
              {deptSearch ? (
                <Pressable onPress={() => setDeptSearch('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {filteredDepartments.map((dept) => {
                const isSelected =
                  departmentId === dept._id || departmentName === dept.name;
                return (
                  <View
                    key={dept._id || dept.name}
                    style={[styles.managerItem, isSelected && styles.managerItemActive]}
                  >
                    <Pressable
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                      onPress={() => handleSelectDepartment(dept)}
                    >
                      <View style={styles.itemIconCircle}>
                        <Ionicons
                          name="business"
                          size={18}
                          color={isSelected ? '#4338CA' : '#64748B'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.managerItemName,
                            isSelected && { color: '#4338CA', fontWeight: '700' },
                          ]}
                        >
                          {dept.name}
                        </Text>
                        <Text style={styles.managerItemSub} numberOfLines={1}>
                          {dept.description || 'Department Unit'}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color="#4338CA" />
                      )}
                    </Pressable>

                    <View style={styles.inlineActionRow}>
                      <Pressable
                        style={styles.iconActionBtn}
                        onPress={() => openEditDeptModal(dept)}
                        hitSlop={8}
                      >
                        <Ionicons name="pencil-outline" size={17} color="#4F46E5" />
                      </Pressable>
                      <Pressable
                        style={styles.iconActionBtn}
                        onPress={() => handleDeleteDept(dept)}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={17} color="#DC2626" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}

              {filteredDepartments.length === 0 && (
                <View style={styles.emptyList}>
                  <Text style={styles.emptyListText}>No departments match "{deptSearch}"</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: DESIGNATION SELECTION & DIRECT CRUD
         ───────────────────────────────────────────────────────────── */}
      <Modal visible={showDesignationModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Designations Directory</Text>
                <Text style={styles.modalSheetSubtitle}>Select or manage organization designations</Text>
              </View>
              <Pressable onPress={() => setShowDesignationModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <Pressable style={styles.modalAddAction} onPress={openCreateDesigModal}>
              <Ionicons name="add-circle-outline" size={18} color="#4338CA" />
              <Text style={styles.modalAddActionText}>Create New Designation</Text>
            </Pressable>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search designations, departments, levels..."
                placeholderTextColor={COLORS.textTertiary}
                value={designationSearch}
                onChangeText={setDesignationSearch}
              />
              {designationSearch ? (
                <Pressable onPress={() => setDesignationSearch('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {filteredDesignations.map((d, idx) => {
                const isSelected = designation === d.title;
                return (
                  <View
                    key={d._id || `${d.title || 'desig'}_${idx}`}
                    style={[styles.managerItem, isSelected && styles.managerItemActive]}
                  >
                    <Pressable
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                      onPress={() => handleSelectDesignation(d)}
                    >
                      <View style={styles.itemIconCircle}>
                        <Ionicons
                          name="briefcase-outline"
                          size={18}
                          color={isSelected ? '#4338CA' : '#64748B'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.managerItemName,
                            isSelected && { color: '#4338CA', fontWeight: '700' },
                          ]}
                        >
                          {d.title}
                        </Text>
                        <Text style={styles.managerItemSub}>
                          {d.department || 'General'} • Level: {d.level || 'Mid'}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color="#4338CA" />
                      )}
                    </Pressable>

                    <View style={styles.inlineActionRow}>
                      <Pressable
                        style={styles.iconActionBtn}
                        onPress={() => openEditDesigModal(d)}
                        hitSlop={8}
                      >
                        <Ionicons name="pencil-outline" size={17} color="#4F46E5" />
                      </Pressable>
                      <Pressable
                        style={styles.iconActionBtn}
                        onPress={() => handleDeleteDesig(d)}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={17} color="#DC2626" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}

              {filteredDesignations.length === 0 && (
                <View style={styles.emptyList}>
                  <Text style={styles.emptyListText}>No designations match "{designationSearch}"</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── MODAL: OFFICE BRANCH SELECTION ─── */}
      <Modal visible={showBranchModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Select Office Campus</Text>
                <Text style={styles.modalSheetSubtitle}>Select an established branch or campus location</Text>
              </View>
              <Pressable onPress={() => setShowBranchModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {PRESET_OFFICE_BRANCHES.map((b) => {
                const isSelected = selectedBranch === b.name;
                return (
                  <Pressable
                    key={b.name}
                    style={[styles.managerItem, isSelected && styles.managerItemActive]}
                    onPress={() => handleSelectBranch(b)}
                  >
                    <View style={styles.itemIconCircle}>
                      <Ionicons name="business" size={18} color={isSelected ? '#059669' : '#64748B'} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.managerItemName, isSelected && { color: '#059669', fontWeight: '700' }]}>
                        {b.name}
                      </Text>
                      <Text style={styles.managerItemSub} numberOfLines={2}>
                        {b.address}
                      </Text>
                      <Text style={[styles.managerItemSub, { color: '#059669', marginTop: 2 }]}>
                        Lat: {b.latitude}, Lng: {b.longitude}
                      </Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={20} color="#059669" />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── MODAL: CREATE / EDIT DEPARTMENT ─── */}
      <Modal visible={showDeptFormModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlayCenter}
        >
          <View style={styles.modalDialog}>
            <View style={styles.modalSheetHeader}>
              <Text style={styles.modalSheetTitle}>
                {editingDeptId ? 'Edit Department' : 'Create New Department'}
              </Text>
              <Pressable onPress={() => setShowDeptFormModal(false)}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Department Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Artificial Intelligence Labs"
                value={deptFormName}
                onChangeText={setDeptFormName}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, { height: 60 }]}
                multiline
                placeholder="Brief description of department scope..."
                value={deptFormDesc}
                onChangeText={setDeptFormDesc}
              />
            </View>

            <View style={styles.dialogButtonRow}>
              <Pressable
                style={styles.dialogCancelBtn}
                onPress={() => setShowDeptFormModal(false)}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.dialogSaveBtn}
                onPress={handleSaveDept}
                disabled={savingDept}
              >
                {savingDept ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.dialogSaveText}>
                    {editingDeptId ? 'Save Changes' : 'Create Department'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── MODAL: CREATE / EDIT DESIGNATION ─── */}
      <Modal visible={showDesigFormModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlayCenter}
        >
          <View style={styles.modalDialog}>
            <View style={styles.modalSheetHeader}>
              <Text style={styles.modalSheetTitle}>
                {editingDesigId ? 'Edit Designation' : 'Create New Designation'}
              </Text>
              <Pressable onPress={() => setShowDesigFormModal(false)}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Designation Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Lead Mobile Architect"
                value={desigFormTitle}
                onChangeText={setDesigFormTitle}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Associated Department</Text>
              <TextInput
                style={styles.input}
                placeholder="Engineering"
                value={desigFormDept}
                onChangeText={setDesigFormDept}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Seniority Level</Text>
              <View style={styles.pillGroup}>
                {['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Executive'].map((lvl) => (
                  <Pressable
                    key={lvl}
                    style={[styles.pill, desigFormLevel === lvl && styles.pillActive]}
                    onPress={() => setDesigFormLevel(lvl)}
                  >
                    <Text style={[styles.pillText, desigFormLevel === lvl && styles.pillTextActive]}>
                      {lvl}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.dialogButtonRow}>
              <Pressable
                style={styles.dialogCancelBtn}
                onPress={() => setShowDesigFormModal(false)}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.dialogSaveBtn}
                onPress={handleSaveDesig}
                disabled={savingDesig}
              >
                {savingDesig ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.dialogSaveText}>
                    {editingDesigId ? 'Save Changes' : 'Create Designation'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── MODAL: REPORTING MANAGER ─── */}
      <Modal visible={showMgrModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalSheetHeader}>
              <View>
                <Text style={styles.modalSheetTitle}>Select Reporting Manager</Text>
                <Text style={styles.modalSheetSubtitle}>Assign employee's supervisor or team lead</Text>
              </View>
              <Pressable onPress={() => setShowMgrModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search managers by name, email, or ID..."
                placeholderTextColor={COLORS.textTertiary}
                value={managerSearch}
                onChangeText={setManagerSearch}
              />
              {managerSearch ? (
                <Pressable onPress={() => setManagerSearch('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={{ maxHeight: 340 }}>
              <Pressable
                style={[styles.managerItem, !reportingManager && styles.managerItemActive]}
                onPress={() => {
                  setReportingManager('');
                  setShowMgrModal(false);
                }}
              >
                <View style={styles.itemIconCircle}>
                  <Ionicons name="remove-circle-outline" size={18} color="#64748B" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.managerItemName}>None (Direct Report to Company)</Text>
                  <Text style={styles.managerItemSub}>No direct subordinate supervisor assigned</Text>
                </View>
                {!reportingManager && (
                  <Ionicons name="checkmark-circle" size={20} color="#4338CA" />
                )}
              </Pressable>

              {filteredManagers.map((m) => {
                const isSelected = (m._id || m.id) === reportingManager;
                return (
                  <Pressable
                    key={m._id || m.id}
                    style={[styles.managerItem, isSelected && styles.managerItemActive]}
                    onPress={() => {
                      setReportingManager(m._id || m.id);
                      setShowMgrModal(false);
                    }}
                  >
                    <View style={styles.itemIconCircle}>
                      <Ionicons
                        name="person-circle-outline"
                        size={20}
                        color={isSelected ? '#4338CA' : '#64748B'}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.managerItemName,
                          isSelected && { color: '#4338CA', fontWeight: '700' },
                        ]}
                      >
                        {m.firstName} {m.lastName}
                        {m.employeeId ? ` (${m.employeeId})` : ''}
                      </Text>
                      <Text style={styles.managerItemSub}>
                        {m.designation || 'Manager'} • {m.email}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color="#4338CA" />
                    )}
                  </Pressable>
                );
              })}

              {filteredManagers.length === 0 && (
                <View style={styles.emptyList}>
                  <Text style={styles.emptyListText}>No managers match "{managerSearch}"</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: SPACING.md,
    gap: SPACING.md,
    paddingBottom: 80,
  },
  heroBanner: {
    borderRadius: 18,
    padding: 16,
    gap: 14,
    shadowColor: '#312E81',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
    lineHeight: 15,
  },
  heroPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroPill: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  heroPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  sectionNumBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumText: {
    fontSize: 12,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  fieldContainer: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  required: {
    color: '#DC2626',
  },
  manageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  manageBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  autoGenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  autoGenButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4338CA',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  passwordRow: {
    flexDirection: 'row',
  },
  passwordInput: {
    flex: 1,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  passwordToggle: {
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: '#CBD5E1',
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCol: {
    flex: 1,
    gap: 6,
  },
  roleSegment: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  roleOptionActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  roleOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  roleOptionTextActive: {
    color: '#4338CA',
    fontWeight: '700',
  },
  pickerTrigger: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerTriggerText: {
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  pickerTriggerSub: {
    fontSize: 11,
    color: '#6366F1',
    marginTop: 2,
  },
  colorTagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  colorTagBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  pillGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pillActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#6366F1',
  },
  pillActivePurple: {
    backgroundColor: '#EDE9FE',
    borderColor: '#7C3AED',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  pillTextActive: {
    color: '#4338CA',
    fontWeight: '700',
  },
  pillTextActivePurple: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  managerNoticeCard: {
    flexDirection: 'row',
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  managerNoticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#312E81',
  },
  managerNoticeSub: {
    fontSize: 11,
    color: '#4338CA',
    marginTop: 2,
    lineHeight: 15,
  },
  workModeBox: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  workModeBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  workModeBoxTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.5,
  },
  workModeDesc: {
    fontSize: 11.5,
    color: '#0369A1',
    lineHeight: 17,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  coordCol: {
    flex: 1,
    gap: 4,
  },
  coordLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  coordInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    color: '#0F172A',
  },
  infoHint: {
    fontSize: 11,
    color: '#047857',
    fontStyle: 'italic',
  },
  gpsDetectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 8,
    paddingVertical: 8,
  },
  gpsDetectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  remoteDaysNotice: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#EDE9FE',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  remoteDaysNoticeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5B21B6',
  },
  remoteDaysNoticeSub: {
    fontSize: 11,
    color: '#6D28D9',
    marginTop: 2,
    lineHeight: 15,
  },
  buttonWrapper: {
    marginTop: 6,
    marginBottom: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalDialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  dialogButtonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  dialogCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  dialogCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  dialogSaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#4338CA',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 90,
  },
  dialogSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleSelected: {
    borderColor: '#0F172A',
    transform: [{ scale: 1.15 }],
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 12,
  },
  modalSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalSheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSheetSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  modalAddAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  modalAddActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  managerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  managerItemActive: {
    backgroundColor: '#EEF2FF',
  },
  itemIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  managerItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  managerItemSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  inlineActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
  },
  iconActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyList: {
    padding: 24,
    alignItems: 'center',
  },
  emptyListText: {
    fontSize: 13,
    color: '#64748B',
  },
});
