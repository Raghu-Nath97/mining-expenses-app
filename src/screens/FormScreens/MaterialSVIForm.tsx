import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
  ActivityIndicator,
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

export default function MaterialSVIForm() {
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [serialNumber, setSerialNumber] = useState('');
  const [stationeryNumber, setStationeryNumber] = useState('');
  const [taxInvoiceNumber, setTaxInvoiceNumber] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [transitPermit, setTransitPermit] = useState('');
  const [dispatchQuantity, setDispatchQuantity] = useState('');
  const [dieselAdvance, setDieselAdvance] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [toWhom, setToWhom] = useState('');
  const [permitGenerated, setPermitGenerated] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (
      !serialNumber ||
      !stationeryNumber ||
      !taxInvoiceNumber ||
      !vehicleNumber ||
      !transitPermit ||
      !dispatchQuantity ||
      !dieselAdvance ||
      !invoiceAmount ||
      !toWhom ||
      !permitGenerated
    ) {
      alert('Please fill all fields');
      return;
    }

    const formattedDate = date.toISOString().split('T')[0];

    const payload = {
      serialNumber: serialNumber.trim(),
      stationeryNumber: stationeryNumber.trim(),
      taxInvoiceNumber: taxInvoiceNumber.trim(),
      vehicleNumber: vehicleNumber.trim(),
      date: formattedDate,
      transitPermit: toNumberString(transitPermit),
      dispatchQuantity: toNumberString(dispatchQuantity),
      dieselAdvance: toNumberString(dieselAdvance),
      invoiceAmount: toNumberString(invoiceAmount),
      toWhom: toWhom.trim(),
      permitGenerated: permitGenerated.trim(),
    };

    try {
      setSubmitting(true);

      const result = await appendToSheet('MATERIAL_DISPATCH', 'MATERIAL_SVI', payload);

      if (!result.ok) {
        alert(`Failed to submit: ${result.error || 'Unknown error'}`);
        return;
      }

      alert('Saved to Google Sheet ✅');

      setDate(new Date());
      setSerialNumber('');
      setStationeryNumber('');
      setTaxInvoiceNumber('');
      setVehicleNumber('');
      setTransitPermit('');
      setDispatchQuantity('');
      setDieselAdvance('');
      setInvoiceAmount('');
      setToWhom('');
      setPermitGenerated('');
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
            <Text style={styles.title}>📄 Material Dispatch – SVI</Text>
            <Text style={styles.subTitle}>Please enter details</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Serial Number</Text>
            <TextInput style={styles.input} placeholder="Serial Number" placeholderTextColor="rgba(17,24,39,0.45)" value={serialNumber} onChangeText={setSerialNumber} blurOnSubmit={false} />

            <Text style={styles.label}>Stationery Number</Text>
            <TextInput style={styles.input} placeholder="Stationery Number" placeholderTextColor="rgba(17,24,39,0.45)" value={stationeryNumber} onChangeText={setStationeryNumber} blurOnSubmit={false} />

            <Text style={styles.label}>Tax Invoice Number</Text>
            <TextInput style={styles.input} placeholder="Tax Invoice Number" placeholderTextColor="rgba(17,24,39,0.45)" value={taxInvoiceNumber} onChangeText={setTaxInvoiceNumber} blurOnSubmit={false} />

            <Text style={styles.label}>Vehicle Number</Text>
            <TextInput style={styles.input} placeholder="Vehicle Number" placeholderTextColor="rgba(17,24,39,0.45)" value={vehicleNumber} onChangeText={setVehicleNumber} blurOnSubmit={false} />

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

            <Text style={styles.label}>Transit Permit (Ton)</Text>
            <TextInput style={styles.input} placeholder="0" placeholderTextColor="rgba(17,24,39,0.45)" keyboardType="numeric" value={transitPermit} onChangeText={setTransitPermit} blurOnSubmit={false} />

            <Text style={styles.label}>Dispatch Quantity (Ton)</Text>
            <TextInput style={styles.input} placeholder="0" placeholderTextColor="rgba(17,24,39,0.45)" keyboardType="numeric" value={dispatchQuantity} onChangeText={setDispatchQuantity} blurOnSubmit={false} />

            <Text style={styles.label}>Diesel Advance</Text>
            <TextInput style={styles.input} placeholder="0" placeholderTextColor="rgba(17,24,39,0.45)" keyboardType="numeric" value={dieselAdvance} onChangeText={setDieselAdvance} blurOnSubmit={false} />

            <Text style={styles.label}>Invoice Amount (Rs.)</Text>
            <TextInput style={styles.input} placeholder="0" placeholderTextColor="rgba(17,24,39,0.45)" keyboardType="numeric" value={invoiceAmount} onChangeText={setInvoiceAmount} blurOnSubmit={false} />

            <Text style={styles.label}>To Whom</Text>
            <TextInput style={styles.input} placeholder="Buyer name" placeholderTextColor="rgba(17,24,39,0.45)" value={toWhom} onChangeText={setToWhom} blurOnSubmit={false} />

            <Text style={styles.label}>Permit Generated (Yes / No)</Text>
            <TextInput style={styles.input} placeholder="Yes / No" placeholderTextColor="rgba(17,24,39,0.45)" value={permitGenerated} onChangeText={setPermitGenerated} blurOnSubmit={false} />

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
            Saves to <Text style={{ fontWeight: '900' }}>MATERIAL_DISPATCH → MATERIAL_SVI</Text>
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
  title: { fontSize: 22, fontWeight: '900', color: colors.textDark, textAlign: 'center' },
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
