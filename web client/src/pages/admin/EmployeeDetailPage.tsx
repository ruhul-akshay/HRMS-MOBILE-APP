import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UniversalEmployeeDetails } from '@/components/employee/UniversalEmployeeDetails';
import { useAuth } from '@/contexts/AuthContext';

export const EmployeeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isHR } = useAuth();

  const backPath = isHR ? '/hr/employees' : '/admin/employees';

  return (
    <div className="space-y-6">
      <UniversalEmployeeDetails
        employeeId={id}
        onBack={() => navigate(backPath)}
      />
    </div>
  );
};
