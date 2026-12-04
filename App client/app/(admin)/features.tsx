import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mobileFeatureService, MobileFeature } from '@/src/services/feature.service';

const THEME = {
  primary: '#4F46E5',
  gradient: ['#4338CA', '#4F46E5', '#6366F1'] as const,
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  amber: '#F59E0B',
};

export default function AdminFeaturesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [features, setFeatures] = useState<MobileFeature[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const fetchFeatures = async () => {
    try {
      setLoading(true);
      const res = await mobileFeatureService.getAll();
      if (res?.data && Array.isArray(res.data)) {
        setFeatures(res.data);
      }
    } catch (_) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFeatures();
  }, []);

  const handleToggle = async (feat: MobileFeature) => {
    if (feat.isCritical && feat.isEnabled) {
      Alert.alert('Protected Feature', `"${feat.name}" is a critical system feature and cannot be disabled.`);
      return;
    }

    const nextState = !feat.isEnabled;
    setTogglingKey(feat.key);

    try {
      await mobileFeatureService.toggle(feat.key, nextState, 'Updated via mobile admin console');
      setFeatures((prev) =>
        prev.map((f) => (f.key === feat.key ? { ...f, isEnabled: nextState } : f))
      );
    } catch (err: any) {
      Alert.alert('Toggle Failed', err?.message || 'Could not update feature state.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleSeedDefaults = async () => {
    Alert.alert('Sync Feature Catalog', 'Restore/sync default catalog features?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sync Now',
        onPress: async () => {
          try {
            await mobileFeatureService.seedDefaults();
            Alert.alert('Success', 'Default features catalog synced.');
            fetchFeatures();
          } catch (_) {}
        },
      },
    ]);
  };

  // Group by category
  const categories = Array.from(new Set(features.map((f) => f.category)));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={THEME.gradient} style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </Pressable>
          <Text style={styles.headerTitle}>Feature Management</Text>
          <Pressable onPress={handleSeedDefaults} style={styles.backBtn}>
            <Ionicons name="sync-outline" size={20} color="#FFF" />
          </Pressable>
        </View>
        <Text style={styles.headerSubtitle}>
          Toggle organization modules and employee self-service capabilities
        </Text>
      </LinearGradient>

      {/* Features List */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchFeatures();
            }}
          />
        }
      >
        {loading && features.length === 0 ? (
          <ActivityIndicator size="large" color={THEME.primary} style={{ marginTop: 40 }} />
        ) : features.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="sparkles-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyText}>No features catalog found.</Text>
            <Pressable style={styles.seedBtn} onPress={handleSeedDefaults}>
              <Text style={styles.seedBtnText}>Seed Default Catalog</Text>
            </Pressable>
          </View>
        ) : (
          categories.map((cat) => {
            const catFeatures = features.filter((f) => f.category === cat);
            return (
              <View key={cat} style={styles.categoryBlock}>
                <Text style={styles.categoryTitle}>{cat.toUpperCase()}</Text>

                {catFeatures.map((feat) => {
                  const isBusy = togglingKey === feat.key;
                  return (
                    <View key={feat.key} style={styles.featureCard}>
                      <View style={{ flex: 1, marginRight: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.featureName}>{feat.name}</Text>
                          {feat.isCritical ? (
                            <View style={styles.criticalBadge}>
                              <Text style={styles.criticalBadgeText}>CRITICAL</Text>
                            </View>
                          ) : null}
                        </View>
                        {feat.description ? (
                          <Text style={styles.featureDesc}>{feat.description}</Text>
                        ) : null}
                        <Text style={styles.featureKey}>{feat.key}</Text>
                      </View>

                      {isBusy ? (
                        <ActivityIndicator size="small" color={THEME.primary} />
                      ) : (
                        <Switch
                          value={feat.isEnabled}
                          onValueChange={() => handleToggle(feat)}
                          trackColor={{ false: '#CBD5E1', true: THEME.primary }}
                          thumbColor="#FFF"
                          disabled={feat.isCritical && feat.isEnabled}
                        />
                      )}
                    </View>
                  );
                })}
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
  headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  categoryBlock: { marginBottom: 20 },
  categoryTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.primary,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  featureCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  featureName: { fontSize: 14, fontWeight: '700', color: THEME.text },
  featureDesc: { fontSize: 11, color: THEME.textSecondary, marginTop: 2 },
  featureKey: { fontSize: 9, color: '#94A3B8', fontFamily: 'monospace', marginTop: 4 },
  criticalBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  criticalBadgeText: { fontSize: 8, fontWeight: '800', color: '#92400E' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 10 },
  emptyText: { color: THEME.textSecondary, fontSize: 14 },
  seedBtn: {
    marginTop: 10,
    backgroundColor: THEME.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  seedBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
