import React, { useState } from 'react';
import { User as UserIcon, Mail, Phone, Calendar, MapPin, Heart, Edit2, Save, X } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { User } from '@/types';

interface ProfilePersonalCardProps {
  user: User | null;
  onSave: (data: Partial<User>) => Promise<void>;
  className?: string;
}

export const ProfilePersonalCard: React.FC<ProfilePersonalCardProps> = ({
  user,
  onSave,
  className = '',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || 'Akshay');
  const [lastName, setLastName] = useState(user?.lastName || 'Kumar');
  const [phone, setPhone] = useState(user?.phone || '+91 98765 43210');
  const [dob, setDob] = useState(user?.dateOfBirth || '1995-08-15');
  const [street, setStreet] = useState(user?.address?.street || 'Flat 402, Green Valley Apartments');
  const [city, setCity] = useState(user?.address?.city || 'Noida');
  const [zipCode, setZipCode] = useState(user?.address?.zipCode || '201301');
  const [emergencyName, setEmergencyName] = useState(user?.emergencyContact?.name || 'Sunita Kumar');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergencyContact?.phone || '+91 98765 11223');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    try {
      setLoading(true);
      await onSave({
        firstName,
        lastName,
        phone,
        dateOfBirth: dob,
        address: { street, city, zipCode },
        emergencyContact: { name: emergencyName, phone: emergencyPhone, relationship: 'Spouse' },
      });
      setIsEditing(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-indigo-600" />
            Personal Identification & Demographics
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Contact coordinates and residential information</p>
        </div>

        <div>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                icon={<X className="w-3.5 h-3.5" />}
                onClick={() => setIsEditing(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<Save className="w-3.5 h-3.5" />}
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              icon={<Edit2 className="w-3.5 h-3.5" />}
              onClick={() => setIsEditing(true)}
            >
              Edit Details
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
        <div>
          <span className="text-slate-400 block mb-1">First Name</span>
          {isEditing ? (
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            />
          ) : (
            <span className="font-semibold text-slate-900 dark:text-slate-100">{firstName}</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Last Name</span>
          {isEditing ? (
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            />
          ) : (
            <span className="font-semibold text-slate-900 dark:text-slate-100">{lastName}</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Official Email Address</span>
          <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
            {user?.email || 'user@akshay.com'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Mobile Phone</span>
          {isEditing ? (
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
            />
          ) : (
            <span className="font-semibold text-slate-900 dark:text-slate-100">{phone}</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Date of Birth</span>
          {isEditing ? (
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          ) : (
            <span className="font-semibold text-slate-900 dark:text-slate-100">{dob}</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Residential Address</span>
          {isEditing ? (
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          ) : (
            <span className="font-semibold text-slate-900 dark:text-slate-100">{street}, {city} - {zipCode}</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Emergency Contact Person</span>
          {isEditing ? (
            <input
              type="text"
              value={emergencyName}
              onChange={(e) => setEmergencyName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          ) : (
            <span className="font-semibold text-slate-900 dark:text-slate-100">{emergencyName} (Spouse)</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Emergency Contact Number</span>
          {isEditing ? (
            <input
              type="text"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
            />
          ) : (
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{emergencyPhone}</span>
          )}
        </div>
      </div>
    </div>
  );
};
