import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

interface LeaveCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  onSelectDates: (start: string, end: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

function toDateString(year: number, monthIndex: number, day: number) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export default function LeaveCalendarModal({
  visible,
  onClose,
  startDate,
  endDate,
  onSelectDates,
}: LeaveCalendarModalProps) {
  const initialDate = useMemo(() => {
    if (startDate) {
      const parts = startDate.split('-').map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return new Date(parts[0], parts[1] - 1, parts[2] || 1);
      }
    }
    return new Date();
  }, [startDate]);

  const [currentYear, setCurrentYear] = useState(initialDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(initialDate.getMonth());
  const [tempStart, setTempStart] = useState(startDate);
  const [tempEnd, setTempEnd] = useState(endDate);

  // Sync internal state when modal opens
  React.useEffect(() => {
    if (visible) {
      setTempStart(startDate);
      setTempEnd(endDate);
      const d = startDate ? new Date(startDate) : new Date();
      if (!isNaN(d.getTime())) {
        setCurrentYear(d.getFullYear());
        setCurrentMonth(d.getMonth());
      }
    }
  }, [visible, startDate, endDate]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleJumpToToday = () => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  };

  // Calendar grid calculation
  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

    const cells: Array<{ day: number | null; dateStr: string | null }> = [];

    // Empty lead cells
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ day: null, dateStr: null });
    }

    // Days in current month
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        day,
        dateStr: toDateString(currentYear, currentMonth, day),
      });
    }

    return cells;
  }, [currentYear, currentMonth]);

  const handleDayPress = (dateStr: string) => {
    if (!tempStart || (tempStart && tempEnd)) {
      // First click: select start date
      setTempStart(dateStr);
      setTempEnd('');
    } else if (tempStart && !tempEnd) {
      if (dateStr < tempStart) {
        // User clicked an earlier date, make it new start
        setTempStart(dateStr);
        setTempEnd('');
      } else {
        // User clicked a later or same date, make it end
        setTempEnd(dateStr);
      }
    }
  };

  // Quick preset shortcuts
  const applyPreset = (type: 'today' | 'tomorrow' | 'next2' | 'next3' | 'nextWeek') => {
    const now = new Date();
    const format = (d: Date) => toDateString(d.getFullYear(), d.getMonth(), d.getDate());

    if (type === 'today') {
      const s = format(now);
      setTempStart(s);
      setTempEnd(s);
    } else if (type === 'tomorrow') {
      const tom = new Date(now);
      tom.setDate(tom.getDate() + 1);
      const s = format(tom);
      setTempStart(s);
      setTempEnd(s);
    } else if (type === 'next2') {
      const s = format(now);
      const e = new Date(now);
      e.setDate(e.getDate() + 1);
      setTempStart(s);
      setTempEnd(format(e));
    } else if (type === 'next3') {
      const s = format(now);
      const e = new Date(now);
      e.setDate(e.getDate() + 2);
      setTempStart(s);
      setTempEnd(format(e));
    } else if (type === 'nextWeek') {
      // Find upcoming Monday
      const nextMon = new Date(now);
      const day = nextMon.getDay();
      const diff = day === 0 ? 1 : 8 - day;
      nextMon.setDate(nextMon.getDate() + diff);

      const nextFri = new Date(nextMon);
      nextFri.setDate(nextFri.getDate() + 4);

      setTempStart(format(nextMon));
      setTempEnd(format(nextFri));
      setCurrentYear(nextMon.getFullYear());
      setCurrentMonth(nextMon.getMonth());
    }
  };

  // Calculate day count
  const calculatedCount = useMemo(() => {
    if (!tempStart) return 0;
    const effectiveEnd = tempEnd || tempStart;
    const start = new Date(tempStart);
    const end = new Date(effectiveEnd);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    return Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  }, [tempStart, tempEnd]);

  const handleConfirm = () => {
    if (tempStart) {
      onSelectDates(tempStart, tempEnd || tempStart);
    }
    onClose();
  };

  const todayStr = useMemo(() => {
    const t = new Date();
    return toDateString(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.modalTitle}>Select Leave Dates</Text>
              <Text style={styles.modalSubtitle}>Pick single day or select a date range</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {/* Quick Presets */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetsStrip}>
            <Pressable style={styles.presetPill} onPress={() => applyPreset('today')}>
              <Text style={styles.presetPillText}>Today (1d)</Text>
            </Pressable>
            <Pressable style={styles.presetPill} onPress={() => applyPreset('tomorrow')}>
              <Text style={styles.presetPillText}>Tomorrow (1d)</Text>
            </Pressable>
            <Pressable style={styles.presetPill} onPress={() => applyPreset('next2')}>
              <Text style={styles.presetPillText}>2 Days</Text>
            </Pressable>
            <Pressable style={styles.presetPill} onPress={() => applyPreset('next3')}>
              <Text style={styles.presetPillText}>3 Days</Text>
            </Pressable>
            <Pressable style={styles.presetPill} onPress={() => applyPreset('nextWeek')}>
              <Text style={styles.presetPillText}>Next Week (Mon-Fri)</Text>
            </Pressable>
          </ScrollView>

          {/* Month / Year Navigator */}
          <View style={styles.navRow}>
            <Pressable style={styles.navBtn} onPress={handlePrevMonth}>
              <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
            </Pressable>
            <Pressable style={styles.monthTitleWrap} onPress={handleJumpToToday}>
              <Text style={styles.monthTitleText}>
                {MONTH_NAMES[currentMonth]} {currentYear}
              </Text>
              <Ionicons name="calendar-outline" size={15} color="#4338CA" />
            </Pressable>
            <Pressable style={styles.navBtn} onPress={handleNextMonth}>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>

          {/* Weekday Labels */}
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((wd, i) => (
              <View key={wd} style={styles.weekdayCell}>
                <Text style={[styles.weekdayText, (i === 0 || i === 6) && styles.weekendText]}>
                  {wd}
                </Text>
              </View>
            ))}
          </View>

          {/* Calendar Days Grid */}
          <View style={styles.daysGrid}>
            {calendarDays.map((cell, idx) => {
              if (cell.day === null || !cell.dateStr) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }

              const isStart = cell.dateStr === tempStart;
              const isEnd = cell.dateStr === tempEnd;
              const isInRange =
                tempStart &&
                tempEnd &&
                cell.dateStr > tempStart &&
                cell.dateStr < tempEnd;
              const isToday = cell.dateStr === todayStr;
              const isWeekend = idx % 7 === 0 || idx % 7 === 6;

              return (
                <View
                  key={cell.dateStr}
                  style={[
                    styles.dayCell,
                    isInRange && styles.dayCellRange,
                    isStart && tempEnd && styles.dayCellStartRange,
                    isEnd && styles.dayCellEndRange,
                  ]}
                >
                  <Pressable
                    style={[
                      styles.dayButton,
                      (isStart || isEnd) && styles.dayButtonSelected,
                      isToday && !isStart && !isEnd && styles.dayButtonToday,
                    ]}
                    onPress={() => handleDayPress(cell.dateStr!)}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isWeekend && styles.weekendDayText,
                        (isStart || isEnd) && styles.dayTextSelected,
                        isToday && !isStart && !isEnd && styles.dayTextToday,
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>

          {/* Selection Details Card */}
          <View style={styles.selectionCard}>
            <View style={styles.selectionCol}>
              <Text style={styles.selectionLabel}>START DATE</Text>
              <Text style={styles.selectionValue}>{tempStart || 'Select on calendar'}</Text>
            </View>

            <View style={styles.selectionDivider}>
              <Ionicons name="arrow-forward" size={16} color={COLORS.textSecondary} />
            </View>

            <View style={styles.selectionCol}>
              <Text style={styles.selectionLabel}>END DATE</Text>
              <Text style={styles.selectionValue}>{tempEnd || tempStart || 'Same day'}</Text>
            </View>

            <View style={styles.daysBadge}>
              <Text style={styles.daysBadgeText}>
                {calculatedCount} {calculatedCount === 1 ? 'Day' : 'Days'}
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.confirmBtn, !tempStart && styles.confirmBtnDisabled]}
              onPress={handleConfirm}
              disabled={!tempStart}
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.confirmBtnText}>Apply {calculatedCount > 0 ? `(${calculatedCount} Days)` : ''}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  presetsStrip: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  presetPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  presetPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4338CA',
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.md,
  },
  navBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  monthTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  weekdayRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 6,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  weekendText: {
    color: '#EF4444',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellRange: {
    backgroundColor: '#EEF2FF',
  },
  dayCellStartRange: {
    borderTopLeftRadius: 21,
    borderBottomLeftRadius: 21,
    backgroundColor: '#EEF2FF',
  },
  dayCellEndRange: {
    borderTopRightRadius: 21,
    borderBottomRightRadius: 21,
    backgroundColor: '#EEF2FF',
  },
  dayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonSelected: {
    backgroundColor: '#4338CA',
  },
  dayButtonToday: {
    borderWidth: 1.5,
    borderColor: '#4338CA',
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  weekendDayText: {
    color: '#94A3B8',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dayTextToday: {
    color: '#4338CA',
    fontWeight: '700',
  },
  selectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: BORDER_RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  selectionCol: {
    flex: 1,
  },
  selectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  selectionValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  selectionDivider: {
    paddingHorizontal: 8,
  },
  daysBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  daysBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  confirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: '#4338CA',
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
