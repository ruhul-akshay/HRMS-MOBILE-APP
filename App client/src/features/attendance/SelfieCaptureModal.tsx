import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { getSelfieCameraOptions, compressImage } from '@/src/utils/imageCompressor';

interface SelfieCaptureModalProps {
  visible: boolean;
  onCapture: (imageDataUri: string) => void;
  onClose: () => void;
  title?: string;
}

export default function SelfieCaptureModal({
  visible,
  onCapture,
  onClose,
  title = 'Live Selfie Verification',
}: SelfieCaptureModalProps) {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [hasPromptedNative, setHasPromptedNative] = useState(false);
  const videoRef = useRef<any>(null);
  const streamRef = useRef<any>(null);

  // Initialize camera stream on Web
  useEffect(() => {
    if (visible && Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.mediaDevices) {
      setCameraActive(true);
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'user', width: 400, height: 400 } })
        .then((stream) => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
          }
        })
        .catch((err) => {
          console.warn('[Camera] Unable to access web camera stream:', err);
          setCameraActive(false);
        });
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track: any) => track.stop());
        streamRef.current = null;
      }
    };
  }, [visible]);

  // Launch Native Device Camera (iOS / Android)
  const handleLaunchCamera = useCallback(async () => {
    try {
      setIsCapturing(true);

      // On Web, use stream capture if active
      if (Platform.OS === 'web') {
        if (videoRef.current && videoRef.current.videoWidth > 0) {
          const targetSize = 360; // downscale to 360x360 for minimal storage space
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // Mirror flip for natural selfie
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(videoRef.current, 0, 0, targetSize, targetSize);
            const dataUri = canvas.toDataURL('image/jpeg', 0.28);
            const compressed = await compressImage(dataUri, 'selfie');
            setCapturedImage(compressed.uri);
            setCompressedSize(compressed.formattedSize);
            setIsCapturing(false);
            return;
          }
        }
      }

      // On Mobile iOS / Android: request camera permission and launch native front camera
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'Camera access is required to take your live attendance selfie. Please allow camera permissions.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Choose from Gallery', onPress: () => handleLaunchGallery() },
          ]
        );
        setIsCapturing(false);
        return;
      }

      // Ultra-efficient camera options: 1:1 aspect, 28% JPEG quality (~25KB-40KB)
      const result = await ImagePicker.launchCameraAsync(getSelfieCameraOptions());

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        const compressed = await compressImage(dataUri, 'selfie');
        setCapturedImage(compressed.uri);
        setCompressedSize(compressed.formattedSize);
      }
    } catch (err: any) {
      console.warn('[Camera] Failed to launch camera:', err);
      Alert.alert(
        'Camera Error',
        'Could not open device camera. Would you like to select a selfie photo from your gallery?',
        [
          { text: 'Open Gallery', onPress: () => handleLaunchGallery() },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } finally {
      setIsCapturing(false);
    }
  }, []);

  // Launch Gallery / Photo Library fallback
  const handleLaunchGallery = async () => {
    try {
      setIsCapturing(true);
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery access is required to select a photo.');
        setIsCapturing(false);
        return;
      }

      // Compressed gallery picker
      const result = await ImagePicker.launchImageLibraryAsync(getSelfieCameraOptions());

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        const compressed = await compressImage(dataUri, 'selfie');
        setCapturedImage(compressed.uri);
        setCompressedSize(compressed.formattedSize);
      }
    } catch (err) {
      console.warn('[Gallery] Failed to open photo library:', err);
    } finally {
      setIsCapturing(false);
    }
  };

  // Auto-launch device camera when modal becomes visible on iOS/Android
  useEffect(() => {
    if (visible && Platform.OS !== 'web' && !capturedImage && !hasPromptedNative) {
      setHasPromptedNative(true);
      // Small delay to let modal transition finish before opening camera
      const timer = setTimeout(() => {
        handleLaunchCamera();
      }, 350);
      return () => clearTimeout(timer);
    }
    if (!visible) {
      setHasPromptedNative(false);
    }
  }, [visible, capturedImage, hasPromptedNative, handleLaunchCamera]);

  const handleRetake = () => {
    setCapturedImage(null);
    setCompressedSize(null);
    if (Platform.OS !== 'web') {
      handleLaunchCamera();
    }
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
      handleClose();
    }
  };

  const handleClose = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track: any) => track.stop());
      streamRef.current = null;
    }
    setCapturedImage(null);
    setCompressedSize(null);
    setHasPromptedNative(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="camera" size={20} color={COLORS.primary} />
              <Text style={styles.title}>{title}</Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn} hitSlop={8}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.instruction}>
            {capturedImage
              ? 'Review your selfie photo. Ensure your face is clearly visible before confirming.'
              : 'Position your face within the frame and look directly into the camera.'}
          </Text>

          {/* Viewfinder / Preview Box */}
          <View style={styles.viewfinder}>
            {capturedImage ? (
              <Image source={{ uri: capturedImage }} style={styles.previewImage} />
            ) : (
              <View style={styles.cameraBox}>
                {Platform.OS === 'web' && cameraActive ? (
                  // @ts-ignore
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 16,
                      transform: 'scaleX(-1)', // Mirror effect for selfie
                    }}
                  />
                ) : (
                  <View style={styles.placeholderBox}>
                    <Ionicons name="person-circle-outline" size={96} color="#94A3B8" />
                    <Text style={styles.placeholderText}>
                      {isCapturing ? 'Opening Camera...' : 'Camera Ready'}
                    </Text>
                  </View>
                )}

                {/* Face Alignment Oval Guide */}
                <View style={styles.faceOvalGuide}>
                  <View style={styles.guideCornerTL} />
                  <View style={styles.guideCornerTR} />
                  <View style={styles.guideCornerBL} />
                  <View style={styles.guideCornerBR} />
                </View>
              </View>
            )}

            {capturedImage && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="shield-checkmark" size={15} color="#16A34A" />
                <Text style={styles.verifiedBadgeText}>
                  Compressed • {compressedSize || '28 KB'}
                </Text>
              </View>
            )}
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            {capturedImage ? (
              <View style={styles.buttonRow}>
                <Pressable
                  style={[styles.btn, styles.retakeBtn]}
                  onPress={handleRetake}
                  disabled={isCapturing}
                >
                  <Ionicons name="camera-reverse-outline" size={18} color={COLORS.textPrimary} />
                  <Text style={styles.retakeBtnText}>Retake</Text>
                </Pressable>
                <Pressable style={[styles.btn, styles.confirmBtn]} onPress={handleConfirm}>
                  <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                  <Text style={styles.confirmBtnText}>Confirm Selfie</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionColumn}>
                <Pressable
                  style={[styles.captureBtn, isCapturing && { opacity: 0.6 }]}
                  onPress={handleLaunchCamera}
                  disabled={isCapturing}
                >
                  {isCapturing ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="camera" size={20} color="#FFFFFF" />
                      <Text style={styles.captureBtnText}>
                        {Platform.OS === 'web' && cameraActive ? 'Take Snapshot' : 'Open Front Camera'}
                      </Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  style={styles.galleryBtn}
                  onPress={handleLaunchGallery}
                  disabled={isCapturing}
                >
                  <Ionicons name="images-outline" size={17} color={COLORS.primary} />
                  <Text style={styles.galleryBtnText}>Choose from Photos</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: SPACING.xs,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  closeBtn: {
    padding: 6,
  },
  instruction: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  viewfinder: {
    width: 250,
    height: 250,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  cameraBox: {
    width: '100%',
    height: '100%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
  },
  faceOvalGuide: {
    position: 'absolute',
    width: 160,
    height: 200,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    borderStyle: 'dashed',
  },
  guideCornerTL: {
    position: 'absolute',
    top: -4,
    left: 20,
    width: 16,
    height: 3,
    backgroundColor: '#38BDF8',
  },
  guideCornerTR: {
    position: 'absolute',
    top: -4,
    right: 20,
    width: 16,
    height: 3,
    backgroundColor: '#38BDF8',
  },
  guideCornerBL: {
    position: 'absolute',
    bottom: -4,
    left: 20,
    width: 16,
    height: 3,
    backgroundColor: '#38BDF8',
  },
  guideCornerBR: {
    position: 'absolute',
    bottom: -4,
    right: 20,
    width: 16,
    height: 3,
    backgroundColor: '#38BDF8',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: '#DCFCE7',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  verifiedBadgeText: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: '700',
  },
  actions: {
    width: '100%',
    marginTop: SPACING.xl,
  },
  actionColumn: {
    width: '100%',
    gap: 10,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    width: '100%',
  },
  captureBtnText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F1F5F9',
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.lg,
    width: '100%',
  },
  galleryBtnText: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.primary,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    width: '100%',
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  retakeBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  retakeBtnText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  confirmBtn: {
    backgroundColor: '#16A34A',
  },
  confirmBtnText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
