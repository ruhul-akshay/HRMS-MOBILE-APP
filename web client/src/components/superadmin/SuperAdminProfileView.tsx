import React, { useState, useEffect, useRef } from 'react';
import {
  User as UserIcon,
  ShieldCheck,
  Building2,
  Users,
  Settings,
  Key,
  LogOut,
  Lock,
  Camera,
  Trash2,
  Edit3,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  Activity,
  Phone,
  Mail,
  Briefcase,
  Sparkles,
  Link2,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { superAdminService } from '@/services/superadmin.service';
import { formatDate, getInitials } from '@/utils/formatters';

interface SuperAdminProfileViewProps {
  className?: string;
}

async function compressImageToDataUrl(file: File, maxDim = 384): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SuperAdminProfileView: React.FC<SuperAdminProfileViewProps> = ({ className = '' }) => {
  const { user, logout, updateUser } = useAuth();
  const { success, error: toastError } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // Edit Profile Modal State
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [designation, setDesignation] = useState(user?.designation || 'Master Platform Super Administrator');
  const [avatarUrlInput, setAvatarUrlInput] = useState(user?.avatar || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Modal State
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Sign out confirm modal
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Live audit activity
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
    setPhone(user?.phone || '');
    setDesignation(user?.designation || 'Master Platform Super Administrator');
    setAvatarUrlInput(user?.avatar || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadLogs = async () => {
      try {
        setLogsLoading(true);
        const res = await superAdminService.getAuditLogs({ limit: 5 });
        const list = res?.data?.logs || res?.data || [];
        if (active && Array.isArray(list)) {
          setRecentLogs(list);
        }
      } catch {
        // non-blocking
      } finally {
        if (active) setLogsLoading(false);
      }
    };
    loadLogs();
    return () => {
      active = false;
    };
  }, []);

  const handleAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toastError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }

    try {
      setSavingAvatar(true);
      const compressedDataUrl = await compressImageToDataUrl(file);
      const res = await superAdminService.updateProfile({ avatar: compressedDataUrl });
      if (res?.data) {
        updateUser(res.data);
        setAvatarFailed(false);
        success('Profile picture updated!');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || err?.message || 'Failed to update profile picture.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      setSavingAvatar(true);
      const res = await superAdminService.updateProfile({ avatar: '' });
      if (res?.data) {
        updateUser(res.data);
        setAvatarUrlInput('');
        setAvatarFailed(false);
        success('Profile picture removed.');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to remove profile picture.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) {
      toastError('First name is required.');
      return;
    }
    try {
      setSavingProfile(true);
      const res = await superAdminService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        designation: designation.trim(),
        avatar: avatarUrlInput.trim(),
      });
      if (res?.data) {
        updateUser(res.data);
        setAvatarFailed(false);
        success('Super Admin profile updated!');
        setShowEditProfile(false);
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || err?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toastError('Please fill in your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      toastError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toastError('New passwords do not match.');
      return;
    }
    try {
      setSavingPassword(true);
      await superAdminService.changePassword({ currentPassword, newPassword });
      success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordModal(false);
    } catch (err: any) {
      toastError(err?.response?.data?.message || err?.message || 'Incorrect current password or update failed.');
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = getInitials(user?.firstName, user?.lastName) || 'SA';

  const privileges = [
    { icon: Building2, label: 'All Companies', desc: 'Global Tenant Provisioning' },
    { icon: Users, label: 'All Users', desc: 'Cross-Tenant Authority' },
    { icon: Settings, label: 'System Config', desc: 'Runtime Feature Flags' },
    { icon: Key, label: 'Full Access', desc: 'Root Master Privileges' },
  ];

  return (
    <div className={`space-y-6 max-w-5xl mx-auto ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFileSelected}
      />

      {/* Master Profile Header Card */}
      <div className="bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-purple-800/30">
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10 text-center sm:text-left">
          {/* Dynamic Avatar with Upload Action */}
          <div className="relative group shrink-0">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-purple-500 to-indigo-500 text-white flex items-center justify-center font-extrabold text-2xl shadow-xl shadow-purple-900/50 border-2 border-white/25 overflow-hidden">
              {user?.avatar && !avatarFailed ? (
                <img
                  src={user.avatar}
                  alt={`${user.firstName} ${user.lastName}`}
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
              {savingAvatar && (
                <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                  <span className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={savingAvatar}
              title="Upload profile picture"
              className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg border-2 border-slate-900 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-semibold mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Master Administrator</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-xs sm:text-sm text-indigo-200/90 font-medium">
              {user?.designation || 'Master Platform Super Administrator'}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 pt-1 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Mail className="w-3.5 h-3.5 text-purple-300" />
                {user?.email || '—'}
              </span>
              {user?.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-purple-300" />
                  {user.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                ID: {user?.employeeId || 'SA-0001'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEditProfile(true)}
              icon={<Edit3 className="w-3.5 h-3.5" />}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Edit Profile
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowLogoutConfirm(true)}
              icon={<LogOut className="w-3.5 h-3.5" />}
              className="bg-rose-600/85 hover:bg-rose-600 text-white"
            >
              Sign Out
            </Button>
          </div>
        </div>

        {/* Privilege bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10 relative z-10">
          {privileges.map((p, i) => {
            const IconComp = p.icon;
            return (
              <div key={i} className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center">
                <IconComp className="w-4 h-4 mx-auto mb-1 text-purple-300" />
                <p className="text-xs font-bold text-white">{p.label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two-Column Details & Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Account Security & Actions */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Account Identity & Security
            </h3>
            {user?.avatar && !avatarFailed && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={savingAvatar}
                className="text-xs font-medium text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Remove photo
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Primary Account Email</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email || 'Not set'}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowEditProfile(true)}>
                Edit Info
              </Button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Profile Picture</p>
                  <p className="text-[11px] text-slate-500">Synced across header & audit logs</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={savingAvatar}
              >
                {savingAvatar ? 'Uploading...' : 'Change Photo'}
              </Button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Password & Credentials</p>
                  <p className="text-[11px] text-slate-500">Update your Super Admin password</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPasswordModal(true)}
              >
                Update
              </Button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Session Security</p>
                  <p className="text-[11px] text-slate-500">JWT bearer authentication active</p>
                </div>
              </div>
              <Badge variant="success" size="sm">Verified</Badge>
            </div>
          </div>
        </div>

        {/* Live Activity Feed */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-500" />
              Recent Console Activity
            </h3>
            <Badge variant="neutral" size="sm">{recentLogs.length} Events</Badge>
          </div>

          {logsLoading ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading audit stream...</div>
          ) : recentLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No recent administrative events recorded yet.
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {recentLogs.map((log, i) => (
                <div
                  key={log._id || i}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {log.action?.replace(/_/g, ' ') || 'SYSTEM ACTION'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {log.targetDescription || log.module}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatDate(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        title="Edit Super Admin Profile"
        description="Update your display name, designation, phone, or profile image URL."
        size="md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                First Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Last Name
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Designation / Title
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 99999 00001"
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Avatar Image URL (or use Camera button to upload)
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={avatarUrlInput}
                onChange={(e) => setAvatarUrlInput(e.target.value)}
                placeholder="https://..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowEditProfile(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={savingProfile} icon={<Save className="w-3.5 h-3.5" />}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="Update Super Admin Password"
        description="Use a strong password of at least 6 characters."
        size="sm"
      >
        <form onSubmit={handleChangePassword} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Current Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              New Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Confirm New Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Hide passwords' : 'Show passwords'}</span>
          </button>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowPasswordModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={savingPassword}>
              Update Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Sign Out Confirmation Modal */}
      <Modal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title="Sign out of Super Admin Console?"
        description="Your current session token will be cleared."
        size="sm"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => setShowLogoutConfirm(false)}>
            Stay Signed In
          </Button>
          <Button variant="danger" size="sm" onClick={logout} icon={<LogOut className="w-3.5 h-3.5" />}>
            Sign Out
          </Button>
        </div>
      </Modal>
    </div>
  );
};
