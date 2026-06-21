import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
  Share,
  Alert,
  Modal,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from '../constants/colors';
import type { AppStackParamList } from '../navigation/StackNavigator';

import {
  fetchOblAbtReport,
  type OblAbtBuyerRow,
  type OblAbtSummary,
  getOblapuramBuyers,
  getOblapuramExport,
} from '../services/appsScriptApi';

import DateTimePicker from '@react-native-community/datetimepicker';

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

type Props = NativeStackScreenProps<AppStackParamList, 'OBLABT'>;

type Summary = OblAbtSummary;
type BuyerRow = OblAbtBuyerRow;

const formatNumber = (n: number) => {
  if (!Number.isFinite(n)) return '--';
  return new Intl.NumberFormat('en-IN').format(n);
};

const formatINR = (n: number) => {
  if (!Number.isFinite(n)) return '--';
  return `₹ ${new Intl.NumberFormat('en-IN').format(n)}`;
};

const safeText = (s: string) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function OBLABTScreen({ navigation }: Props) {
  const [tab, setTab] = useState<'ALL_TIME' | 'MONTH_WISE'>('ALL_TIME');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [months, setMonths] = useState<string[]>([]);
  const [summaryAllTime, setSummaryAllTime] = useState<Summary | null>(null);
  const [summaryMonthWise, setSummaryMonthWise] = useState<Record<string, Summary>>({});
  const [buyersAllTime, setBuyersAllTime] = useState<BuyerRow[]>([]);
  const [buyersByMonth, setBuyersByMonth] = useState<Record<string, BuyerRow[]>>({});

  const [selectedMonth, setSelectedMonth] = useState<string>('');

  // -----------------------------
  // Export modal states
  // -----------------------------
  const [exportOpen, setExportOpen] = useState(false);

  const [buyersList, setBuyersList] = useState<string[]>([]);
  const [selectedBuyers, setSelectedBuyers] = useState<Record<string, boolean>>({});
  const [buyerSearch, setBuyerSearch] = useState('');

  const isAllSelected = Object.keys(selectedBuyers).length === 0;

  const toggleBuyer = (name: string) => {
    setSelectedBuyers((prev) => {
      const next = { ...prev };
      if (next[name]) delete next[name];
      else next[name] = true;
      return next;
    });
  };

  const clearBuyers = () => setSelectedBuyers({});

  const [fromDate, setFromDate] = useState<Date>(new Date());
  const [toDate, setToDate] = useState<Date>(new Date());
  const [showFrom, setShowFrom] = useState(false);
  const [showTo, setShowTo] = useState(false);

  const [selectedCols, setSelectedCols] = useState<Record<string, boolean>>({
    taxInvoiceNumber: true,
    date: true,
    toWhom: true,
    transitPermitTon: true,
    dispatchQtyTon: true,
    totalCost: true,
    igst: true,
    gross: true,
    paymentReceivedAmount: true,
    balance: true,
    netBalance: true,
  });

  const toggleCol = (k: string) => setSelectedCols((p) => ({ ...p, [k]: !p[k] }));

  const openExport = async () => {
    setExportOpen(true);
    try {
      const r = await getOblapuramBuyers();
      if (r && r.ok) setBuyersList(r.buyers || []);
    } catch {
      // ignore
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetchOblAbtReport();
      if (!r.ok) {
        setError(r.error || 'Could not load OBL-ABT');
        setLoading(false);
        return;
      }

      setMonths(r.months || []);
      setSummaryAllTime(r.allTime?.summary ?? null);
      setBuyersAllTime(r.allTime?.buyers ?? []);

      const sm: Record<string, Summary> = {};
      const bm: Record<string, BuyerRow[]> = {};
      Object.keys(r.monthWise || {}).forEach((m) => {
        sm[m] = r.monthWise[m].summary;
        bm[m] = r.monthWise[m].buyers;
      });

      setSummaryMonthWise(sm);
      setBuyersByMonth(bm);

      const first = r.months && r.months.length ? r.months[0] : '';
      setSelectedMonth((prev) => (prev && (r.months || []).includes(prev) ? prev : first));
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeSummary: Summary | null =
    tab === 'ALL_TIME'
      ? summaryAllTime
      : selectedMonth
      ? summaryMonthWise[selectedMonth] ?? null
      : null;

  const activeBuyers: BuyerRow[] =
    tab === 'ALL_TIME'
      ? buyersAllTime
      : selectedMonth
      ? buyersByMonth[selectedMonth] ?? []
      : [];

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeBuyers;
    return activeBuyers.filter((b) => b.buyerName.toLowerCase().includes(q));
  }, [activeBuyers, search]);

  const handleRefresh = () => load();

  const renderMetric = (label: string, value: string, highlight?: 'positive' | 'negative') => {
    return (
      <View style={styles.metricCard}>
        <Text style={styles.metricLabel}>{label}</Text>
        <Text
          style={[
            styles.metricValue,
            highlight === 'positive' && { color: '#16a34a' },
            highlight === 'negative' && { color: '#dc2626' },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    );
  };

  const netBalanceHighlight =
    activeSummary && activeSummary.netBalance < 0 ? 'negative' : 'positive';

  // -----------------------------
  // Export filtered OBLAPURAM rows -> PDF
  // -----------------------------
  const handleExport = useCallback(async () => {
    try {
      const from = fromDate.toISOString().slice(0, 10);
      const to = toDate.toISOString().slice(0, 10);

      if (from > to) {
        Alert.alert('Export', 'From date should be before To date.');
        return;
      }

      const cols = Object.keys(selectedCols).filter((k) => selectedCols[k]);
      if (cols.length === 0) {
        Alert.alert('Export', 'Select at least 1 column.');
        return;
      }

      const buyersArr = Object.keys(selectedBuyers); // empty => ALL
      const res = await getOblapuramExport({ from, to, buyers: buyersArr, cols });

      if (!res || !res.ok) {
        Alert.alert('Export failed', res?.error || 'Could not fetch export data');
        return;
      }

      const rows = res.rows || [];
      const buyersTitle = buyersArr.length ? buyersArr.join(', ') : 'ALL';
      const title = `OBL Export (${buyersTitle}) • ${from} to ${to}`;

      const colLabels: Record<string, string> = {
        taxInvoiceNumber: 'Tax Invoice',
        date: 'Date',
        toWhom: 'Buyer',
        transitPermitTon: 'Permit (Ton)',
        dispatchQtyTon: 'Supplied (Ton)',
        totalCost: 'Total',
        igst: 'GST',
        gross: 'Gross',
        paymentReceivedAmount: 'Received',
        balance: 'Balance',
        netBalance: 'Net',
      };

      const th = cols.map((c) => `<th>${safeText(colLabels[c] || c)}</th>`).join('');

      const cell = (key: string, v: any) => {
        if (
          key === 'totalCost' ||
          key === 'igst' ||
          key === 'gross' ||
          key === 'paymentReceivedAmount' ||
          key === 'balance' ||
          key === 'netBalance'
        ) {
          const n = Number(v);
          return Number.isFinite(n) ? safeText(formatINR(n)) : safeText(String(v ?? ''));
        }
        if (key === 'transitPermitTon' || key === 'dispatchQtyTon') {
          const n = Number(v);
          return Number.isFinite(n) ? safeText(formatNumber(n)) : safeText(String(v ?? ''));
        }
        return safeText(String(v ?? ''));
      };

      const tr = rows
        .map((r: any) => {
          const tds = cols.map((c) => `<td>${cell(c, r[c])}</td>`).join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');

      const html = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            body { font-family: -apple-system, Segoe UI, Roboto, Arial; padding: 18px; color: #111827; }
            h1 { margin: 0 0 6px 0; font-size: 18px; }
            .sub { margin: 0 0 14px 0; color: #6b7280; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; font-size: 11px; text-align: left; }
            th { background: #f9fafb; }
          </style>
        </head>
        <body>
          <h1>${safeText(title)}</h1>
          <p class="sub">Rows: ${rows.length}</p>

          <table>
            <thead><tr>${th}</tr></thead>
            <tbody>
              ${tr || `<tr><td colspan="${cols.length}">No rows for selected filter.</td></tr>`}
            </tbody>
          </table>
        </body>
      </html>`;

      const { uri } = await Print.printToFileAsync({ html });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Export OBL PDF',
          UTI: 'com.adobe.pdf',
        });
      } else {
        await Share.share({ message: uri });
      }

      setExportOpen(false);
    } catch (e: any) {
      Alert.alert('Export failed', String(e?.message || e));
    }
  }, [fromDate, toDate, selectedCols, selectedBuyers]);

  const visibleBuyers = useMemo(() => {
    const q = buyerSearch.trim().toLowerCase();
    if (!q) return buyersList;
    return buyersList.filter((b) => b.toLowerCase().includes(q));
  }, [buyersList, buyerSearch]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.root}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.9}
          >
            <Text style={styles.backTxt}>←</Text>
          </TouchableOpacity>

          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={styles.headerTitle}>📌 OBL-ABT</Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Buyer summary & monthwise production (from OBLAPURAM)
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.smallBtn} onPress={openExport} activeOpacity={0.9}>
              <Text style={styles.smallBtnTxt}>Export</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.refreshBtn} onPress={handleRefresh} activeOpacity={0.9}>
              <Text style={styles.refreshTxt}>{loading ? '...' : 'Refresh'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabsWrap}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'ALL_TIME' && styles.tabBtnActive]}
            onPress={() => setTab('ALL_TIME')}
            activeOpacity={0.9}
          >
            <Text style={[styles.tabTxt, tab === 'ALL_TIME' && styles.tabTxtActive]}>All Time</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, tab === 'MONTH_WISE' && styles.tabBtnActive]}
            onPress={() => setTab('MONTH_WISE')}
            activeOpacity={0.9}
          >
            <Text style={[styles.tabTxt, tab === 'MONTH_WISE' && styles.tabTxtActive]}>Month Wise</Text>
          </TouchableOpacity>
        </View>

        {/* Month selector */}
        {tab === 'MONTH_WISE' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.monthRow}
            contentContainerStyle={{ paddingRight: 16 }}
          >
            {months.map((m) => {
              const active = m === selectedMonth;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.monthPill, active && styles.monthPillActive]}
                  onPress={() => setSelectedMonth(m)}
                  activeOpacity={0.9}
                >
                  <Text style={[styles.monthTxt, active && styles.monthTxtActive]} numberOfLines={1}>
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Search */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔎</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search buyer..."
              placeholderTextColor={'rgba(17,24,39,0.45)'}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.85} style={styles.clearBtn}>
                <Text style={styles.clearTxt}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.searchHint}>
            Showing <Text style={{ fontWeight: '900', color: colors.textDark }}>{filteredBuyers.length}</Text> buyers
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 34 }} showsVerticalScrollIndicator={false}>
          {/* Loading / Error */}
          {loading && (
            <View style={{ marginTop: 16, alignItems: 'center' }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: colors.textLight, fontWeight: '700' }}>
                Loading OBL-ABT data...
              </Text>
            </View>
          )}

          {error && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Could not load OBL-ABT</Text>
              <Text style={styles.emptyText}>{error}</Text>
            </View>
          )}

          {/* Summary card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <Text style={styles.summaryTitle}>
                {tab === 'ALL_TIME' ? 'All-time Summary' : `${selectedMonth || 'Month'} Summary`}
              </Text>

              <View
                style={[
                  styles.netPill,
                  activeSummary && activeSummary.netBalance < 0 ? styles.netPillNeg : styles.netPillPos,
                ]}
              >
                <Text
                  style={[
                    styles.netPillTxt,
                    activeSummary && activeSummary.netBalance < 0
                      ? { color: '#991b1b' }
                      : { color: '#166534' },
                  ]}
                  numberOfLines={1}
                >
                  {activeSummary ? formatINR(activeSummary.netBalance) : '--'}
                </Text>
              </View>
            </View>

            <View style={styles.metricsGrid}>
              {renderMetric('Trips', activeSummary ? formatNumber(activeSummary.trips) : '--')}
              {renderMetric('Supplied (Ton)', activeSummary ? formatNumber(activeSummary.suppliedTon) : '--')}
              {renderMetric('Permits (Ton)', activeSummary ? formatNumber(activeSummary.permitsTon) : '--')}
              {renderMetric('Gross Total', activeSummary ? formatINR(activeSummary.grossTotal) : '--')}
              {renderMetric('Received', activeSummary ? formatINR(activeSummary.received) : '--')}
              {renderMetric(
                'Net Balance',
                activeSummary ? formatINR(activeSummary.netBalance) : '--',
                activeSummary ? netBalanceHighlight : undefined
              )}
            </View>
          </View>

          {/* Buyers list */}
          {filteredBuyers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No buyer data</Text>
              <Text style={styles.emptyText}>
                Add entries in OBLAPURAM and refresh. Buyers will appear here automatically.
              </Text>
            </View>
          ) : (
            filteredBuyers.map((b) => {
              const badgeText = b.badge ?? (b.net < 0 ? 'Advance' : 'Due');
              const badgeColor = badgeText === 'Advance' ? '#bbf7d0' : '#fee2e2';
              const badgeTxtColor = badgeText === 'Advance' ? '#166534' : '#991b1b';

              return (
                <View key={b.buyerName} style={styles.buyerCard}>
                  <View style={styles.buyerHeaderRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.buyerName} numberOfLines={1}>
                        {b.buyerName}
                      </Text>
                      <Text style={styles.buyerSub} numberOfLines={1}>
                        Trips:{' '}
                        <Text style={{ fontWeight: '900', color: colors.textDark }}>{formatNumber(b.trips)}</Text> •
                        Supplied:{' '}
                        <Text style={{ fontWeight: '900', color: colors.textDark }}>{formatNumber(b.suppliedTon)}</Text> T
                      </Text>
                    </View>

                    <View style={[styles.badge, { backgroundColor: badgeColor }]}>
                      <Text style={[styles.badgeTxt, { color: badgeTxtColor }]}>{badgeText}</Text>
                    </View>
                  </View>

                  <View style={styles.buyerMetrics}>
                    {renderMetric('Permits (T)', formatNumber(b.permitsTon))}
                    {renderMetric('Total', formatINR(b.total))}
                    {renderMetric('GST', formatINR(b.gst))}
                    {renderMetric('Gross', formatINR(b.gross))}
                    {renderMetric('Received', formatINR(b.received))}
                    {renderMetric('Balance', formatINR(b.balance), b.balance < 0 ? 'negative' : 'positive')}
                    {renderMetric('Net', formatINR(b.net), b.net < 0 ? 'negative' : 'positive')}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Export Modal */}
        <Modal visible={exportOpen} transparent animationType="slide" onRequestClose={() => setExportOpen(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}>
            <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16 }}>
              <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textDark }}>Export Filters</Text>

              {/* Multi Select Buyers */}
              <Text style={{ marginTop: 12, fontWeight: '900', color: colors.textLight }}>Buyers</Text>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <TouchableOpacity
                  onPress={clearBuyers}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 14,
                    backgroundColor: isAllSelected ? '#111827' : '#e5e7eb',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.9}
                >
                  <Text style={{ fontWeight: '900', color: isAllSelected ? '#fff' : '#111827' }}>ALL</Text>
                </TouchableOpacity>

                <View style={{ flex: 2 }}>
                  <TextInput
                    value={buyerSearch}
                    onChangeText={setBuyerSearch}
                    placeholder="Search buyer..."
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    style={{
                      height: 44,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                      paddingHorizontal: 12,
                      fontWeight: '800',
                      color: colors.textDark,
                    }}
                  />
                </View>
              </View>

              <View
                style={{
                  marginTop: 10,
                  borderWidth: 1,
                  borderColor: '#e5e7eb',
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <ScrollView style={{ maxHeight: 200 }} showsVerticalScrollIndicator={false}>
                  {visibleBuyers.map((b) => {
                    const checked = !!selectedBuyers[b];
                    return (
                      <TouchableOpacity
                        key={b}
                        onPress={() => toggleBuyer(b)}
                        style={{
                          paddingVertical: 12,
                          paddingHorizontal: 12,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          borderBottomWidth: 1,
                          borderBottomColor: '#f1f5f9',
                          backgroundColor: checked ? '#eef2ff' : '#fff',
                        }}
                        activeOpacity={0.85}
                      >
                        <Text style={{ fontWeight: '900', color: colors.textDark }}>{b}</Text>
                        <Text style={{ fontWeight: '900' }}>{checked ? '✅' : '⬜'}</Text>
                      </TouchableOpacity>
                    );
                  })}
                  {visibleBuyers.length === 0 && (
                    <View style={{ paddingVertical: 14, paddingHorizontal: 12 }}>
                      <Text style={{ fontWeight: '800', color: colors.textLight }}>No buyers found.</Text>
                    </View>
                  )}
                </ScrollView>
              </View>

              <Text style={{ marginTop: 8, color: colors.textDim, fontWeight: '700', fontSize: 11 }}>
                Selected: {Object.keys(selectedBuyers).length ? Object.keys(selectedBuyers).length : 'ALL'}
              </Text>

              {/* Date Range */}
              <Text style={{ marginTop: 12, fontWeight: '900', color: colors.textLight }}>Date Range</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setShowFrom(true)}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: '#e5e7eb',
                  }}
                >
                  <Text style={{ fontWeight: '900' }}>From: {fromDate.toISOString().slice(0, 10)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowTo(true)}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: '#e5e7eb',
                  }}
                >
                  <Text style={{ fontWeight: '900' }}>To: {toDate.toISOString().slice(0, 10)}</Text>
                </TouchableOpacity>
              </View>

              {showFrom && (
                <DateTimePicker
                  value={fromDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  onChange={(_, d) => {
                    setShowFrom(false);
                    if (d) setFromDate(d);
                  }}
                />
              )}
              {showTo && (
                <DateTimePicker
                  value={toDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  onChange={(_, d) => {
                    setShowTo(false);
                    if (d) setToDate(d);
                  }}
                />
              )}

              {/* Columns */}
              <Text style={{ marginTop: 12, fontWeight: '900', color: colors.textLight }}>Columns</Text>
              <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
                {Object.keys(selectedCols).map((k) => (
                  <TouchableOpacity
                    key={k}
                    onPress={() => toggleCol(k)}
                    style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}
                    activeOpacity={0.85}
                  >
                    <Text style={{ fontWeight: '800', color: colors.textDark }}>{k}</Text>
                    <Text style={{ fontWeight: '900' }}>{selectedCols[k] ? '✅' : '⬜'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <TouchableOpacity
                  onPress={() => setExportOpen(false)}
                  style={{
                    flex: 1,
                    height: 50,
                    borderRadius: 16,
                    backgroundColor: '#e5e7eb',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.9}
                >
                  <Text style={{ fontWeight: '900' }}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleExport}
                  style={{
                    flex: 1,
                    height: 50,
                    borderRadius: 16,
                    backgroundColor: '#111827',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.9}
                >
                  <Text style={{ fontWeight: '900', color: '#fff' }}>Export PDF</Text>
                </TouchableOpacity>
              </View>

              <Text style={{ marginTop: 8, color: colors.textDim, fontWeight: '700', fontSize: 11 }}>
                Export is based on OBLAPURAM raw rows (Tax Invoice + Date filter).
              </Text>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  root: { flex: 1, backgroundColor: colors.background },

  header: {
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backTxt: { fontSize: 18, color: colors.textDark, fontWeight: '900' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: colors.textDark },
  headerSub: { fontSize: 12, color: colors.textLight, marginTop: 3, textAlign: 'center' },

  headerRight: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  smallBtn: {
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnTxt: { color: '#fff', fontWeight: '900' },

  refreshBtn: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#60a5fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshTxt: { color: '#fff', fontWeight: '900' },

  tabsWrap: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    marginHorizontal: 16,
    borderRadius: 18,
    padding: 6,
    gap: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  tabBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#6366f1' },
  tabTxt: { fontWeight: '900', color: colors.textDark },
  tabTxtActive: { color: '#fff' },

  monthRow: { marginTop: 14, paddingLeft: 16 },
  monthPill: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
  },
  monthPillActive: { backgroundColor: '#a5b4fc', borderColor: 'rgba(17,24,39,0.12)' },
  monthTxt: { fontWeight: '900', color: colors.textDark, maxWidth: 140 },
  monthTxtActive: { color: '#111827' },

  searchWrap: { paddingHorizontal: 16, marginTop: 14 },
  searchBox: {
    height: 52,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
  },
  searchIcon: { marginRight: 8, fontSize: 16 },
  searchInput: {
    flex: 1,
    color: colors.textDark,
    fontWeight: '700',
    fontSize: 15,
    paddingVertical: Platform.OS === 'android' ? 0 : 10,
  },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,24,39,0.08)',
  },
  clearTxt: { fontWeight: '900', color: colors.textDark },
  searchHint: { marginTop: 8, color: colors.textLight, fontWeight: '700' },

  summaryCard: {
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  summaryTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summaryTitle: { fontSize: 16, fontWeight: '900', color: colors.textDark, flex: 1 },

  netPill: { paddingHorizontal: 12, height: 34, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  netPillPos: { backgroundColor: '#dcfce7' },
  netPillNeg: { backgroundColor: '#fee2e2' },
  netPillTxt: { fontWeight: '900' },

  metricsGrid: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  metricCard: {
    width: '48%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.06)',
  },
  metricLabel: { color: colors.textLight, fontWeight: '800', marginBottom: 6, fontSize: 12 },
  metricValue: { color: colors.textDark, fontWeight: '900', fontSize: 16 },

  emptyState: {
    marginTop: 18,
    marginHorizontal: 16,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: colors.textDark, marginBottom: 6 },
  emptyText: { fontSize: 13, color: colors.textLight, fontWeight: '700', lineHeight: 18 },

  buyerCard: {
    marginTop: 14,
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  buyerHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  buyerName: { fontSize: 16, fontWeight: '900', color: colors.textDark },
  buyerSub: { marginTop: 4, fontSize: 12, fontWeight: '700', color: colors.textLight },

  badge: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  badgeTxt: { fontWeight: '900' },

  buyerMetrics: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
});
