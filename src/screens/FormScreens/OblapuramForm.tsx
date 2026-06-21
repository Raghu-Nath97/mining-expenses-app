import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import colors from '../../constants/colors';
import { AppStackParamList } from '../../navigation/StackNavigator';
import { appendToSheet, createOblPending } from '../../services/appsScriptApi';

import SelectField from "../../components/SelectField";

type Props = NativeStackScreenProps<AppStackParamList, 'OblapuramForm'>;

function toNumber(v: string) {
  const n = parseFloat((v || '').toString().replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function fmt(n: number) {
  if (!Number.isFinite(n)) return '';
  return n === 0 ? '' : n.toFixed(2);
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

const PERMIT_OPTIONS = ['MDL', 'MINE'] as const;

/* ✅ IMPORTANT: These must be OUTSIDE the screen component */
const Field = React.memo(
  ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  )
);

const DatePill = React.memo(({ value, onPress }: { value: string; onPress: () => void }) => (
  <TouchableOpacity style={styles.datePill} onPress={onPress} activeOpacity={0.9}>
    <Text style={styles.datePillTxt}>{value}</Text>
    <Text style={styles.datePillIcon}>📅</Text>
  </TouchableOpacity>
));

const ReadOnlyBox = React.memo(({ value }: { value: string }) => (
  <View style={[styles.input, styles.readOnly]}>
    <Text style={styles.readOnlyTxt}>{value || '--'}</Text>
  </View>
));

export default function OblapuramForm({ navigation }: Props) {
  const scrollRef = useRef<ScrollView>(null);

  // ✅ Dirty flag + popup guard (prevents double popup)
  const [isDirty, setIsDirty] = useState(false);
  const isPromptingRef = useRef(false);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (!isDirty) return;

      if (isPromptingRef.current) return;
      isPromptingRef.current = true;

      e.preventDefault();

      Alert.alert(
        'Leave without saving?',
        'You have unsaved changes. Do you really want to leave?',
        [
          {
            text: 'No',
            style: 'cancel',
            onPress: () => {
              isPromptingRef.current = false;
            },
          },
          {
            text: 'Yes',
            style: 'destructive',
            onPress: () => {
              isPromptingRef.current = false;
              setIsDirty(false);
              navigation.dispatch(e.data.action);
            },
          },
        ]
      );
    });

    return unsubscribe;
  }, [navigation, isDirty]);

  const [stationeryNumber, setStationeryNumber] = useState('');
  const [taxInvoiceNumber, setTaxInvoiceNumber] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');

  const [date, setDate] = useState(new Date());
  const [showDate, setShowDate] = useState(false);

  const [transitPermitTon, setTransitPermitTon] = useState('');
  const [dispatchQtyTon, setDispatchQtyTon] = useState('');
  const [costPerTon, setCostPerTon] = useState('');
  const [advanceTransport, setAdvanceTransport] = useState('');

  const [toWhom, setToWhom] = useState<string>('');
  const [permitGenerated, setPermitGenerated] = useState<string>(''); // MDL / MINE

  const totalCost = useMemo(() => {
    const qty = toNumber(dispatchQtyTon);
    const cpt = toNumber(costPerTon);
    return qty * cpt;
  }, [dispatchQtyTon, costPerTon]);

  const igst = useMemo(() => totalCost * 0.05, [totalCost]);

  const netBalance = useMemo(() => {
    const adv = toNumber(advanceTransport);
    return totalCost + igst - adv;
  }, [totalCost, igst, advanceTransport]);

  const scrollToField = (y: number) => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 110), animated: true });
    });
  };

  // ✅ PENDING SAVE (only 4 required fields)
  const handleSavePending = async () => {
    if (!stationeryNumber.trim()) return alert('Stationery Number is required (Pending)');
    if (!taxInvoiceNumber.trim()) return alert('Tax Invoice Number is required (Pending)');
    if (!vehicleNumber.trim()) return alert('Vehicle Number is required (Pending)');

    const data = {
      date: date.toISOString().split('T')[0],
      stationeryNumber: stationeryNumber.trim(),
      taxInvoiceNumber: taxInvoiceNumber.trim(),
      vehicleNumber: vehicleNumber.trim(),

      transitPermitTon,
      dispatchQtyTon,
      costPerTon,
      advanceTransport,
      toWhom,
      permitGenerated,
    };

    const r = await createOblPending(data);
    if (!r.ok) {
      alert(r.error || 'Pending save failed');
      return;
    }

    alert(`Saved as Pending ✅\nID: ${r.pendingId}`);

    // ✅ after saving, it’s safe to leave without popup
    setIsDirty(false);

    navigation.navigate('OBLPendingList');
  };

  // ✅ FINAL SUBMIT (all required)
  const handleSubmitFinal = async () => {
    if (!stationeryNumber.trim()) return alert('Stationery Number is required');
    if (!taxInvoiceNumber.trim()) return alert('Tax Invoice Number is required');
    if (!vehicleNumber.trim()) return alert('Vehicle Number is required');

    if (!transitPermitTon) return alert('Transit Permit (Ton) is required');
    if (!dispatchQtyTon) return alert('Dispatch Quantity (Ton) is required');
    if (!costPerTon) return alert('Cost Per Ton is required');
    if (!toWhom) return alert('To Whom is required');
    if (!permitGenerated) return alert('Permit Generated (MDL / MINE) is required');

    const data = {
      stationeryNumber: stationeryNumber.trim(),
      taxInvoiceNumber: taxInvoiceNumber.trim(),
      vehicleNumber: vehicleNumber.trim(),
      date: date.toISOString().split('T')[0],

      transitPermitTon,
      dispatchQtyTon,
      costPerTon,

      totalCost: totalCost.toFixed(2),
      igst: igst.toFixed(2),
      advanceTransport: toNumber(advanceTransport).toFixed(2),
      netBalance: netBalance.toFixed(2),

      toWhom,
      permitGenerated,
    };

    const result = await appendToSheet('PODISPATCH', 'OBLAPURAM', data);
    if (!result.ok) {
      alert(result.error || 'Submit failed');
      return;
    }

    alert('Submitted successfully!');

    setStationeryNumber('');
    setTaxInvoiceNumber('');
    setVehicleNumber('');
    setTransitPermitTon('');
    setDispatchQtyTon('');
    setCostPerTon('');
    setAdvanceTransport('');
    setToWhom('');
    setPermitGenerated('');
    setDate(new Date());

    // ✅ now safe to go back without popup
    setIsDirty(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <View style={styles.root}>
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
              <Text style={styles.backText}>←</Text>
            </TouchableOpacity>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.topTitle}>🏗️ Oblapuram</Text>
              <Text style={styles.subTitle}>Please Fill</Text>
            </View>

            <View style={{ width: 44 }} />
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.container}
            contentContainerStyle={{ paddingBottom: 34 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          >
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Invoice & Dispatch Details</Text>

              <Field label="Stationery Number" hint="Required">
                <TextInput
                  style={styles.input}
                  placeholder="Enter Stationery Number"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  value={stationeryNumber}
                  onChangeText={(v) => {
                    setStationeryNumber(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(0)}
                />
              </Field>

              <Field label="Tax Invoice Number" hint="Required">
                <TextInput
                  style={styles.input}
                  placeholder="Enter Tax Invoice Number"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  value={taxInvoiceNumber}
                  onChangeText={(v) => {
                    setTaxInvoiceNumber(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(70)}
                />
              </Field>

              <Field label="Vehicle Number" hint="Required">
                <TextInput
                  style={styles.input}
                  placeholder="Enter Vehicle Number"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  value={vehicleNumber}
                  onChangeText={(v) => {
                    setVehicleNumber(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(140)}
                />
              </Field>

              <Field label="Date" hint="Required">
                <DatePill value={date.toISOString().split('T')[0]} onPress={() => setShowDate(true)} />
                {showDate && (
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'inline' : 'default'}
                    onChange={(_, d) => {
                      setShowDate(false);
                      if (d) {
                        setDate(d);
                        setIsDirty(true);
                      }
                    }}
                  />
                )}
              </Field>

              <Field label="Transit Permit (Ton)" hint="Optional">
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 40"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={transitPermitTon}
                  onChangeText={(v) => {
                    setTransitPermitTon(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(320)}
                />
              </Field>

              <Field label="Dispatch Quantity (Ton)" hint="Optional">
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 38.5"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={dispatchQtyTon}
                  onChangeText={(v) => {
                    setDispatchQtyTon(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(400)}
                />
              </Field>

              <Field label="Cost Per Ton" hint="Optional">
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 1400"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={costPerTon}
                  onChangeText={(v) => {
                    setCostPerTon(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(480)}
                />
              </Field>

              <View style={styles.splitRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Total Cost</Text>
                  <ReadOnlyBox value={fmt(totalCost)} />
                  <Text style={styles.micro}>Auto = Dispatch Qty × Cost/Ton</Text>
                </View>

                <View style={{ width: 12 }} />

                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>IGST (5%)</Text>
                  <ReadOnlyBox value={fmt(igst)} />
                  <Text style={styles.micro}>Auto calculated</Text>
                </View>
              </View>

              <Field label="Advance for Transportation (₹)">
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 5000"
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  keyboardType="numeric"
                  value={advanceTransport}
                  onChangeText={(v) => {
                    setAdvanceTransport(v);
                    setIsDirty(true);
                  }}
                  blurOnSubmit={false}
                  onFocus={() => scrollToField(650)}
                />
              </Field>

              <View style={styles.balanceCard}>
                <Text style={styles.balanceLabel}>Net Balance</Text>
                <Text style={styles.balanceValue}>{fmt(netBalance) || '--'}</Text>
                <Text style={styles.balanceHint}>Auto = Total + IGST − Advance</Text>
              </View>

              <Field label="To Whom" hint="Optional">
                <SelectField
                  label="To Whom"
                  hideLabel
                  value={toWhom}
                  onChange={(v) => {
                    setToWhom(v);
                    setIsDirty(true);
                  }}
                  options={BUYERS}
                  placeholder="Select buyer..."
                  searchEnabled
                />
              </Field>

              <Field label="Permit Generated" hint="Optional">
                <SelectField
                  label="Permit Generated"
                  hideLabel
                  value={permitGenerated}
                  onChange={(v) => {
                    setPermitGenerated(v);
                    setIsDirty(true);
                  }}
                  options={[...PERMIT_OPTIONS]}
                  placeholder="Select..."
                  searchEnabled={false}
                />
              </Field>
            </View>

            <View style={styles.submitWrap}>
              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: '#111827' }]}
                onPress={handleSavePending}
                activeOpacity={0.9}
              >
                <Text style={styles.submitTxt}>🕒 Save as Pending</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitBtn, { marginTop: 10 }]}
                onPress={handleSubmitFinal}
                activeOpacity={0.9}
              >
                <Text style={styles.submitTxt}>✅ Submit Final to OBLAPURAM</Text>
              </TouchableOpacity>

              <Text style={styles.submitNote}>
                Pending saves to <Text style={{ fontWeight: '900' }}>OBL_PENDING</Text> • Final saves to{' '}
                <Text style={{ fontWeight: '900' }}>OBLAPURAM</Text>
              </Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  root: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 16 },

  topBar: {
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  backText: { fontSize: 18, fontWeight: '900', color: colors.textDark },
  topTitle: { fontSize: 20, fontWeight: '900', color: colors.textDark },
  subTitle: { fontSize: 12, color: colors.textDim, textAlign: 'center', marginTop: 2, fontWeight: '700' },

  card: {
    marginTop: 10,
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
  cardTitle: { fontSize: 16, fontWeight: '900', color: colors.textDark, marginBottom: 12 },

  field: { marginBottom: 12 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '900', color: colors.textLight },
  hint: { fontSize: 11, fontWeight: '900', color: '#6366f1' },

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
  readOnlyTxt: { fontSize: 16, fontWeight: '900', color: colors.textDark },

  micro: { marginTop: 6, fontSize: 11, color: colors.textDim, fontWeight: '700' },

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

  pickerWrap: {
    backgroundColor: '#fff',
    borderColor: '#e5e7eb',
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },

  splitRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 6, marginBottom: 6 },

  balanceCard: {
    marginTop: 6,
    borderRadius: 18,
    padding: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.06)',
  },
  balanceLabel: { color: colors.textLight, fontWeight: '900', fontSize: 12 },
  balanceValue: { marginTop: 6, fontSize: 22, fontWeight: '900', color: colors.textDark },
  balanceHint: { marginTop: 6, fontSize: 11, fontWeight: '700', color: colors.textDim },

  submitWrap: { marginTop: 14, paddingHorizontal: 4, paddingBottom: 10 },
  submitBtn: {
    height: 54,
    borderRadius: 18,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 4,
  },
  submitTxt: { color: '#fff', fontWeight: '900', fontSize: 16 },
  submitNote: { marginTop: 10, textAlign: 'center', color: colors.textLight, fontWeight: '700' },
});
