import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import colors from "../../constants/colors";
import { getItemExpReport } from "../../services/appsScriptApi";

export default function ItemExpenditureNotice() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [months, setMonths] = useState<string[]>([]);
  const [reasons, setReasons] = useState<string[]>([]);
  const [monthRows, setMonthRows] = useState<any[]>([]);
  const [allTime, setAllTime] = useState<Record<string, number>>({});

  const [tab, setTab] = useState<"ALL" | "MONTH">("MONTH");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await getItemExpReport();
      if (!r.ok) { setErr(r.error || "Could not load Item Expenditure"); return; }
      setMonths(r.months || []);
      setReasons(r.reasons || []);
      setMonthRows(r.monthRows || []);
      setAllTime(r.allTime || {});
      setSelectedMonth((prev) => (prev && (r.months || []).includes(prev)) ? prev : (r.months?.[0] || ""));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const activeRow = useMemo(() => {
    if (tab === "ALL") return { month: "ALL", ...allTime };
    return monthRows.find((x) => x.month === selectedMonth) || null;
  }, [tab, allTime, monthRows, selectedMonth]);

  const visibleReasons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reasons;
    return reasons.filter((r) => r.toLowerCase().includes(q));
  }, [reasons, search]);

  return (
    <SafeAreaView style={styles.safe} edges={["top","left","right"]}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>📋 Item Expenditure</Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={load} activeOpacity={0.9}>
            <Text style={styles.refreshTxt}>{loading ? "..." : "Refresh"}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabsWrap}>
          <TouchableOpacity style={[styles.tabBtn, tab==="MONTH" && styles.tabActive]} onPress={() => setTab("MONTH")} activeOpacity={0.9}>
            <Text style={[styles.tabTxt, tab==="MONTH" && styles.tabTxtActive]}>Month Wise</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tabBtn, tab==="ALL" && styles.tabActive]} onPress={() => setTab("ALL")} activeOpacity={0.9}>
            <Text style={[styles.tabTxt, tab==="ALL" && styles.tabTxtActive]}>All Time</Text>
          </TouchableOpacity>
        </View>

        {tab === "MONTH" && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthRow} contentContainerStyle={{ paddingRight: 16 }}>
            {months.map((m) => {
              const active = m === selectedMonth;
              return (
                <TouchableOpacity key={m} style={[styles.monthPill, active && styles.monthPillActive]} onPress={() => setSelectedMonth(m)} activeOpacity={0.9}>
                  <Text style={[styles.monthTxt, active && styles.monthTxtActive]} numberOfLines={1}>{m}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.searchWrap}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search expense..."
            placeholderTextColor="rgba(17,24,39,0.45)"
            style={styles.searchInput}
          />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
          {loading && (
            <View style={{ marginTop: 16, alignItems: "center" }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: colors.textLight, fontWeight: "700" }}>Loading...</Text>
            </View>
          )}

          {err && (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>Could not load</Text>
              <Text style={styles.errorText}>{err}</Text>
            </View>
          )}

          {!err && activeRow && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {tab === "ALL" ? "All Time Summary" : `${selectedMonth} Summary`}
              </Text>

              {visibleReasons.map((reason) => (
                <View key={reason} style={styles.lineRow}>
                  <Text style={styles.lineLeft}>{reason}</Text>
                  <Text style={styles.lineRight}>₹ {Number(activeRow[reason] || 0).toLocaleString("en-IN")}</Text>
                </View>
              ))}

              <View style={styles.totalRow}>
                <Text style={styles.totalLeft}>TOTAL</Text>
                <Text style={styles.totalRight}>₹ {Number(activeRow["TOTAL"] || 0).toLocaleString("en-IN")}</Text>
              </View>
            </View>
          )}

          {!loading && !err && !activeRow && (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>No data yet</Text>
              <Text style={styles.errorText}>Add entries in SVI / BANK_ACCOUNT and refresh.</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },

  header: { paddingTop: 10, paddingBottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 20, fontWeight: "900", color: colors.textDark },
  refreshBtn: { backgroundColor: "#60a5fa", borderRadius: 14, paddingHorizontal: 14, height: 40, alignItems: "center", justifyContent: "center" },
  refreshTxt: { color: "#fff", fontWeight: "900" },

  tabsWrap: { flexDirection: "row", backgroundColor: "#fff", borderRadius: 18, padding: 6, gap: 8, borderWidth: 1, borderColor: "#e5e7eb" },
  tabBtn: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center" },
  tabActive: { backgroundColor: "#6366f1" },
  tabTxt: { fontWeight: "900", color: colors.textDark },
  tabTxtActive: { color: "#fff" },

  monthRow: { marginTop: 12 },
  monthPill: { paddingHorizontal: 16, height: 44, borderRadius: 999, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center", marginRight: 10, borderWidth: 1, borderColor: "rgba(17,24,39,0.08)" },
  monthPillActive: { backgroundColor: "#a5b4fc" },
  monthTxt: { fontWeight: "900", color: colors.textDark, maxWidth: 140 },
  monthTxtActive: { color: "#111827" },

  searchWrap: { marginTop: 12 },
  searchInput: { height: 50, borderRadius: 16, backgroundColor: "#f1f5f9", paddingHorizontal: 14, borderWidth: 1, borderColor: "rgba(17,24,39,0.08)", fontWeight: "700", color: colors.textDark },

  card: { marginTop: 14, backgroundColor: "#fff", borderRadius: 22, padding: 14, borderWidth: 1, borderColor: "#e5e7eb" },
  cardTitle: { fontSize: 16, fontWeight: "900", color: colors.textDark, marginBottom: 10 },

  lineRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
  lineLeft: { fontWeight: "900", color: colors.textDark, flex: 1, paddingRight: 10 },
  lineRight: { fontWeight: "900", color: colors.textDark },

  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, marginTop: 6 },
  totalLeft: { fontWeight: "900", color: "#111827", fontSize: 16 },
  totalRight: { fontWeight: "900", color: "#111827", fontSize: 16 },

  errorBox: { marginTop: 16, backgroundColor: "#fff", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#e5e7eb" },
  errorTitle: { fontSize: 14, fontWeight: "900", color: colors.textDark, marginBottom: 6 },
  errorText: { fontWeight: "700", color: colors.textLight },
});
