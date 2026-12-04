import React from 'react';
import { View, StyleSheet, FlatList, Text } from 'react-native';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import Button from '@/src/components/ui/Button';
import Card from '@/src/components/ui/Card';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { Holiday } from '@/src/types';
import dayjs from 'dayjs';

export default function HolidaysScreen() {
  const holidays: Holiday[] = [
    { id: '1', name: 'New Year', date: '2026-01-01' },
    { id: '2', name: 'Labor Day', date: '2026-05-01' },
  ];

  return (
    <ScreenWrapper padded={false} backgroundColor={COLORS.background}>
      <Header title="Holidays" showBack />
      
      <FlatList
        data={holidays}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.contentRow}>
              <View>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.date}>{dayjs(item.date).format('MMMM DD, YYYY')}</Text>
              </View>
              <Button title="Edit" variant="ghost" size="sm" onPress={() => {}} />
            </View>
          </Card>
        )}
        contentContainerStyle={styles.list}
      />
      
      <View style={styles.fabContainer}>
        <Button title="Add Holiday" icon="add" onPress={() => {}} />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: SPACING.md,
    paddingBottom: 80,
  },
  card: {
    marginBottom: SPACING.md,
  },
  contentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  date: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  fabContainer: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.md,
    right: SPACING.md,
  },
});
