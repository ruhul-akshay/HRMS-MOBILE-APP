import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Pressable,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import Button from '@/src/components/ui/Button';
import Card from '@/src/components/ui/Card';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

interface DepartmentItem {
  _id: string;
  name: string;
  description?: string;
  employeeCount?: number;
}

export default function DepartmentsScreen() {
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentItem | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await api.get(ENDPOINTS.DEPARTMENTS.BASE);
      const list = res?.data?.data || [];
      if (Array.isArray(list)) {
        setDepartments(list);
      }
    } catch (err: any) {
      console.warn('Error fetching departments:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const handleOpenAdd = () => {
    setEditingDept(null);
    setName('');
    setDescription('');
    setModalVisible(true);
  };

  const handleOpenEdit = (dept: DepartmentItem) => {
    setEditingDept(dept);
    setName(dept.name);
    setDescription(dept.description || '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Department name is required.');
      return;
    }

    try {
      setSaving(true);
      if (editingDept) {
        await api.put(ENDPOINTS.DEPARTMENTS.BY_ID(editingDept._id), {
          name: name.trim(),
          description: description.trim(),
        });
        Alert.alert('Success', 'Department updated successfully.');
      } else {
        await api.post(ENDPOINTS.DEPARTMENTS.BASE, {
          name: name.trim(),
          description: description.trim(),
        });
        Alert.alert('Success', 'Department created successfully.');
      }
      setModalVisible(false);
      fetchDepartments();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save department.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (dept: DepartmentItem) => {
    Alert.alert(
      'Delete Department',
      `Are you sure you want to delete "${dept.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(ENDPOINTS.DEPARTMENTS.BY_ID(dept._id));
              fetchDepartments();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete department.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScreenWrapper padded={false} backgroundColor={COLORS.background}>
      <Header title="Departments" showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#4338CA" />
          <Text style={styles.loadingText}>Loading dynamic departments...</Text>
        </View>
      ) : (
        <FlatList
          data={departments}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchDepartments();
              }}
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.deptIconBadge}>
                  <Ionicons name="business" size={20} color="#4338CA" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.empCountBadge}>
                    {item.employeeCount ?? 0} {item.employeeCount === 1 ? 'employee' : 'employees'}
                  </Text>
                </View>
              </View>

              {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}

              <View style={styles.actions}>
                <Button
                  title="Edit"
                  variant="outline"
                  size="sm"
                  onPress={() => handleOpenEdit(item)}
                />
                <Button
                  title="Delete"
                  variant="ghost"
                  size="sm"
                  onPress={() => handleDelete(item)}
                />
              </View>
            </Card>
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="business-outline" size={48} color={COLORS.textTertiary} />
              <Text style={styles.emptyText}>No departments configured yet.</Text>
              <Text style={styles.emptySub}>Tap below to create your organization's first department.</Text>
            </View>
          }
        />
      )}

      <View style={styles.fabContainer}>
        <Button title="Add Department" icon="add" onPress={handleOpenAdd} />
      </View>

      {/* Add / Edit Department Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalSheetHeader}>
              <Text style={styles.modalSheetTitle}>
                {editingDept ? 'Edit Department' : 'Create Department'}
              </Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>
                Department Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Engineering, Sales, Operations"
                placeholderTextColor={COLORS.textTertiary}
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Brief description of department scope and responsibilities..."
                placeholderTextColor={COLORS.textTertiary}
                multiline
                numberOfLines={3}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={{ marginTop: 12 }}>
              <Button
                title={saving ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
                onPress={handleSave}
                loading={saving}
                size="lg"
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  list: {
    padding: SPACING.md,
    paddingBottom: 90,
  },
  card: {
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deptIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  empCountBadge: {
    fontSize: 11,
    color: '#6366F1',
    fontWeight: '600',
    marginTop: 2,
  },
  desc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  fabContainer: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.md,
    right: SPACING.md,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 14,
  },
  modalSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalSheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  fieldContainer: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  required: {
    color: COLORS.error || '#DC2626',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: '#F8FAFC',
  },
});
