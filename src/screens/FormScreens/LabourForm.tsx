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
import colors from '../../constants/colors';
import { appendToSheet } from '../../services/appsScriptApi';

function toNumberString(v: string) {
  const n = parseFloat((v || '').toString().replace(/,/g, ''));
  if (!Number.isFinite(n)) return '';
  return n.toFixed(2);
}

export default function LabourForm() {
  const [month, setMonth] = useState('');
  const [tons, setTons] = useState('');
  const [costPerTon, setCostPerTon] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [advance, setAdvance] = useState('');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = parseFloat(tons);
    const c = parseFloat(costPerTon);
    if (!isNaN(t) && !isNaN(c)) setTotalCost((t * c).toFixed(2));
    else setTotalCost('');
  }, [tons, costPerTon]);

  const handleSubmit = async () => {
    if (!month || !tons || !costPerTon || !advance) {
      alert('Please fill all fields');
      return;
    }

    const payload = {
      month: month.trim(),
      tons: toNumberString(tons),
      costPerTon: toNumberString(costPerTon),
      totalCost: totalCost || '',
      advance: toNumberString(advance),
    };

    try {
      setSubmitting(true);

      const result = await appendToSheet('GENERAL_EXPENDITURE', 'LABOUR', payload);

      if (!result.ok) {
        alert(`Failed to submit: ${result.error || 'Unknown error'}`);
        return;
      }

      alert('Saved to Google Sheet ✅');

      setMonth('');
      setTons('');
      setCostPerTon('');
      setTotalCost('');
      setAdvance('');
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
            <Text style={styles.title}>🧑‍🏭 Labour</Text>
            <Text style={styles.subTitle}>Auto total = Tons × Cost/Ton</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Month</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Jan-2026"
              placeholderTextColor="rgba(17,24,39,0.45)"
              value={month}
              onChangeText={setMonth}
              blurOnSubmit={false}
            />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Number of Tons</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={tons}
                  onChangeText={setTons}
                  blurOnSubmit={false}
                />
              </View>

              <View style={{ width: 12 }} />

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Cost per Ton</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={costPerTon}
                  onChangeText={setCostPerTon}
                  blurOnSubmit={false}
                />
              </View>
            </View>

            <Text style={styles.label}>Total Cost (auto)</Text>
            <TextInput style={[styles.input, styles.readOnly]} value={totalCost} editable={false} />

            <Text style={styles.label}>Advance Given</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              placeholderTextColor="rgba(17,24,39,0.45)"
              keyboardType="numeric"
              value={advance}
              onChangeText={setAdvance}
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
            Saves to <Text style={{ fontWeight: '900' }}>GENERAL_EXPENDITURE → LABOUR</Text>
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
