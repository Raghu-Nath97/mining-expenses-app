import React, { useState } from 'react';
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

export default function MRRKMLForm() {
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [cost, setCost] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!amount || !remarks || !paidBy || !cost) {
      alert('Please fill all fields');
      return;
    }

    const formattedDate = date.toISOString().split('T')[0];

    const payload = {
      date: formattedDate,
      amount: toNumberString(amount),
      remarks: remarks.trim(),
      paidBy: paidBy.trim(),
      cost: cost.trim(),
    };

    try {
      setSubmitting(true);

      const result = await appendToSheet('GENERAL_EXPENDITURE', 'MRRKML', payload);

      if (!result.ok) {
        alert(`Failed to submit: ${result.error || 'Unknown error'}`);
        return;
      }

      alert('Saved to Google Sheet ✅');

      setDate(new Date());
      setAmount('');
      setRemarks('');
      setPaidBy('');
      setCost('');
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
            <Text style={styles.title}>📄 MRRKML</Text>
            <Text style={styles.subTitle}>General Expenditure entry</Text>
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

            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter amount"
              placeholderTextColor="rgba(17,24,39,0.45)"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              blurOnSubmit={false}
            />

            <Text style={styles.label}>Remarks</Text>
            <TextInput
              style={styles.input}
              placeholder="Remarks"
              placeholderTextColor="rgba(17,24,39,0.45)"
              value={remarks}
              onChangeText={setRemarks}
              blurOnSubmit={false}
            />

            <Text style={styles.label}>Paid By</Text>
            <TextInput
              style={styles.input}
              placeholder="Paid by"
              placeholderTextColor="rgba(17,24,39,0.45)"
              value={paidBy}
              onChangeText={setPaidBy}
              blurOnSubmit={false}
            />

            <Text style={styles.label}>Cost of Expenditure</Text>
            <TextInput
              style={styles.input}
              placeholder="Cost"
              placeholderTextColor="rgba(17,24,39,0.45)"
              value={cost}
              onChangeText={setCost}
              blurOnSubmit={false}
            />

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
            Saves to <Text style={{ fontWeight: '900' }}>GENERAL_EXPENDITURE → MRRKML</Text>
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
