import api from './api';
import { ApiResponse } from '@/src/types';

export interface EmployeeDocument {
  _id?: string;
  id?: string;
  user?: any;
  companyId?: string;
  title: string;
  category: 'company' | 'personal' | 'academic' | 'tax_payroll' | 'medical' | 'other';
  fileUrl: string;
  fileType: string;
  fileSize: string;
  status: 'verified' | 'pending' | 'rejected';
  expiryDate?: string;
  description?: string;
  uploadedBy?: any;
  createdAt?: string;
  updatedAt?: string;
}

export const documentService = {
  upload: async (data: Partial<EmployeeDocument>): Promise<ApiResponse<EmployeeDocument>> => {
    const response = await api.post('/documents', data);
    return response.data;
  },

  getMyDocuments: async (category?: string): Promise<ApiResponse<EmployeeDocument[]>> => {
    const response = await api.get('/documents/my', {
      params: category && category !== 'all' ? { category } : {}
    });
    return response.data;
  },

  getAllDocuments: async (params?: { category?: string; status?: string }): Promise<ApiResponse<EmployeeDocument[]>> => {
    const response = await api.get('/documents', { params });
    return response.data;
  },

  verify: async (id: string, status: 'verified' | 'rejected'): Promise<ApiResponse<EmployeeDocument>> => {
    const response = await api.patch(`/documents/${id}/verify`, { status });
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/documents/${id}`);
    return response.data;
  },
};
