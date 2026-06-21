import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import colors from '../constants/colors';
import { appendToSheet } from '../services/appsScriptApi';

import SelectField from '../components/SelectField';

function toNumberString(v: string) {
  const n = parseFloat((v || '').toString().replace(/,/g, ''));
  if (!Number.isFinite(n)) return '';
  return n.toFixed(2);
}

const BUYERS = [
  'AASILICATES',
  'TERRANOVA',
  'ILAGloBal',
  'RISHI MINERALS',
  'MAHARSHI MELTCHEMS',
  'HERRADINATH MINERALS',
  'BASHA',
  'JAYA PRAKASH',
  'SATEESH- RK MINES',
  'VARAHI, KADIRI',
  'SHAREEF',
  'AA ROCKS',
  'CHETTINADU',
  'PHOTON',
  'AKSHAYA KADTAL',
  'Srikara',
  'SIFT QUARTZ',
  'Vinayaka',
  'JJ SILICATES',
  'AR SOLUTIONS',
  'JAI BALAJI',
  'TRAMIN',
  'SHAJI',
  'Chandra Babu minerals',
  'KMN Industries',
  'SVIMDL',
];

export default function OBLPaymentScreen({ navigation }: any) {
  const [date, setDate] = useState(new Date());
  const [showDate, setShowDate] = useState(false);

  const [paidBy, setPaidBy] = useState<string>('');
  const [amount, setAmount] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!paidBy) return alert('Buyer (Paid By) is required');
    if (!amount.trim()) return alert('Amount is required');

    const payload = {
      date: date.toISOString().split('T')[0],
      paidBy,
      amount: toNumberString(amount),
    };

    try {
      setSubmitting(true);

      const result = await appendToSheet('PODISPATCH', 'OBL_PAYMENTS', payload);

      if (!result.ok) {
        alert(result.error || 'Submit failed');
        return;
      }

      alert('Payment saved ✅ (OBL_PAYMENTS)');

      setDate(new Date());
      setPaidBy('');
      setAmount('');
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
          {/* Top Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
              <Text style={styles.backText}>←</Text>
            </TouchableOpacity>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.topTitle}>💳 OBL Payments</Text>
              <Text style={styles.subTitle}>Buyer-wise payment entry (updates OBL-ABT)</Text>
            </View>

            <View style={{ width: 44 }} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment Details</Text>

            <Text style={styles.label}>Date</Text>
            <TouchableOpacity style={styles.datePill} onPress={() => setShowDate(true)} activeOpacity={0.9}>
              <Text style={styles.datePillTxt}>{date.toISOString().split('T')[0]}</Text>
              <Text style={styles.datePillIcon}>📅</Text>
            </TouchableOpacity>

            {showDate && (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_, d) => {
                  setShowDate(false);
                  if (d) setDate(d);
                }}
              />
            )}

            <Text style={styles.label}>Paid By (Buyer)</Text>

            {/* ✅ UPDATED DROPDOWN ONLY */}
            <SelectField
              label="Paid By (Buyer)"
              hideLabel
              value={paidBy}
              onChange={setPaidBy}
              options={BUYERS}
              placeholder="Select buyer..."
              searchEnabled
            />

            <Text style={styles.label}>Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 50000"
              placeholderTextColor="rgba(17,24,39,0.45)"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              blurOnSubmit={false}
            />

            {submitting ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator />
                <Text style={styles.loadingText}>Submitting...</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.9}>
                <Text style={styles.submitTxt}>✅ Save Payment</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.note}>
              Saves to <Text style={{ fontWeight: '900' }}>PODISPATCH → OBL_PAYMENTS</Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 16 },

  topBar: {
    paddingTop: 8,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 18, fontWeight: '900', color: colors.textDark },
  topTitle: { fontSize: 20, fontWeight: '900', color: colors.textDark },
  subTitle: { marginTop: 2, fontSize: 12, fontWeight: '700', color: colors.textLight, textAlign: 'center' },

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
  cardTitle: { fontSize: 16, fontWeight: '900', color: colors.textDark, marginBottom: 10 },

  label: { marginTop: 10, marginBottom: 6, fontSize: 13, fontWeight: '900', color: colors.textLight },

  datePill: {
    borderColor: '#e5e7eb',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePillTxt: { fontSize: 15, color: colors.textDark, fontWeight: '800' },
  datePillIcon: { fontSize: 16 },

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

  note: { marginTop: 10, textAlign: 'center', color: colors.textLight, fontWeight: '700' },
});
