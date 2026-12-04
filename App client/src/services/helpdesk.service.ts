import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, HelpdeskTicket, HelpdeskStats } from '@/src/types';

export interface TicketListResponse {
  tickets: HelpdeskTicket[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const helpdeskService = {
  createTicket: async (data: {
    category: string;
    priority: string;
    subject: string;
    description: string;
    attachments?: Array<{ name: string; url: string; fileType?: string; size?: number }>;
  }): Promise<ApiResponse<HelpdeskTicket>> => {
    const response = await api.post(ENDPOINTS.HELPDESK.TICKETS, data);
    return response.data;
  },

  getMyTickets: async (params?: any): Promise<ApiResponse<TicketListResponse>> => {
    const response = await api.get(ENDPOINTS.HELPDESK.MY_TICKETS, { params });
    return response.data;
  },

  getCompanyTickets: async (params?: any): Promise<ApiResponse<TicketListResponse>> => {
    const response = await api.get(ENDPOINTS.HELPDESK.TICKETS, { params });
    return response.data;
  },

  getTicketById: async (id: string): Promise<ApiResponse<HelpdeskTicket>> => {
    const response = await api.get(ENDPOINTS.HELPDESK.TICKET_BY_ID(id));
    return response.data;
  },

  addResponse: async (
    ticketId: string,
    data: {
      message: string;
      attachments?: Array<{ name: string; url: string; fileType?: string }>;
    }
  ): Promise<ApiResponse<HelpdeskTicket>> => {
    const response = await api.post(ENDPOINTS.HELPDESK.RESPONSES(ticketId), data);
    return response.data;
  },

  updateStatus: async (
    ticketId: string,
    data: {
      status: string;
      resolutionNotes?: string;
    }
  ): Promise<ApiResponse<HelpdeskTicket>> => {
    const response = await api.patch(ENDPOINTS.HELPDESK.UPDATE_STATUS(ticketId), data);
    return response.data;
  },

  assignTicket: async (
    ticketId: string,
    assignedTo: string
  ): Promise<ApiResponse<HelpdeskTicket>> => {
    const response = await api.patch(ENDPOINTS.HELPDESK.ASSIGN(ticketId), { assignedTo });
    return response.data;
  },

  getStats: async (): Promise<ApiResponse<HelpdeskStats>> => {
    const response = await api.get(ENDPOINTS.HELPDESK.STATS);
    return response.data;
  },

  getHRAgents: async (companyId?: string): Promise<ApiResponse<any[]>> => {
    const response = await api.get(ENDPOINTS.HELPDESK.HR_AGENTS, { params: { companyId } });
    return response.data;
  },
};
