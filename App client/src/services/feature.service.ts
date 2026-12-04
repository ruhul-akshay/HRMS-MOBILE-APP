import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse } from '@/src/types';

export interface MobileFeature {
  _id: string;
  key: string;
  name: string;
  description: string;
  category: string;
  defaultEnabled: boolean;
  canBeDisabledBy: string[];
  isCritical: boolean;
  isEnabled: boolean;
  override?: {
    isEnabled: boolean;
    reason?: string;
  } | null;
}

export const mobileFeatureService = {
  getAll: async (): Promise<ApiResponse<MobileFeature[]>> => {
    const res = await api.get(ENDPOINTS.FEATURES.BASE);
    return res.data;
  },

  toggle: async (featureKey: string, isEnabled: boolean, reason?: string) => {
    const res = await api.patch(ENDPOINTS.FEATURES.TOGGLE(featureKey), { isEnabled, reason });
    return res.data;
  },

  seedDefaults: async () => {
    const res = await api.post(ENDPOINTS.FEATURES.SEED);
    return res.data;
  },
};

export default mobileFeatureService;
