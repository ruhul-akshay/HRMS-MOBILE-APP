import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import GradientHeader from '@/src/components/ui/GradientHeader';
import StatusBadge from '@/src/components/common/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  rolePermissionService,
  RoleMatrixItem,
  OrganizationRoleUser,
} from '@/src/services/rolePermission.service';

const PERMISSION_CONFIG: { key: string; label: string; desc: string }[] = [
  { key: 'manageEmployees', label: 'Manage Employees', desc: 'Add, edit, and deactivate employee records' },
  { key: 'manageAttendance', label: 'Manage Attendance', desc: 'View all logs and edit attendance records' },
  { key: 'approveLeaves', label: 'Leave & WFH Approvals', desc: 'Review, approve, and reject leave applications' },
  { key: 'manageLeaves', label: 'Leave Types & Balance Quotas', desc: 'Create, edit, and delete leave categories, and allocate/adjust employee balances' },
  { key: 'managePayroll', label: 'Manage Payroll', desc: 'Generate payroll sheets and publish payslips' },
  { key: 'manageAnnouncements', label: 'Manage Announcements', desc: 'Broadcast notices and company news' },
  { key: 'manageHolidays', label: 'Manage Company Holidays', desc: 'Configure yearly holiday calendar' },
  { key: 'viewPolicies', label: 'View Statutory Policies', desc: 'Access government compliance records' },
];

export default function RolesPermissionsScreen() {
  const router = useRouter();
  const { user, isSuperAdmin, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<'matrix' | 'users'>('matrix');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [roles, setRoles] = useState<RoleMatrixItem[]>([]);
  const [roleUsers, setRoleUsers] = useState<OrganizationRoleUser[]>([]);

  // Edit Permissions Modal
  const [selectedUser, setSelectedUser] = useState<OrganizationRoleUser | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalRole, setModalRole] = useState<'admin' | 'hr' | 'employee'>('hr');
  const [modalPermissions, setModalPermissions] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [matrixRes, usersRes] = await Promise.all([
        rolePermissionService.getMatrix(),
        rolePermissionService.getOrganizationUsers().catch(() => ({ data: [] })),
      ]);
      if (matrixRes?.data?.roles) setRoles(matrixRes.data.roles);
      if (usersRes?.data) setRoleUsers(usersRes.data);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load roles and permissions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const openUserModal = (targetUser: OrganizationRoleUser) => {
    if (!isAdmin && !isSuperAdmin) {
      Alert.alert(
        'Permission Restricted',
        'Only Organization Admins and Super Admins can modify role permissions.'
      );
      return;
    }
    setSelectedUser(targetUser);
    setModalRole(targetUser.role as any);
    setModalPermissions(targetUser.effectivePermissions || {});
    setModalVisible(true);
  };

  const handleTogglePerm = (permKey: string, val: boolean) => {
    setModalPermissions((prev) => ({
      ...prev,
      [permKey]: val,
    }));
  };

  const handleSavePermissions = async () => {
    if (!selectedUser) return;
    try {
      setSaving(true);
      await rolePermissionService.updateUserPermissions(selectedUser._id, {
        role: modalRole,
        permissions: modalPermissions,
      });

      // Optimistic update
      setRoleUsers((prev) =>
        prev.map((u) =>
          u._id === selectedUser._id
            ? {
                ...u,
                role: modalRole,
                effectivePermissions: modalPermissions,
                customPermissions: modalPermissions,
              }
            : u
        )
      );

      Alert.alert('Success', 'User role and access permissions saved.');
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Could not update permissions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <GradientHeader
        title="Roles & Access Control"
        subtitle="Multi-Tenant Isolation & Role Permission Hierarchy"
        showBack
      />

      {/* Tabs Row */}
      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabBtn, activeTab === 'matrix' && styles.tabBtnActive]}
          onPress={() => setActiveTab('matrix')}
        >
          <Ionicons
            name="layers-outline"
            size={16}
            color={activeTab === 'matrix' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'matrix' && styles.tabTextActive]}>
            Role Hierarchy Matrix
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabBtn, activeTab === 'users' && styles.tabBtnActive]}
          onPress={() => setActiveTab('users')}
        >
          <Ionicons
            name="people-outline"
            size={16}
            color={activeTab === 'users' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            Team Delegations ({roleUsers.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading Role Access Structures...</Text>
          </View>
        ) : activeTab === 'matrix' ? (
          /* Tab 1: 4 Roles Hierarchy */
          <View>
            <View style={styles.infoBanner}>
              <Ionicons name="shield-checkmark" size={20} color="#16A34A" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.infoBannerTitle}>Strict Organization-Level Isolation</Text>
                <Text style={styles.infoBannerSub}>
                  Super Admin maintains global platform oversight. Organization Admins, HRs, and Employees are strictly isolated to their own organization’s tenant data.
                </Text>
              </View>
            </View>

            {roles.map((r) => {
              const badgeColors: Record<string, { bg: string; text: string }> = {
                super_admin: { bg: '#FEE2E2', text: '#DC2626' },
                admin: { bg: '#EEF2FF', text: '#4F46E5' },
                hr: { bg: '#FEF3C7', text: '#D97706' },
                employee: { bg: '#DCFCE7', text: '#15803D' },
              };
              const c = badgeColors[r.key] || { bg: '#F1F5F9', text: '#64748B' };

              return (
                <View key={r.key} style={styles.roleCard}>
                  <View style={styles.roleCardHeader}>
                    <View>
                      <Text style={styles.roleName}>{r.name}</Text>
                      <View style={[styles.scopePill, { backgroundColor: c.bg }]}>
                        <Text style={[styles.scopePillText, { color: c.text }]}>{r.scope}</Text>
                      </View>
                    </View>
                    <View style={[styles.roleKeyTag]}>
                      <Text style={styles.roleKeyText}>{r.key.toUpperCase()}</Text>
                    </View>
                  </View>

                  <Text style={styles.roleDesc}>{r.description}</Text>

                  {/* Capabilities List */}
                  <View style={styles.capsBox}>
                    <Text style={styles.capsTitle}>Authorized Scope & Modules:</Text>
                    {r.key === 'super_admin' && (
                      <>
                        <Text style={styles.capItem}>✓ Full global platform control across all clients/companies</Text>
                        <Text style={styles.capItem}>✓ Create, manage, suspend organizations & assign plans</Text>
                        <Text style={styles.capItem}>✓ System-wide settings, subscription tiers & promo codes</Text>
                      </>
                    )}
                    {r.key === 'admin' && (
                      <>
                        <Text style={styles.capItem}>✓ Complete management within their own organization</Text>
                        <Text style={styles.capItem}>✓ Organization settings, departments & HR accounts</Text>
                        <Text style={styles.capItem}>✓ Delegate and customize permissions for HR users</Text>
                        <Text style={styles.capItem}>✓ View subscription status & statutory government controls</Text>
                      </>
                    )}
                    {r.key === 'hr' && (
                      <>
                        <Text style={styles.capItem}>✓ Employee directory management & onboarding</Text>
                        <Text style={styles.capItem}>✓ Organization attendance oversight & daily logs</Text>
                        <Text style={styles.capItem}>✓ Leave & WFH application approvals / rejections</Text>
                        <Text style={styles.capItem}>✓ Payroll sheet generation & company announcements</Text>
                      </>
                    )}
                    {r.key === 'employee' && (
                      <>
                        <Text style={styles.capItem}>✓ Self check-in / check-out (Office / WFH / Remote)</Text>
                        <Text style={styles.capItem}>✓ Apply for leaves, view personal leave balances</Text>
                        <Text style={styles.capItem}>✓ Download personal payslips & tax documents</Text>
                        <Text style={styles.capItem}>✓ View live labor policies & digitally acknowledge acts</Text>
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* Tab 2: Team Permissions delegation */
          <View>
            <View style={styles.usersHeaderRow}>
              <Text style={styles.sectionTitle}>Organization Team Members</Text>
              {isAdmin && (
                <Text style={styles.adminActionHint}>Tap user to edit permissions</Text>
              )}
            </View>

            {roleUsers.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="people-outline" size={48} color={COLORS.textTertiary} />
                <Text style={styles.emptyTitle}>No Team Members Found</Text>
              </View>
            ) : (
              roleUsers.map((u) => {
                const isUserAdmin = u.role === 'admin';
                const isUserHR = u.role === 'hr';

                return (
                  <Pressable
                    key={u._id}
                    style={styles.userCard}
                    onPress={() => isAdmin && openUserModal(u)}
                  >
                    <View style={styles.userRow}>
                      <Image
                        source={{
                          uri:
                            u.avatar ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120',
                        }}
                        style={styles.avatarImg}
                      />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <View style={styles.nameRow}>
                          <Text style={styles.userName}>{u.name}</Text>
                          <StatusBadge status={u.role} size="sm" />
                        </View>
                        <Text style={styles.userSub}>
                          {u.designation || 'Staff'} • {u.employeeId}
                        </Text>
                        <Text style={styles.userEmail}>{u.email}</Text>
                      </View>
                      {isAdmin && (
                        <View style={styles.editIconBadge}>
                          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
                        </View>
                      )}
                    </View>

                    {/* Permissions summary pills */}
                    <View style={styles.permPillsRow}>
                      {isUserAdmin ? (
                        <View style={styles.fullAccessPill}>
                          <Text style={styles.fullAccessText}>Full Organization Admin Access</Text>
                        </View>
                      ) : (
                        PERMISSION_CONFIG.filter((p) => u.effectivePermissions?.[p.key]).map((p) => (
                          <View key={p.key} style={styles.grantedPill}>
                            <Text style={styles.grantedText}>✓ {p.label}</Text>
                          </View>
                        ))
                      )}
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Admin Permissions Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalSubHeader}>CUSTOMIZE DELEGATED PERMISSIONS</Text>
                <Text style={styles.modalTitle}>{selectedUser?.name}</Text>
                <Text style={styles.modalEmail}>{selectedUser?.email}</Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
              {/* Role Selection */}
              <Text style={styles.formSectionTitle}>Assigned Role</Text>
              <View style={styles.rolePickerRow}>
                {(['hr', 'employee'] as const).map((rKey) => (
                  <Pressable
                    key={rKey}
                    style={[
                      styles.rolePickerOption,
                      modalRole === rKey && styles.rolePickerOptionActive,
                    ]}
                    onPress={() => setModalRole(rKey as any)}
                  >
                    <Text
                      style={[
                        styles.rolePickerText,
                        modalRole === rKey && styles.rolePickerTextActive,
                      ]}
                    >
                      {rKey === 'hr' ? 'HR Manager' : 'Employee'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.formSectionTitle, { marginTop: 14 }]}>
                Functional Module Permissions
              </Text>
              <Text style={styles.formSectionSub}>
                Enable or restrict what this user can manage in this organization:
              </Text>

              {PERMISSION_CONFIG.map((p) => {
                const isChecked = !!modalPermissions[p.key];
                return (
                  <View key={p.key} style={styles.permRow}>
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <Text style={styles.permLabel}>{p.label}</Text>
                      <Text style={styles.permDesc}>{p.desc}</Text>
                    </View>
                    <Switch
                      value={isChecked}
                      onValueChange={(val) => handleTogglePerm(p.key, val)}
                      trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
                      thumbColor={isChecked ? COLORS.primary : '#FFFFFF'}
                    />
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveBtn}
                onPress={handleSavePermissions}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Permissions</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  loadingBox: {
    padding: SPACING.xxl,
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  infoBanner: {
    flexDirection: 'row',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  infoBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#15803D',
  },
  infoBannerSub: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
    lineHeight: 16,
  },
  roleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  roleCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  roleName: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  scopePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  scopePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  roleKeyTag: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleKeyText: {
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  roleDesc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  capsBox: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  capsTitle: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: 6,
  },
  capItem: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginBottom: 3,
    lineHeight: 16,
  },
  usersHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  adminActionHint: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
  },
  userCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userName: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  userSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  userEmail: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  editIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  fullAccessPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  fullAccessText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  grantedPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  grantedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#15803D',
  },
  emptyBox: {
    alignItems: 'center',
    padding: SPACING.xxl,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.xl,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.sm,
  },
  modalSubHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  modalTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  modalEmail: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  modalCloseBtn: {
    padding: 4,
  },
  formSectionTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: 4,
  },
  formSectionSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  rolePickerRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  rolePickerOption: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  rolePickerOptionActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  rolePickerText: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textSecondary,
  },
  rolePickerTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.background,
  },
  permLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  permDesc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
  },
  saveBtnText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
