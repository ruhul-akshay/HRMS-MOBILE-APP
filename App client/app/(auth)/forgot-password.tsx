import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import Input from '@/src/components/ui/Input';
import Button from '@/src/components/ui/Button';
import { COLORS, SPACING } from '@/src/constants/theme';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const router = useRouter();

  const handleReset = () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }
    
    // Mock API call
    Alert.alert(
      'Reset Link Sent', 
      'If this email exists in our system, you will receive a password reset link shortly.',
      [{ text: 'Back to Login', onPress: () => router.back() }]
    );
  };

  return (
    <ScreenWrapper withKeyboard backgroundColor={COLORS.background} padded={false}>
      <Header title="Reset Password" showBack />
      
      <View style={styles.content}>
        <Input
          label="Email Address"
          placeholder="Enter your registered email"
          value={email}
          onChangeText={setEmail}
          leftIcon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        
        <Button 
          title="Send Reset Link" 
          onPress={handleReset}
          fullWidth
          style={styles.btn}
        />
        
        <Button 
          title="Back to Login" 
          variant="ghost"
          onPress={() => router.back()}
          fullWidth
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SPACING.lg,
    paddingTop: SPACING.xl,
  },
  btn: {
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
});
