import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import colors from '../../constants/colors';
import { appendToSheet } from '../../services/appsScriptApi';

function toNumberString(v: string) {
  const n = parseFloat((v || '').toString().replace(/,/g, ''));
  if (!Number.isFinite(n)) return '';
  return n.toFixed(2);
}

export default function BlastingForm() {
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [length, setLength] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [total, setTotal] = useState('');
  const [diesel, setDiesel] = useState('');
  const [food, setFood] = useState('');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const l = parseFloat(length);
    const u = parseFloat(unitCost);
    if (!isNaN(l) && !isNaN(u)) setTotal((l * u).toFixed(2));
    else setTotal('');
  }, [length, unitCost]);

  const handleSubmit = async () => {
    if (!length || !unitCost || !diesel || !food) {
      alert('Please fill all fields');
      return;
    }

    const formattedDate = date.toISOString().split('T')[0];

    const payload = {
      date: formattedDate,
      length: toNumberString(length),
      unitCost: toNumberString(unitCost),
      total: total || '',
      diesel: toNumberString(diesel),
      food: toNumberString(food),
    };

    try {
      setSubmitting(true);

      const result = await appendToSheet('GENERAL_EXPENDITURE', 'BLASTING', payload);

      if (!result.ok) {
        alert(`Failed to submit: ${result.error || 'Unknown error'}`);
        return;
      }

      alert('Saved to Google Sheet ✅');

      setDate(new Date());
      setLength('');
      setUnitCost('');
      setTotal('');
      setDiesel('');
      setFood('');
    } catch (e: any) {
      alert(`Failed: ${e?.message || String(e)}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={{ paddingBottom: 30 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <View style={styles.header}>
            <Text style={styles.title}>💣 Blasting</Text>
            <Text style={styles.subTitle}>Please enter details</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Date</Text>
            <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.datePill} activeOpacity={0.9}>
              <Text style={styles.dateText}>{date.toDateString()}</Text>
              <Text style={styles.dateIcon}>📅</Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) setDate(selectedDate);
                }}
              />
            )}

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Length</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={length}
                  onChangeText={setLength}
                  blurOnSubmit={false}
                />
              </View>

              <View style={{ width: 12 }} />

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Unit Cost</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={unitCost}
                  onChangeText={setUnitCost}
                  blurOnSubmit={false}
                />
              </View>
            </View>

            <Text style={styles.label}>Total (auto)</Text>
            <TextInput style={[styles.input, styles.readOnly]} value={total} editable={false} />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Diesel</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={diesel}
                  onChangeText={setDiesel}
                  blurOnSubmit={false}
                />
              </View>

              <View style={{ width: 12 }} />

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Food</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={food}
                  onChangeText={setFood}
                  blurOnSubmit={false}
                />
              </View>
            </View>

            {submitting ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator />
                <Text style={styles.loadingText}>Submitting...</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.9}>
                <Text style={styles.submitTxt}>✅ Submit</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.footerHint}>
            Saves to <Text style={{ fontWeight: '900' }}>GENERAL_EXPENDITURE → BLASTING</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 16 },

  header: { paddingTop: 10, paddingBottom: 12, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '900', color: colors.textDark },
  subTitle: { marginTop: 4, fontSize: 12, fontWeight: '700', color: colors.textLight },

  card: {
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },

  label: { fontSize: 13, fontWeight: '900', color: colors.textLight, marginBottom: 6, marginTop: 10 },

  input: {
    borderColor: '#e5e7eb',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    fontSize: 16,
    backgroundColor: '#fff',
    color: colors.textDark,
    fontWeight: '700',
  },
  readOnly: { backgroundColor: '#f1f5f9' },

  row2: { flexDirection: 'row', alignItems: 'flex-start' },

  datePill: {
    borderColor: '#e5e7eb',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: { fontSize: 15, fontWeight: '800', color: colors.textDark },
  dateIcon: { fontSize: 16 },

  submitBtn: {
    marginTop: 14,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitTxt: { color: '#fff', fontWeight: '900', fontSize: 16 },

  loadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 12 },
  loadingText: { fontSize: 14, fontWeight: '800', color: colors.textLight },

  footerHint: { marginTop: 12, textAlign: 'center', color: colors.textLight, fontWeight: '700' },
});
