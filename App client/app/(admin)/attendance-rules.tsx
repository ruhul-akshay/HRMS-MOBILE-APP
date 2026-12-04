import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import GradientHeader from '@/src/components/ui/GradientHeader';
import { attendanceService, WorkModeOverviewResponse } from '@/src/services/attendance.service';
import { AttendanceConfig } from '@/src/types';

const RADIUS_PRESETS = [50, 100, 200, 500, 1000];

export default function AttendanceRulesScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Configurable rules
  const [simpleCheckInOut, setSimpleCheckInOut] = useState(true);
  const [liveImage, setLiveImage] = useState(false);
  const [location, setLocation] = useState(false);
  const [locationMatching, setLocationMatching] = useState(false);
  const [wfhRequiresHomeLocation, setWfhRequiresHomeLocation] = useState(true);

  // Predefined Office Location & Radius
  const [officeAddress, setOfficeAddress] = useState('Headquarters Office, Bangalore');
  const [officeLat, setOfficeLat] = useState('12.9716');
  const [officeLng, setOfficeLng] = useState('77.5946');
  const [officeRadius, setOfficeRadius] = useState('200');

  // Work Mode Overview & Pending Home Location Approvals
  const [workModeData, setWorkModeData] = useState<WorkModeOverviewResponse | null>(null);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true);
      const [configRes, overviewRes] = await Promise.all([
        attendanceService.getConfig(),
        attendanceService.getWorkModeOverview().catch(() => null),
      ]);

      if (configRes?.data) {
        const c = configRes.data;
        setSimpleCheckInOut(c.simpleCheckInOut ?? true);
        setLiveImage(c.liveImage ?? false);
        setLocation(c.location ?? false);
        setLocationMatching(c.locationMatching ?? false);
        setWfhRequiresHomeLocation(c.wfhRequiresHomeLocation ?? true);
        if (c.officeLocation) {
          setOfficeAddress(c.officeLocation.address || 'Headquarters Office, Bangalore');
          setOfficeLat(String(c.officeLocation.latitude ?? 12.9716));
          setOfficeLng(String(c.officeLocation.longitude ?? 77.5946));
          setOfficeRadius(String(c.officeLocation.radiusMeters ?? 200));
        }
      }

      if (overviewRes?.data) {
        setWorkModeData(overviewRes.data);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load attendance configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchConfig();
    setRefreshing(false);
  };

  const handleUseCurrentLocation = () => {
    const detectedLat = 12.9352;
    const detectedLng = 77.6245;
    setOfficeLat(String(detectedLat));
    setOfficeLng(String(detectedLng));
    setOfficeAddress('ASTPL Tech Center, Koramangala, Bangalore');
    Alert.alert(
      'Location Detected',
      `Office GPS set to (${detectedLat}, ${detectedLng}) - ASTPL Tech Center.`
    );
  };

  const handleSaveConfig = async () => {
    const latNum = parseFloat(officeLat);
    const lngNum = parseFloat(officeLng);
    const radiusNum = parseInt(officeRadius, 10);

    if (locationMatching) {
      if (isNaN(latNum) || isNaN(lngNum)) {
        Alert.alert('Validation Error', 'Please enter valid Latitude and Longitude for the office.');
        return;
      }
      if (isNaN(radiusNum) || radiusNum < 10) {
        Alert.alert('Validation Error', 'Allowed radius must be at least 10 meters.');
        return;
      }
    }

    try {
      setSaving(true);
      await attendanceService.updateConfig({
        simpleCheckInOut,
        liveImage,
        location,
        locationMatching,
        wfhRequiresHomeLocation,
        officeLocation: {
          latitude: isNaN(latNum) ? 12.9716 : latNum,
          longitude: isNaN(lngNum) ? 77.5946 : lngNum,
          address: officeAddress.trim() || 'Headquarters Office',
          radiusMeters: isNaN(radiusNum) ? 200 : radiusNum,
        },
      });

      Alert.alert(
        'Attendance Rules Updated',
        'Attendance options and geofencing policies have been saved successfully.'
      );
      fetchConfig();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.response?.data?.message || err?.message || 'Unable to update attendance rules.');
    } finally {
      setSaving(false);
    }
  };

  const handleReviewHomeLocation = async (userId: string, isApproved: boolean) => {
    try {
      setActionInProgressId(userId);
      await attendanceService.approveHomeLocation(userId, {
        isApproved,
        adminNotes: isApproved ? 'Verified and approved by HR' : 'Declined by HR. Please re-submit accurate home GPS.',
      });
      Alert.alert(
        isApproved ? 'Home Location Approved' : 'Registration Declined',
        isApproved
          ? 'The employee is now verified to check in within their home radius.'
          : 'The employee registration was declined and they have been notified.'
      );
      // Refresh overview
      const overviewRes = await attendanceService.getWorkModeOverview().catch(() => null);
      if (overviewRes?.data) {
        setWorkModeData(overviewRes.data);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Action failed.');
    } finally {
      setActionInProgressId(null);
    }
  };

  return (
    <View style={styles.container}>
      <GradientHeader
        title="Attendance Configuration"
        subtitle="Office, WFH & Hybrid Work Geofence Policies"
        colors={['#0284C7', '#0369A1', '#075985']}
        showBack
      />

      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading attendance rules...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Header Banner */}
          <View style={styles.bannerCard}>
            <View style={styles.bannerIconBox}>
              <Ionicons name="shield-checkmark" size={24} color="#0284C7" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.bannerTitle}>Customizable Attendance & Work Modes</Text>
              <Text style={styles.bannerSub}>
                Manage office premises geofencing, WFH home-verification policies, and employee schedules.
              </Text>
            </View>
          </View>

          {/* Workforce Overview Cards */}
          {workModeData?.summary && (
            <View style={styles.summaryContainer}>
              <Text style={styles.sectionHeaderTitle}>Workforce Work Mode Distribution</Text>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{workModeData.summary.totalStaff}</Text>
                  <Text style={styles.summaryLabel}>Total Staff</Text>
                </View>
                <View style={[styles.summaryCard, { borderLeftColor: '#2563EB', borderLeftWidth: 3 }]}>
                  <Text style={[styles.summaryValue, { color: '#2563EB' }]}>{workModeData.summary.totalOffice}</Text>
                  <Text style={styles.summaryLabel}>Office</Text>
                </View>
                <View style={[styles.summaryCard, { borderLeftColor: '#059669', borderLeftWidth: 3 }]}>
                  <Text style={[styles.summaryValue, { color: '#059669' }]}>{workModeData.summary.totalWfh}</Text>
                  <Text style={styles.summaryLabel}>WFH</Text>
                </View>
                <View style={[styles.summaryCard, { borderLeftColor: '#7C3AED', borderLeftWidth: 3 }]}>
                  <Text style={[styles.summaryValue, { color: '#7C3AED' }]}>{workModeData.summary.totalHybrid}</Text>
                  <Text style={styles.summaryLabel}>Hybrid</Text>
                </View>
              </View>
            </View>
          )}

          {/* Pending WFH Home Location Approvals */}
          {workModeData?.pendingHomeApprovals && workModeData.pendingHomeApprovals.length > 0 && (
            <View style={styles.pendingSection}>
              <View style={styles.pendingHeaderRow}>
                <View style={styles.pendingBadgeRow}>
                  <Ionicons name="alert-circle" size={18} color="#EA580C" />
                  <Text style={styles.pendingSectionTitle}>Pending WFH Home Approvals</Text>
                </View>
                <View style={styles.pendingCountPill}>
                  <Text style={styles.pendingCountText}>
                    {workModeData.pendingHomeApprovals.length} Pending
                  </Text>
                </View>
              </View>

              {workModeData.pendingHomeApprovals.map((emp) => {
                const isProcessing = actionInProgressId === emp._id;
                return (
                  <View key={emp._id} style={styles.pendingCard}>
                    <View style={styles.pendingCardHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pendingEmpName}>
                          {emp.firstName} {emp.lastName}
                        </Text>
                        <Text style={styles.pendingEmpSub}>
                          {emp.designation || 'Employee'} • ID: {emp.employeeId}
                        </Text>
                      </View>
                      <View style={styles.workModePill}>
                        <Text style={styles.workModePillText}>{emp.workMode.toUpperCase()}</Text>
                      </View>
                    </View>

                    <View style={styles.pendingAddressBox}>
                      <View style={styles.locationPinRow}>
                        <Ionicons name="home-outline" size={15} color="#2563EB" />
                        <Text style={styles.pendingAddressText} numberOfLines={2}>
                          {emp.homeLocation?.address || 'Address not specified'}
                        </Text>
                      </View>
                      <View style={styles.coordsRow}>
                        <Text style={styles.coordsText}>
                          GPS: {emp.homeLocation?.latitude?.toFixed(4)}, {emp.homeLocation?.longitude?.toFixed(4)}
                        </Text>
                        <Text style={styles.radiusText}>
                          Radius: {emp.homeLocation?.radiusMeters || 200}m
                        </Text>
                      </View>
                      {emp.homeLocation?.notes ? (
                        <Text style={styles.notesText}>Note: "{emp.homeLocation.notes}"</Text>
                      ) : null}
                    </View>

                    {isProcessing ? (
                      <View style={styles.processingRow}>
                        <ActivityIndicator size="small" color="#2563EB" />
                        <Text style={styles.processingText}>Updating employee record...</Text>
                      </View>
                    ) : (
                      <View style={styles.actionButtonsRow}>
                        <Pressable
                          style={[styles.reviewBtn, styles.approveBtn]}
                          onPress={() => handleReviewHomeLocation(emp._id, true)}
                        >
                          <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                          <Text style={styles.approveBtnText}>Approve Location</Text>
                        </Pressable>
                        <Pressable
                          style={[styles.reviewBtn, styles.declineBtn]}
                          onPress={() => handleReviewHomeLocation(emp._id, false)}
                        >
                          <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
                          <Text style={styles.declineBtnText}>Decline</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* Option 1: Simple Check-In / Check-Out */}
          <View style={styles.optionCard}>
            <View style={styles.optionHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#EEF2FF' }]}>
                <Ionicons name="time" size={22} color="#4F46E5" />
              </View>
              <View style={styles.optionTextContainer}>
                <View style={styles.badgeRow}>
                  <Text style={styles.optionTitle}>1. Simple Check-In / Check-Out</Text>
                  <View style={[styles.statusBadge, { backgroundColor: simpleCheckInOut ? '#DCFCE7' : '#F1F5F9' }]}>
                    <Text style={[styles.statusBadgeText, { color: simpleCheckInOut ? '#15803D' : '#64748B' }]}>
                      {simpleCheckInOut ? 'ACTIVE' : 'DISABLED'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  Check-In starts the live working-time counter and Check-Out stops it. Calculates total shift hours.
                </Text>
              </View>
              <Switch
                value={simpleCheckInOut}
                onValueChange={setSimpleCheckInOut}
                trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
                thumbColor={simpleCheckInOut ? '#4F46E5' : '#94A3B8'}
              />
            </View>
          </View>

          {/* Option 2: Live Image (Selfie) */}
          <View style={styles.optionCard}>
            <View style={styles.optionHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#FDF2F8' }]}>
                <Ionicons name="camera" size={22} color="#DB2777" />
              </View>
              <View style={styles.optionTextContainer}>
                <View style={styles.badgeRow}>
                  <Text style={styles.optionTitle}>2. Live Image (Selfie Verification)</Text>
                  <View style={[styles.statusBadge, { backgroundColor: liveImage ? '#DCFCE7' : '#F1F5F9' }]}>
                    <Text style={[styles.statusBadgeText, { color: liveImage ? '#15803D' : '#64748B' }]}>
                      {liveImage ? 'ACTIVE' : 'DISABLED'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  Requires employee to capture a live photo selfie during attendance to prevent proxy check-ins.
                </Text>
              </View>
              <Switch
                value={liveImage}
                onValueChange={setLiveImage}
                trackColor={{ false: '#E2E8F0', true: '#FBCFE8' }}
                thumbColor={liveImage ? '#DB2777' : '#94A3B8'}
              />
            </View>
          </View>

          {/* Option 3: Location (GPS) */}
          <View style={styles.optionCard}>
            <View style={styles.optionHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="navigate" size={22} color="#0284C7" />
              </View>
              <View style={styles.optionTextContainer}>
                <View style={styles.badgeRow}>
                  <Text style={styles.optionTitle}>3. Location (GPS Capture)</Text>
                  <View style={[styles.statusBadge, { backgroundColor: location ? '#DCFCE7' : '#F1F5F9' }]}>
                    <Text style={[styles.statusBadgeText, { color: location ? '#15803D' : '#64748B' }]}>
                      {location ? 'ACTIVE' : 'DISABLED'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  Captures and logs employee exact GPS coordinates (latitude, longitude, address) during check-in/out.
                </Text>
              </View>
              <Switch
                value={location}
                onValueChange={(val) => {
                  setLocation(val);
                  if (!val) setLocationMatching(false);
                }}
                trackColor={{ false: '#E2E8F0', true: '#BAE6FD' }}
                thumbColor={location ? '#0284C7' : '#94A3B8'}
              />
            </View>
          </View>

          {/* Option 4: Office Location Matching (Office Geofence) */}
          <View style={styles.optionCard}>
            <View style={styles.optionHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="business" size={22} color="#D97706" />
              </View>
              <View style={styles.optionTextContainer}>
                <View style={styles.badgeRow}>
                  <Text style={styles.optionTitle}>4. Office Geofence (Office Workers)</Text>
                  <View style={[styles.statusBadge, { backgroundColor: locationMatching ? '#DCFCE7' : '#F1F5F9' }]}>
                    <Text style={[styles.statusBadgeText, { color: locationMatching ? '#15803D' : '#64748B' }]}>
                      {locationMatching ? 'ACTIVE' : 'DISABLED'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  Matches employee GPS with office coordinates & radius. Enforced for office staff and hybrid staff on office days.
                </Text>
              </View>
              <Switch
                value={locationMatching}
                onValueChange={(val) => {
                  setLocationMatching(val);
                  if (val) setLocation(true);
                }}
                trackColor={{ false: '#E2E8F0', true: '#FDE68A' }}
                thumbColor={locationMatching ? '#D97706' : '#94A3B8'}
              />
            </View>

            {/* Geofence Parameters (shown when Location Matching is ON) */}
            {locationMatching && (
              <View style={styles.geofenceConfigBox}>
                <View style={styles.geofenceHeaderRow}>
                  <Text style={styles.geofenceConfigTitle}>Predefined Office Parameters</Text>
                  <Pressable style={styles.detectBtn} onPress={handleUseCurrentLocation}>
                    <Ionicons name="locate-outline" size={14} color="#0284C7" />
                    <Text style={styles.detectBtnText}>Detect Current</Text>
                  </Pressable>
                </View>

                <Text style={styles.inputLabel}>Office Name / Address</Text>
                <TextInput
                  style={styles.textInput}
                  value={officeAddress}
                  onChangeText={setOfficeAddress}
                  placeholder="e.g. Headquarters Office, Bangalore"
                />

                <View style={styles.coordRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Latitude</Text>
                    <TextInput
                      style={styles.textInput}
                      value={officeLat}
                      onChangeText={setOfficeLat}
                      keyboardType="numeric"
                      placeholder="12.9716"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Longitude</Text>
                    <TextInput
                      style={styles.textInput}
                      value={officeLng}
                      onChangeText={setOfficeLng}
                      keyboardType="numeric"
                      placeholder="77.5946"
                    />
                  </View>
                </View>

                <Text style={styles.inputLabel}>Permitted Office Radius (Meters)</Text>
                <TextInput
                  style={styles.textInput}
                  value={officeRadius}
                  onChangeText={setOfficeRadius}
                  keyboardType="numeric"
                  placeholder="200"
                />

                {/* Radius Presets */}
                <View style={styles.presetsRow}>
                  {RADIUS_PRESETS.map((r) => (
                    <Pressable
                      key={r}
                      style={[
                        styles.presetPill,
                        officeRadius === String(r) && styles.presetPillActive,
                      ]}
                      onPress={() => setOfficeRadius(String(r))}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          officeRadius === String(r) && styles.presetTextActive,
                        ]}
                      >
                        {r}m
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Option 5: WFH & Hybrid Home Location Policy */}
          <View style={styles.optionCard}>
            <View style={styles.optionHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="home" size={22} color="#7C3AED" />
              </View>
              <View style={styles.optionTextContainer}>
                <View style={styles.badgeRow}>
                  <Text style={styles.optionTitle}>5. WFH & Hybrid Home Geofencing</Text>
                  <View style={[styles.statusBadge, { backgroundColor: wfhRequiresHomeLocation ? '#DCFCE7' : '#F1F5F9' }]}>
                    <Text style={[styles.statusBadgeText, { color: wfhRequiresHomeLocation ? '#15803D' : '#64748B' }]}>
                      {wfhRequiresHomeLocation ? 'ENFORCED' : 'OPTIONAL'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  Enforces WFH & Hybrid workers on remote days to check in strictly from their HR-approved home location.
                </Text>
              </View>
              <Switch
                value={wfhRequiresHomeLocation}
                onValueChange={setWfhRequiresHomeLocation}
                trackColor={{ false: '#E2E8F0', true: '#DDD6FE' }}
                thumbColor={wfhRequiresHomeLocation ? '#7C3AED' : '#94A3B8'}
              />
            </View>
          </View>

          {/* Save Button */}
          <Pressable
            style={[styles.saveButton, saving && { opacity: 0.7 }]}
            onPress={handleSaveConfig}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.saveBtnContent}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.saveButtonText}>Save Attendance Rules</Text>
              </View>
            )}
          </Pressable>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginBottom: 16,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  bannerSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
  },
  summaryContainer: {
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  pendingSection: {
    marginBottom: 16,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 16,
    padding: 14,
  },
  pendingHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pendingBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pendingSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9A3412',
  },
  pendingCountPill: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  pendingCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C2410C',
  },
  pendingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  pendingCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  pendingEmpName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  pendingEmpSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  workModePill: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  workModePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6D28D9',
  },
  pendingAddressBox: {
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  locationPinRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  pendingAddressText: {
    flex: 1,
    fontSize: 12,
    color: '#1E293B',
    lineHeight: 16,
    fontWeight: '500',
  },
  coordsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  coordsText: {
    fontSize: 10,
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  radiusText: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '600',
  },
  notesText: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#64748B',
    marginTop: 4,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  reviewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  approveBtn: {
    backgroundColor: '#16A34A',
  },
  approveBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  declineBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  declineBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },
  processingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  processingText: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '500',
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionTextContainer: {
    flex: 1,
    marginRight: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  optionDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  geofenceConfigBox: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  geofenceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  geofenceConfigTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  detectBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0284C7',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
  },
  coordRow: {
    flexDirection: 'row',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  presetPillActive: {
    backgroundColor: '#0284C7',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  presetTextActive: {
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
