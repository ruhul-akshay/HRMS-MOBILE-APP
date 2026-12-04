import React from 'react';
import { UserCheck } from 'lucide-react';
import { SuperAdminProfileView } from '@/components/superadmin/SuperAdminProfileView';

export const SuperAdminProfilePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <SuperAdminProfileView />
    </div>
  );
};
