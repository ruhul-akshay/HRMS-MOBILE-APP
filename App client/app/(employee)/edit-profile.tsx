import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import Input from '@/src/components/ui/Input';
import Button from '@/src/components/ui/Button';
import { useAuth } from '@/src/contexts/AuthContext';
import { COLORS, SPACING } from '@/src/constants/theme';

export default function EditProfileScreen() {
  const { user, updateUser } = useAuth();
  const router = useRouter();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState('');

  const handleSave = () => {
    if (user) {
      updateUser({ ...user, firstName, lastName });
      Alert.alert('Success', 'Profile updated successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  };

  return (
    <ScreenWrapper withKeyboard padded={false}>
      <Header title="Edit Profile" showBack />
      
      <View style={styles.content}>
        <Input
          label="First Name"
          value={firstName}
          onChangeText={setFirstName}
        />
        <Input
          label="Last Name"
          value={lastName}
          onChangeText={setLastName}
        />
        <Input
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <Button 
          title="Save Changes" 
          onPress={handleSave}
          fullWidth
          style={styles.saveBtn}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SPACING.md,
  },
  saveBtn: {
    marginTop: SPACING.xl,
  },
});
