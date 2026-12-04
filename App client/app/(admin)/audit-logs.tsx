import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mobileAuditLogService, MobileAuditLog } from '@/src/services/auditLog.service';

const THEME = {
  primary: '#0F172A',
  gradient: ['#0F172A', '#1E293B', '#334155'] as const,
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  rose: '#EF4444',
  roseLight: '#FEE2E2',
};

export default function AdminAuditLogsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [logs, setLogs] = useState<MobileAuditLog[]>([]);
  const [modules, setModules] = useState<string[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params: any = { limit: 50 };
      if (selectedModule !== 'all') params.module = selectedModule;

      const res = await mobileAuditLogService.getLogs(params);
      if (res?.data?.logs) {
        setLogs(res.data.logs);
      }
    } catch (_) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchModules = async () => {
    try {
      const res = await mobileAuditLogService.getModules();
      if (res?.data && Array.isArray(res.data)) {
        setModules(res.data);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchModules();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [selectedModule]);

  const getActionBadge = (action: string) => {
    const act = (action || '').toUpperCase();
    if (act.includes('APPROVED') || act.includes('ENABLED') || act.includes('CREATED')) {
      return { bg: THEME.emeraldLight, color: '#047857' };
    }
    if (act.includes('REJECTED') || act.includes('DISABLED') || act.includes('DELETED')) {
      return { bg: THEME.roseLight, color: '#B91C1C' };
    }
    return { bg: '#EEF2FF', color: '#4338CA' };
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={THEME.gradient} style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </Pressable>
          <Text style={styles.headerTitle}>System Audit Trail</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={styles.headerSubtitle}>
          Immutable record of security events, status approvals & administrative changes
        </Text>
      </LinearGradient>

      {/* Module Filter Chips */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <Pressable
            style={[styles.filterChip, selectedModule === 'all' && styles.filterChipActive]}
            onPress={() => setSelectedModule('all')}
          >
            <Text style={[styles.filterChipText, selectedModule === 'all' && styles.filterChipTextActive]}>
              All Modules
            </Text>
          </Pressable>
          {modules.map((m) => {
            const active = selectedModule === m;
            return (
              <Pressable
                key={m}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedModule(m)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {m.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Logs Feed */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchLogs();
            }}
          />
        }
      >
        {loading && logs.length === 0 ? (
          <ActivityIndicator size="large" color="#0F172A" style={{ marginTop: 40 }} />
        ) : logs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="shield-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyText}>No audit records found for this module.</Text>
          </View>
        ) : (
          logs.map((log) => {
            const badge = getActionBadge(log.action);
            return (
              <View key={log._id} style={styles.logCard}>
                <View style={styles.logTopRow}>
                  <Text style={styles.logActor}>
                    {log.actorName || 'System'} <Text style={styles.logRole}>({log.actorRole || 'SYSTEM'})</Text>
                  </Text>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.badgeText, { color: badge.color }]}>{log.action}</Text>
                  </View>
                </View>

                {log.targetDescription ? (
                  <Text style={styles.logTarget}>{log.targetDescription}</Text>
                ) : null}

                {log.reason ? (
                  <Text style={styles.logReason} numberOfLines={2}>
                    "{log.reason}"
                  </Text>
                ) : null}

                <View style={styles.logBottomRow}>
                  <Text style={styles.logModule}>Module: {log.module}</Text>
                  <Text style={styles.logTime}>
                    {new Date(log.createdAt).toLocaleString(undefined, {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  header: { paddingHorizontal: 16, paddingBottom: 16 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  filterBar: { backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: THEME.border },
  filterScroll: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  filterChipActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  filterChipText: { fontSize: 12, color: THEME.textSecondary, fontWeight: '600' },
  filterChipTextActive: { color: '#FFF' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  logCard: {
    backgroundColor: THEME.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  logTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logActor: { fontSize: 14, fontWeight: '700', color: THEME.text },
  logRole: { fontSize: 11, fontWeight: '400', color: THEME.textSecondary },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  logTarget: { fontSize: 13, color: THEME.text, marginTop: 6, fontWeight: '500' },
  logReason: { fontSize: 11, color: THEME.textSecondary, fontStyle: 'italic', marginTop: 4 },
  logBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  logModule: { fontSize: 11, fontWeight: '600', color: THEME.textSecondary },
  logTime: { fontSize: 10, color: '#94A3B8' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 10 },
  emptyText: { color: THEME.textSecondary, fontSize: 14 },
});
