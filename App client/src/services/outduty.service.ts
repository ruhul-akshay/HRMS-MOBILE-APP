import api from './api';
import { ApiResponse } from '@/src/types';

export interface OutDutyRequest {
  _id?: string;
  id?: string;
  user?: any;
  companyId?: string;
  dutyType: 'client_visit' | 'business_travel' | 'conference' | 'field_work' | 'training' | 'other';
  clientName: string;
  location: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  totalDays?: number;
  purpose: string;
  transportMode?: string;
  estimatedExpense?: number;
  accompanyingColleagues?: string;
  attachment?: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: any;
  adminRemarks?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const outdutyService = {
  apply: async (data: Partial<OutDutyRequest>): Promise<ApiResponse<OutDutyRequest>> => {
    const response = await api.post('/out-duty', data);
    return response.data;
  },

  getMyOutDuties: async (): Promise<ApiResponse<OutDutyRequest[]>> => {
    const response = await api.get('/out-duty/my');
    return response.data;
  },

  getAllOutDuties: async (params?: { status?: string }): Promise<ApiResponse<OutDutyRequest[]>> => {
    const response = await api.get('/out-duty', { params });
    return response.data;
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string }): Promise<ApiResponse<OutDutyRequest>> => {
    const response = await api.patch(`/out-duty/${id}/status`, data);
    return response.data;
  },
};
