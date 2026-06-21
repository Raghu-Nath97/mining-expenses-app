import React, { useEffect, useMemo, useState } from 'react';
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
import { getMembersReport } from '../../services/appsScriptApi';

function toNumberStringAllowNegative(v: string) {
  const cleaned = (v || '').toString().replace(/,/g, '').trim();
  if (cleaned === '' || cleaned === '-' || cleaned === '+') return '';
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return '';
  return n.toFixed(2);
}

function formatINR(n: number) {
  const abs = Math.abs(n);
  return `₹ ${abs.toLocaleString('en-IN')}`;
}

function valueColor(n: number) {
  if (n < 0) return '#dc2626';
  if (n > 0) return '#16a34a';
  return colors.textLight;
}

export default function MembersForm() {
  const [tab, setTab] = useState<'ENTRY' | 'SUMMARY'>('ENTRY');

  // ---------- ENTRY ----------
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [m1, setM1] = useState('');
  const [m2, setM2] = useState('');
  const [m3, setM3] = useState('');
  const [m4, setM4] = useState('');
  const [m5, setM5] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const formattedDate = date.toISOString().split('T')[0];

    const payload = {
      date: formattedDate,
      m1: m1 ? toNumberStringAllowNegative(m1) : '',
      m2: m2 ? toNumberStringAllowNegative(m2) : '',
      m3: m3 ? toNumberStringAllowNegative(m3) : '',
      m4: m4 ? toNumberStringAllowNegative(m4) : '',
      m5: m5 ? toNumberStringAllowNegative(m5) : '',
    };

    const hasAny =
      payload.m1 !== '' || payload.m2 !== '' || payload.m3 !== '' || payload.m4 !== '' || payload.m5 !== '';
    if (!hasAny) {
      alert('Enter at least one value for M1–M5 (can be positive or negative).');
      return;
    }

    try {
      setSubmitting(true);

      const result = await appendToSheet('GENERAL_EXPENDITURE', 'MEMBERS', payload);

      if (!result.ok) {
        alert(`Failed to submit: ${result.error || 'Unknown error'}`);
        return;
      }

      alert('Saved to Google Sheet ✅');

      setDate(new Date());
      setM1('');
      setM2('');
      setM3('');
      setM4('');
      setM5('');

      // After submit, refresh summary in background
      fetchSummary();
    } catch (e: any) {
      alert(`Failed: ${e?.message || String(e)}`);
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- SUMMARY ----------
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [months, setMonths] = useState<string[]>([]);
  const [members, setMembers] = useState<string[]>(['M1', 'M2', 'M3', 'M4', 'M5']);
  const [monthRows, setMonthRows] = useState<any[]>([]);
  const [allTime, setAllTime] = useState<Record<string, number>>({});

  const fetchSummary = async () => {
    setLoadingSummary(true);
    setSummaryError(null);
    try {
      const r = await getMembersReport();
      if (!r.ok) {
        setSummaryError(r.error || 'Could not load members summary');
        setMonths([]);
        setMonthRows([]);
        setAllTime({});
        return;
      }
      setMonths(r.months || []);
      setMembers(r.members || ['M1', 'M2', 'M3', 'M4', 'M5']);
      setMonthRows(r.monthRows || []);
      setAllTime(r.allTime || {});
    } catch (e: any) {
      setSummaryError(String(e?.message || e));
    } finally {
      setLoadingSummary(false);
    }
  };

  // Load once initially
  useEffect(() => {
    fetchSummary();
  }, []);

  const totalsRow = useMemo(() => {
    // bottom row totals per member (no grand total)
    const obj: Record<string, number> = {};
    members.forEach((k) => (obj[k] = Number(allTime?.[k] || 0)));
    return obj;
  }, [allTime, members]);

  // ---------- UI ----------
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
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>👥 Members</Text>
            <Text style={styles.subTitle}>Entry + Auto Summary (M1–M5)</Text>
          </View>

          {/* Tabs */}
          <View style={styles.tabsWrap}>
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'ENTRY' && styles.tabActive]}
              onPress={() => setTab('ENTRY')}
              activeOpacity={0.9}
            >
              <Text style={[styles.tabTxt, tab === 'ENTRY' && styles.tabTxtActive]}>Entry</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, tab === 'SUMMARY' && styles.tabActive]}
              onPress={() => setTab('SUMMARY')}
              activeOpacity={0.9}
            >
              <Text style={[styles.tabTxt, tab === 'SUMMARY' && styles.tabTxtActive]}>Summary</Text>
            </TouchableOpacity>
          </View>

          {/* ---------- ENTRY TAB ---------- */}
          {tab === 'ENTRY' && (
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

              <Text style={styles.helper}>
                Tip: Use negative like <Text style={{ fontWeight: '900' }}>-200000</Text> if money is taken back.
              </Text>

              <View style={styles.gridRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>M1</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter"
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    keyboardType="numeric"
                    value={m1}
                    onChangeText={setM1}
                    blurOnSubmit={false}
                  />
                </View>

                <View style={{ width: 12 }} />

                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>M2</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter"
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    keyboardType="numeric"
                    value={m2}
                    onChangeText={setM2}
                    blurOnSubmit={false}
                  />
                </View>
              </View>

              <View style={styles.gridRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>M3</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter"
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    keyboardType="numeric"
                    value={m3}
                    onChangeText={setM3}
                    blurOnSubmit={false}
                  />
                </View>

                <View style={{ width: 12 }} />

                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>M4</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter"
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    keyboardType="numeric"
                    value={m4}
                    onChangeText={setM4}
                    blurOnSubmit={false}
                  />
                </View>
              </View>

              <Text style={styles.label}>M5</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter"
                placeholderTextColor="rgba(17,24,39,0.45)"
                keyboardType="numeric"
                value={m5}
                onChangeText={setM5}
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

              <Text style={styles.footerHint}>
                Saves to <Text style={{ fontWeight: '900' }}>GENERAL_EXPENDITURE → MEMBERS</Text>
              </Text>
            </View>
          )}

          {/* ---------- SUMMARY TAB ---------- */}
          {tab === 'SUMMARY' && (
            <View style={styles.card}>
              <View style={styles.summaryHeaderRow}>
                <Text style={styles.summaryTitle}>📊 Month-wise Summary</Text>
                <TouchableOpacity style={styles.refreshBtn} onPress={fetchSummary} activeOpacity={0.9}>
                  <Text style={styles.refreshTxt}>{loadingSummary ? '...' : 'Refresh'}</Text>
                </TouchableOpacity>
              </View>

              {loadingSummary && (
                <View style={{ marginTop: 10, alignItems: 'center' }}>
                  <ActivityIndicator />
                  <Text style={{ marginTop: 8, color: colors.textLight, fontWeight: '700' }}>Loading summary...</Text>
                </View>
              )}

              {summaryError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorTitle}>Could not load</Text>
                  <Text style={styles.errorText}>{summaryError}</Text>
                </View>
              )}

              {!loadingSummary && !summaryError && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View>
                    {/* Table Header */}
                    <View style={[styles.tableRow, styles.tableHeader]}>
                      <Text style={[styles.cellMonth, styles.headTxt]}>MONTH</Text>
                      {members.map((k) => (
                        <Text key={k} style={[styles.cell, styles.headTxt]}>{k}</Text>
                      ))}
                    </View>

                    {/* Month Rows */}
                    {months.length === 0 ? (
                      <View style={styles.emptyBox}>
                        <Text style={styles.emptyTitle}>No data yet</Text>
                        <Text style={styles.emptyText}>Tag M1..M5 in SVI/BANK or add entries in MEMBERS.</Text>
                      </View>
                    ) : (
                      months.map((m) => {
                        const row = monthRows.find((x) => x.month === m) || { month: m };
                        return (
                          <View key={m} style={styles.tableRow}>
                            <Text style={styles.cellMonth}>{m}</Text>
                            {members.map((k) => {
                              const v = Number(row[k] || 0);
                              return (
                                <Text key={k} style={[styles.cell, { color: valueColor(v) }]}>
                                  {v < 0 ? `- ${formatINR(v)}` : formatINR(v)}
                                </Text>
                              );
                            })}
                          </View>
                        );
                      })
                    )}

                    {/* Footer Totals (per member totals across all months) */}
                    {months.length > 0 && (
                      <View style={[styles.tableRow, styles.tableFooter]}>
                        <Text style={[styles.cellMonth, styles.footTxt]}>TOTAL</Text>
                        {members.map((k) => {
                          const v = Number(totalsRow[k] || 0);
                          return (
                            <Text key={k} style={[styles.cell, styles.footTxt, { color: valueColor(v) }]}>
                              {v < 0 ? `- ${formatINR(v)}` : formatINR(v)}
                            </Text>
                          );
                        })}
                      </View>
                    )}
                  </View>
                </ScrollView>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 16 },

  header: { paddingTop: 10, paddingBottom: 10, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '900', color: colors.textDark },
  subTitle: { marginTop: 4, fontSize: 12, fontWeight: '700', color: colors.textLight, textAlign: 'center' },

  tabsWrap: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 6,
    gap: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  tabBtn: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  tabActive: { backgroundColor: '#6366f1' },
  tabTxt: { fontWeight: '900', color: colors.textDark },
  tabTxtActive: { color: '#fff' },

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
  helper: { marginTop: 8, marginBottom: 4, color: colors.textLight, fontWeight: '700', fontSize: 12 },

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

  gridRow: { flexDirection: 'row', alignItems: 'flex-start' },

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

  summaryHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryTitle: { fontSize: 16, fontWeight: '900', color: colors.textDark },
  refreshBtn: { backgroundColor: '#60a5fa', borderRadius: 14, paddingHorizontal: 14, height: 40, alignItems: 'center', justifyContent: 'center' },
  refreshTxt: { color: '#fff', fontWeight: '900' },

  tableRow: { flexDirection: 'row', alignItems: 'center' },
  tableHeader: { backgroundColor: '#f1f5f9', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 10, marginTop: 12 },
  tableFooter: { backgroundColor: '#f8fafc', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 10, marginTop: 10 },

  cellMonth: { width: 90, fontWeight: '900', color: colors.textDark },
  cell: { width: 110, textAlign: 'right', fontWeight: '900', color: colors.textDark },

  headTxt: { color: '#111827' },
  footTxt: { color: '#111827' },

  errorBox: { marginTop: 12, backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  errorTitle: { fontSize: 14, fontWeight: '900', color: colors.textDark, marginBottom: 6 },
  errorText: { fontWeight: '700', color: colors.textLight },

  emptyBox: { marginTop: 12, padding: 14 },
  emptyTitle: { fontSize: 14, fontWeight: '900', color: colors.textDark, marginBottom: 6 },
  emptyText: { fontWeight: '700', color: colors.textLight },
});
