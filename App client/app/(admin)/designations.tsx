import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import { useTheme } from '@/src/contexts/ThemeContext';

interface DesignationItem {
  _id: string;
  title: string;
  description: string;
  department: string;
  level: string;
  applicableRoles: string[];
  isActive: boolean;
}

const LEVELS = ['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Executive', 'Other'];

function DesignationsContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<DesignationItem | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [level, setLevel] = useState('Mid');
  const [saving, setSaving] = useState(false);

  // Fetch designations
  const { data, loading, error, refetch } = useFetch<DesignationItem[]>(async () => {
    try {
      const res = await api.get(ENDPOINTS.DESIGNATIONS.BASE);
      return res?.data?.data || [];
    } catch (err: any) {
      console.warn('[Designations] fetch error:', err?.message);
      return [];
    }
  });

  const { refreshing, onRefresh } = useRefresh(refetch);

  const designations = data || [];
  const departments = ['All', ...new Set(designations.map((d) => d.department).filter(Boolean))];

  const filteredDesignations = designations.filter((d) => {
    const matchesSearch =
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.level.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = selectedDept === 'All' || d.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setDepartment('Engineering');
    setLevel('Mid');
    setModalVisible(true);
  };

  const openEditModal = (item: DesignationItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description || '');
    setDepartment(item.department || 'General');
    setLevel(item.level || 'Mid');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Designation title is required.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        department: department.trim() || 'General',
        level,
        applicableRoles: level === 'Manager' || level === 'Lead' ? ['manager', 'employee'] : ['employee'],
      };

      if (editingItem) {
        await api.put(ENDPOINTS.DESIGNATIONS.BY_ID(editingItem._id), payload);
        Alert.alert('Success', `Designation "${title}" updated successfully.`);
      } else {
        await api.post(ENDPOINTS.DESIGNATIONS.BASE, payload);
        Alert.alert('Success', `Designation "${title}" created successfully.`);
      }

      setModalVisible(false);
      refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save designation.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: DesignationItem) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete designation "${item.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(ENDPOINTS.DESIGNATIONS.BY_ID(item._id));
              Alert.alert('Deleted', 'Designation removed successfully.');
              refetch();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete designation.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Banner */}
      <LinearGradient
        colors={['#1E1B4B', '#312E81', '#4338CA']}
        style={[styles.headerBanner, { paddingTop: insets.top + 12 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerSubtitle}>ADMIN MASTER DATA</Text>
            <Text style={styles.headerTitle}>Job Designations</Text>
          </View>
          <Pressable style={styles.addBtn} onPress={openCreateModal}>
            <Ionicons name="add" size={18} color="#4338CA" />
            <Text style={styles.addBtnText}>Add Title</Text>
          </Pressable>
        </View>

        {/* Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search designations or departments..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          )}
        </View>

        {/* Department Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.deptScroll}
          contentContainerStyle={styles.deptScrollContent}
        >
          {departments.map((dept) => (
            <Pressable
              key={dept}
              style={[
                styles.deptChip,
                selectedDept === dept && styles.deptChipActive,
              ]}
              onPress={() => setSelectedDept(dept)}
            >
              <Text
                style={[
                  styles.deptChipText,
                  selectedDept === dept && styles.deptChipTextActive,
                ]}
              >
                {dept}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </LinearGradient>

      {/* List */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4338CA" />}
      >
        <View style={styles.countRow}>
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            Showing {filteredDesignations.length} of {designations.length} designations
          </Text>
        </View>

        {filteredDesignations.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="briefcase-outline" size={48} color="#94A3B8" />
            <Text style={[styles.emptyStateTitle, { color: colors.textPrimary }]}>No Designations Found</Text>
            <Text style={[styles.emptyStateSub, { color: colors.textSecondary }]}>
              Add new job titles using the "+ Add Title" button above.
            </Text>
          </View>
        ) : (
          filteredDesignations.map((item) => (
            <View key={item._id} style={[styles.card, { backgroundColor: colors.surface }]}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                  <View style={styles.tagsRow}>
                    <View style={styles.deptBadge}>
                      <Text style={styles.deptBadgeText}>{item.department}</Text>
                    </View>
                    <View
                      style={[
                        styles.levelBadge,
                        item.level === 'Lead' || item.level === 'Manager'
                          ? { backgroundColor: '#EEF2FF' }
                          : { backgroundColor: '#F1F5F9' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.levelBadgeText,
                          item.level === 'Lead' || item.level === 'Manager'
                            ? { color: '#4338CA' }
                            : { color: '#475569' },
                        ]}
                      >
                        {item.level}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actionBtns}>
                  <Pressable
                    style={styles.actionIconBtn}
                    onPress={() => openEditModal(item)}
                    hitSlop={6}
                  >
                    <Ionicons name="pencil" size={16} color="#4338CA" />
                  </Pressable>
                  <Pressable
                    style={[styles.actionIconBtn, { backgroundColor: '#FEE2E2' }]}
                    onPress={() => handleDelete(item)}
                    hitSlop={6}
                  >
                    <Ionicons name="trash-outline" size={16} color="#DC2626" />
                  </Pressable>
                </View>
              </View>

              {item.description ? (
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                  {item.description}
                </Text>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>

      {/* Add / Edit Designation Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingItem ? 'Edit Designation' : 'Create Designation'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  Used in employee creation and role management
                </Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {/* Title */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Designation / Job Title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Senior Software Engineer"
                  placeholderTextColor="#94A3B8"
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              {/* Department */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Department</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Engineering, Sales, Marketing"
                  placeholderTextColor="#94A3B8"
                  value={department}
                  onChangeText={setDepartment}
                />
              </View>

              {/* Hierarchy Level */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Hierarchy Level</Text>
                <View style={styles.levelsRow}>
                  {LEVELS.map((lvl) => (
                    <Pressable
                      key={lvl}
                      style={[styles.levelChip, level === lvl && styles.levelChipActive]}
                      onPress={() => setLevel(lvl)}
                    >
                      <Text
                        style={[styles.levelChipText, level === lvl && styles.levelChipTextActive]}
                      >
                        {lvl}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Description */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Description (Optional)</Text>
                <TextInput
                  style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
                  placeholder="Brief role responsibilities..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={3}
                  value={description}
                  onChangeText={setDescription}
                />
              </View>
            </ScrollView>

            {/* Modal Buttons */}
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                    <Text style={styles.saveBtnText}>
                      {editingItem ? 'Save Changes' : 'Create Title'}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

export default function DesignationsScreen() {
  return (
    <ErrorBoundary>
      <DesignationsContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBanner: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A5B4FC',
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  deptScroll: {
    marginHorizontal: -16,
  },
  deptScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  deptChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  deptChipActive: {
    backgroundColor: '#FFFFFF',
  },
  deptChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E0E7FF',
  },
  deptChipTextActive: {
    color: '#4338CA',
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  countRow: {
    marginBottom: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
  },
  card: {
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  deptBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deptBadgeText: {
    color: '#4338CA',
    fontSize: 11,
    fontWeight: '700',
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDesc: {
    fontSize: 12,
    marginTop: 8,
    lineHeight: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyStateSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  levelsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  levelChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  levelChipActive: {
    borderColor: '#4338CA',
    backgroundColor: '#EEF2FF',
  },
  levelChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  levelChipTextActive: {
    color: '#4338CA',
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  saveBtn: {
    flex: 2,
    backgroundColor: '#4338CA',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
