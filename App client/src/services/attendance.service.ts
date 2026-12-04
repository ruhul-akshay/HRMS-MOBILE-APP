import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import {
  ApiResponse,
  Attendance,
  PaginatedResponse,
  AttendanceReport,
  AttendanceConfig,
  TodayAttendanceStatusPayload,
  HomeLocation,
  HybridSchedule,
} from '@/src/types';

export interface WorkModeOverviewResponse {
  summary: {
    totalStaff: number;
    totalOffice: number;
    totalWfh: number;
    totalHybrid: number;
    pendingHomeApprovalsCount: number;
  };
  pendingHomeApprovals: Array<{
    _id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    designation: string;
    workMode: string;
    homeLocation: HomeLocation;
  }>;
  employees: Array<{
    _id: string;
    name: string;
    employeeId: string;
    designation: string;
    department: string;
    workMode: 'office' | 'wfh' | 'hybrid';
    hybridSchedule: HybridSchedule;
    homeLocation: HomeLocation;
  }>;
}

export const attendanceService = {
  checkIn: async (data?: any): Promise<ApiResponse<Attendance>> => {
    const response = await api.post(ENDPOINTS.ATTENDANCE.CHECK_IN, data);
    return response.data;
  },

  checkOut: async (data?: any): Promise<ApiResponse<Attendance>> => {
    const response = await api.post(ENDPOINTS.ATTENDANCE.CHECK_OUT, data);
    return response.data;
  },

  getTodayStatus: async (): Promise<ApiResponse<TodayAttendanceStatusPayload & Attendance>> => {
    const response = await api.get(ENDPOINTS.ATTENDANCE.TODAY);
    return response.data;
  },

  getMyAttendance: async (params?: any): Promise<ApiResponse<PaginatedResponse<Attendance>>> => {
    const response = await api.get(ENDPOINTS.ATTENDANCE.MY_HISTORY, { params });
    return response.data;
  },

  getAllAttendance: async (params?: any): Promise<ApiResponse<PaginatedResponse<Attendance>>> => {
    const response = await api.get(ENDPOINTS.ATTENDANCE.ALL, { params });
    return response.data;
  },

  getReport: async (params?: any): Promise<ApiResponse<AttendanceReport>> => {
    const response = await api.get(ENDPOINTS.ATTENDANCE.REPORT, { params });
    return response.data;
  },

  getConfig: async (params?: any): Promise<ApiResponse<AttendanceConfig>> => {
    const response = await api.get(ENDPOINTS.ATTENDANCE.CONFIG, { params });
    return response.data;
  },

  updateConfig: async (data: Partial<AttendanceConfig> & { companyId?: string }): Promise<ApiResponse<AttendanceConfig>> => {
    const response = await api.put(ENDPOINTS.ATTENDANCE.CONFIG, data);
    return response.data;
  },

  // ── Work Mode & Geofencing Self-Service & Admin Management ─────────
  registerHomeLocation: async (data: {
    latitude: number;
    longitude: number;
    address: string;
    notes?: string;
    radiusMeters?: number;
  }): Promise<ApiResponse<HomeLocation>> => {
    const response = await api.post(ENDPOINTS.ATTENDANCE.HOME_LOCATION, data);
    return response.data;
  },

  approveHomeLocation: async (
    userId: string,
    data: { isApproved: boolean; radiusMeters?: number; adminNotes?: string }
  ): Promise<ApiResponse<HomeLocation>> => {
    const response = await api.put(ENDPOINTS.ATTENDANCE.APPROVE_HOME_LOCATION(userId), data);
    return response.data;
  },

  updateEmployeeSchedule: async (
    userId: string,
    data: {
      workMode?: 'office' | 'wfh' | 'hybrid';
      officeDays?: string[];
      minOfficeDaysPerWeek?: number;
      homeLocation?: Partial<HomeLocation>;
      shiftTiming?: string;
    }
  ): Promise<ApiResponse<any>> => {
    const response = await api.put(ENDPOINTS.ATTENDANCE.EMPLOYEE_SCHEDULE(userId), data);
    return response.data;
  },

  getWorkModeOverview: async (): Promise<ApiResponse<WorkModeOverviewResponse>> => {
    const response = await api.get(ENDPOINTS.ATTENDANCE.WORK_MODE_OVERVIEW);
    return response.data;
  },
};
