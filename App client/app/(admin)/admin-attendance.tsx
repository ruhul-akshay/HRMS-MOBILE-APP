import React, { useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import SearchBar from '@/src/components/ui/SearchBar';
import AttendanceListItem from '@/src/components/attendance/AttendanceListItem';
import AttendanceSummaryCard from '@/src/features/attendance/AttendanceSummaryCard';
import FilterChipBar from '@/src/components/common/FilterChip';
import StatusBadge from '@/src/components/common/StatusBadge';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import ErrorState from '@/src/components/ui/ErrorState';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { Attendance } from '@/src/types';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { useAuth } from '@/src/contexts/AuthContext';

function AdminAttendanceContent() {
  const router = useRouter();
  const { user } = useAuth();
  const isHR = user?.role === 'hr';
  const rulesRoute = isHR ? '/(hr)/attendance-rules' : '/(admin)/attendance-rules';
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const { data, loading, error, refetch } = useFetch(async () => {
    const res: any = await api.get(ENDPOINTS.ATTENDANCE.ALL);
    const list = res?.data?.attendance || res?.data?.data || (Array.isArray(res?.data) ? res.data : []);
    return Array.isArray(list) ? list : [];
  });

  const { refreshing, onRefresh } = useRefresh(refetch);
  const attendanceRecords = data || [];

  const filteredRecords = attendanceRecords.filter((item) => {
    const fullName = `${item?.user?.firstName || ''} ${item?.user?.lastName || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || item?.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const presentCount = attendanceRecords.filter((r) => r?.status === 'present').length;
  const wfhCount = attendanceRecords.filter((r) => r?.status === 'wfh' || r?.status === 'work_from_home' || r?.workMode === 'wfh').length;
  const lateCount = attendanceRecords.filter((r) => r?.status === 'late').length;
  const absentCount = attendanceRecords.filter((r) => r?.status === 'absent').length;

  const filterOptions = [
    { key: 'All', label: 'All' },
    { key: 'Present', label: 'Present' },
    { key: 'WFH', label: 'WFH' },
    { key: 'Late', label: 'Late' },
    { key: 'Absent', label: 'Absent' },
  ];

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <ScreenWrapper padded={false} backgroundColor={COLORS.background}>
      <Header
        title="Daily Attendance"
        subtitle={new Date().toDateString()}
        rightAction={{
          icon: 'options-outline',
          onPress: () => router.push(rulesRoute as any),
        }}
      />

      {/* Attendance Rules Configuration Bar */}
      <Pressable
        style={styles.rulesBar}
        onPress={() => router.push(rulesRoute as any)}
      >
        <View style={styles.rulesBarLeft}>
          <View style={styles.rulesIconBadge}>
            <Ionicons name="settings" size={16} color="#0284C7" />
          </View>
          <View>
            <Text style={styles.rulesBarTitle}>Configure Attendance Rules</Text>
            <Text style={styles.rulesBarSub}>Live image, GPS location, geofence radius & timer counter</Text>
          </View>
        </View>
        <View style={styles.rulesPill}>
          <Text style={styles.rulesPillText}>Settings</Text>
          <Ionicons name="chevron-forward" size={12} color="#0284C7" />
        </View>
      </Pressable>
      
      <AttendanceSummaryCard 
        present={presentCount}
        wfh={wfhCount}
        late={lateCount}
        absent={absentCount}
      />

      <View style={styles.searchContainer}>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search employee attendance..." />
      </View>
      
      <FilterChipBar options={filterOptions} selected={statusFilter} onSelect={setStatusFilter} />

      {loading && !refreshing ? (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredRecords}
          keyExtractor={(item, index) => item?._id || item?.id || index.toString()}
          refreshing={refreshing}
          onRefresh={onRefresh}
          renderItem={({ item }) => (
            <View style={styles.recordContainer}>
              <View style={styles.employeeHeaderRow}>
                <Text style={styles.employeeName}>{item?.user?.firstName} {item?.user?.lastName}</Text>
                {(item?.status === 'wfh' || item?.workMode === 'wfh') ? (
                  <StatusBadge status="wfh" customLabel="🏠 WFH" />
                ) : (
                  <StatusBadge status={item?.status || 'present'} />
                )}
              </View>
              <AttendanceListItem attendance={item} />
            </View>
          )}
          contentContainerStyle={styles.list}
        />
      )}
    </ScreenWrapper>
  );
}

export default function AdminAttendanceScreen() {
  return (
    <ErrorBoundary>
      <AdminAttendanceContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.background,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  recordContainer: {
    marginBottom: SPACING.md,
  },
  employeeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  employeeName: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  rulesBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  rulesBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rulesIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  rulesBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rulesBarSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  rulesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 2,
  },
  rulesPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
});
