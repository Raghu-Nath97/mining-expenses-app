import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import colors from "../constants/colors";
import type { AppStackParamList } from "../navigation/StackNavigator";
import { getOblPendingList, type OblPendingItem } from "../services/appsScriptApi";
import { useFocusEffect } from "@react-navigation/native";

type Props = NativeStackScreenProps<AppStackParamList, "OBLPendingList">;

export default function OBLPendingListScreen({ navigation }: Props) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [items, setItems] = useState<OblPendingItem[]>([]);
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await getOblPendingList();
      if (!r.ok) {
        setErr(r.error || "Could not load pending list");
        setItems([]);
        return;
      }
      setItems(r.items || []);
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useFocusEffect(useCallback(() => { load(); }, []));

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((x) =>
      [x.taxInvoiceNumber, x.stationeryNumber, x.vehicleNumber, x.date, x.toWhom || ""]
        .join(" ")
        .toLowerCase()
        .includes(s)
    );
  }, [items, q]);

  return (
    <SafeAreaView style={styles.safe} edges={["top","left","right"]}>
      <View style={styles.root}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
            <Text style={styles.backTxt}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={styles.title}>⏳ OBL Pending</Text>
            <Text style={styles.sub}>Only PENDING items shown</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={load} activeOpacity={0.9}>
            <Text style={styles.refreshTxt}>{loading ? "..." : "Refresh"}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBox}>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search invoice / vehicle / date / buyer..."
            placeholderTextColor="rgba(17,24,39,0.45)"
            style={styles.searchInput}
          />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
          {loading && (
            <View style={{ marginTop: 12, alignItems: "center" }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: colors.textLight, fontWeight: "700" }}>Loading...</Text>
            </View>
          )}

          {err && (
            <View style={styles.card}>
              <Text style={styles.errTitle}>Error</Text>
              <Text style={styles.errText}>{err}</Text>
            </View>
          )}

          {!loading && !err && filtered.length === 0 && (
            <View style={styles.card}>
              <Text style={styles.emptyTitle}>No pending items</Text>
              <Text style={styles.emptyText}>All clear ✅</Text>
            </View>
          )}

          {filtered.map((it) => (
            <TouchableOpacity
              key={it.pendingId}
              style={styles.itemCard}
              onPress={() => navigation.navigate("OBLPendingEdit", { item: it })}
              activeOpacity={0.9}
            >
              <Text style={styles.itemTitle}>Invoice: {it.taxInvoiceNumber}</Text>
              <Text style={styles.itemSub}>
                Date: <Text style={styles.bold}>{it.date}</Text> • Stationery: <Text style={styles.bold}>{it.stationeryNumber}</Text>
              </Text>
              <Text style={styles.itemSub}>
                Vehicle: <Text style={styles.bold}>{it.vehicleNumber}</Text>
                {it.toWhom ? <> • Buyer: <Text style={styles.bold}>{it.toWhom}</Text></> : null}
              </Text>
              <Text style={styles.itemSubSmall}>Pending ID: {it.pendingId}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  root: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },

  topBar: { paddingTop: 8, paddingBottom: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e5e7eb", alignItems: "center", justifyContent: "center" },
  backTxt: { fontWeight: "900", fontSize: 18, color: colors.textDark },
  title: { fontSize: 18, fontWeight: "900", color: colors.textDark },
  sub: { marginTop: 2, fontSize: 12, fontWeight: "700", color: colors.textLight, textAlign: "center" },
  refreshBtn: { height: 44, paddingHorizontal: 14, borderRadius: 14, backgroundColor: "#60a5fa", alignItems: "center", justifyContent: "center" },
  refreshTxt: { color: "#fff", fontWeight: "900" },

  searchBox: { marginTop: 6, marginBottom: 10, backgroundColor: "#f1f5f9", borderRadius: 16, borderWidth: 1, borderColor: "rgba(17,24,39,0.08)" },
  searchInput: { height: 50, paddingHorizontal: 14, fontWeight: "800", color: colors.textDark },

  card: { backgroundColor: "#fff", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#e5e7eb", marginTop: 10 },
  errTitle: { fontWeight: "900", color: "#991b1b", marginBottom: 6 },
  errText: { fontWeight: "700", color: colors.textLight },

  emptyTitle: { fontWeight: "900", color: colors.textDark, marginBottom: 6 },
  emptyText: { fontWeight: "700", color: colors.textLight },

  itemCard: { backgroundColor: "#fff", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#e5e7eb", marginTop: 10 },
  itemTitle: { fontWeight: "900", color: colors.textDark, marginBottom: 6 },
  itemSub: { fontWeight: "700", color: colors.textLight, marginTop: 2 },
  itemSubSmall: { fontWeight: "700", color: colors.textDim, marginTop: 6, fontSize: 11 },
  bold: { fontWeight: "900", color: colors.textDark },
});
