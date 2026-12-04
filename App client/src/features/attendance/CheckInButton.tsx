import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Modal, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import SelfieCaptureModal from './SelfieCaptureModal';

export type WorkMode = 'office' | 'wfh' | 'remote';

export interface CheckInButtonProps {
  status: 'checked_in' | 'checked_out' | 'not_checked_in';
  checkInTime?: string;
  checkOutTime?: string;
  onCheckIn: (workMode: WorkMode, selfieImage?: string) => void;
  onCheckOut: (selfieImage?: string) => void;
  loading?: boolean;
  requireSelfie?: boolean;
  isGeofenceBlocked?: boolean;
  geofenceBlockedMessage?: string;
  assignedWorkMode?: WorkMode;
  allowManualModeSelection?: boolean;
}

export default function CheckInButton({
  status,
  checkInTime,
  checkOutTime,
  onCheckIn,
  onCheckOut,
  loading = false,
  requireSelfie = false,
  isGeofenceBlocked = false,
  geofenceBlockedMessage,
  assignedWorkMode = 'office',
  allowManualModeSelection = false,
}: CheckInButtonProps) {
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [selectedMode, setSelectedMode] = useState<WorkMode>(assignedWorkMode);
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const [actionType, setActionType] = useState<'check_in' | 'check_out'>('check_in');

  useEffect(() => {
    if (assignedWorkMode) {
      setSelectedMode(assignedWorkMode);
    }
  }, [assignedWorkMode]);

  const handleStartCheckIn = () => {
    const targetMode = assignedWorkMode || selectedMode || 'office';
    // If manual mode selection is not explicitly enabled, auto-select HR assigned mode
    if (!allowManualModeSelection) {
      handleModeSelect(targetMode);
      return;
    }
    setShowModeSelector(true);
  };

  const handleModeSelect = (mode: WorkMode) => {
    setShowModeSelector(false);
    setSelectedMode(mode);

    // If office mode and blocked by geofence
    if (mode === 'office' && isGeofenceBlocked) {
      Alert.alert(
        'Geofence Restriction',
        geofenceBlockedMessage ||
          'You are outside the permitted office geofence. Please move closer to the office or contact HR if your work mode should be updated.'
      );
      return;
    }

    if (requireSelfie) {
      setActionType('check_in');
      setShowSelfieModal(true);
    } else {
      onCheckIn(mode);
    }
  };

  const handleStartCheckOut = () => {
    if (requireSelfie) {
      setActionType('check_out');
      setShowSelfieModal(true);
    } else {
      onCheckOut();
    }
  };

  const handleSelfieCaptured = (imageDataUri: string) => {
    setShowSelfieModal(false);
    if (actionType === 'check_in') {
      onCheckIn(selectedMode, imageDataUri);
    } else {
      onCheckOut(imageDataUri);
    }
  };

  const renderContent = () => {
    if (loading) {
      return <ActivityIndicator color="#FFFFFF" />;
    }

    if (status === 'not_checked_in') {
      const modeKey = assignedWorkMode || selectedMode || 'office';
      const modeLabel =
        modeKey === 'wfh' ? 'Work From Home' : modeKey === 'remote' ? 'Remote / Field' : 'Office';

      return (
        <View style={styles.buttonContentWrap}>
          <Ionicons
            name={modeKey === 'wfh' ? 'home' : modeKey === 'remote' ? 'globe' : 'business'}
            size={22}
            color="#FFFFFF"
            style={styles.icon}
          />
          <View style={styles.textColumn}>
            <Text style={styles.buttonText}>Punch In</Text>
            <Text style={styles.buttonSubText}>Assigned: {modeLabel}</Text>
          </View>
        </View>
      );
    }

    if (status === 'checked_in') {
      return (
        <>
          <Ionicons name="exit-outline" size={24} color="#FFFFFF" style={styles.icon} />
          <Text style={styles.buttonText}>Punch Out</Text>
        </>
      );
    }

    return <Text style={styles.buttonText}>Shift Completed</Text>;
  };

  return (
    <View style={styles.container}>
      {status !== 'checked_out' && (
        <Pressable
          style={({ pressed }) => [styles.touchable, pressed && styles.pressed]}
          onPress={() => (status === 'not_checked_in' ? handleStartCheckIn() : handleStartCheckOut())}
          disabled={loading}
        >
          <LinearGradient
            colors={status === 'checked_in' ? ['#F97316', '#EA580C'] : ['#7C3AED', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradient}
          >
            {renderContent()}
          </LinearGradient>
        </Pressable>
      )}

      {status === 'checked_out' && (
        <View style={styles.completedState}>
          <Text style={styles.completedText}>Shift Completed</Text>
          {checkInTime && checkOutTime && (
            <Text style={styles.timeText}>
              {checkInTime} - {checkOutTime}
            </Text>
          )}
        </View>
      )}

      {/* Work Mode Selection Modal */}
      <Modal visible={showModeSelector} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setShowModeSelector(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Work Mode</Text>

            <Pressable
              style={({ pressed }) => [styles.modeOption, pressed && { opacity: 0.7 }]}
              onPress={() => handleModeSelect('office')}
            >
              <View style={[styles.modeIconCircle, { backgroundColor: '#EEF2FF' }]}>
                <Ionicons name="business" size={20} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.modeText}>Office</Text>
                <Text style={styles.modeSubText}>Working on-site (Geofence enforced)</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.modeOption, pressed && { opacity: 0.7 }]}
              onPress={() => handleModeSelect('wfh')}
            >
              <View style={[styles.modeIconCircle, { backgroundColor: '#F5F3FF' }]}>
                <Ionicons name="home" size={20} color="#8B5CF6" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.modeText}>Work from Home</Text>
                <Text style={styles.modeSubText}>Remote attendance (Geofence bypassed)</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.modeOption, pressed && { opacity: 0.7 }]}
              onPress={() => handleModeSelect('remote')}
            >
              <View style={[styles.modeIconCircle, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="globe" size={20} color="#0284C7" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.modeText}>Remote / Client Visit</Text>
                <Text style={styles.modeSubText}>Field assignment (Geofence bypassed)</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Selfie Capture Modal */}
      <SelfieCaptureModal
        visible={showSelfieModal}
        title={actionType === 'check_in' ? 'Check-In Selfie Verification' : 'Check-Out Selfie Verification'}
        onCapture={handleSelfieCaptured}
        onClose={() => setShowSelfieModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  touchable: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    width: 220,
  },
  pressed: {
    opacity: 0.85,
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.xl,
  },
  icon: {
    marginRight: SPACING.sm,
  },
  buttonText: {
    ...TYPOGRAPHY.h4,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  buttonContentWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColumn: {
    alignItems: 'flex-start',
  },
  buttonSubText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 1,
    letterSpacing: 0.2,
  },
  completedState: {
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  completedText: {
    ...TYPOGRAPHY.h4,
    color: COLORS.success,
  },
  timeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 360,
  },
  modalTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modeIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modeSubText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
