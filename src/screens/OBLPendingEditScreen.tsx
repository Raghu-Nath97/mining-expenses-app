import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import colors from "../constants/colors";
import type { AppStackParamList } from "../navigation/StackNavigator";
import { finalizeOblPending } from "../services/appsScriptApi";

import SelectField from "../components/SelectField";

type Props = NativeStackScreenProps<AppStackParamList, "OBLPendingEdit">;

function toNumber(v: string) {
  const n = parseFloat((v || "").toString().replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

// ✅ IMPORTANT: Local date formatter (NO timezone shift)
function formatLocalDate(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ✅ Parse string date safely into a LOCAL Date object (no UTC shift)
function parseAnyDateToLocalDate(input: string) {
  const s = String(input || "").trim();

  // YYYY-MM-DD (common in your app)
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  // DD/MM/YYYY or DD-MM-YYYY
  m = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

  // fallback: try JS parse, then convert to local Y/M/D
  const d = new Date(s);
  if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());

  // last fallback: today
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

const BUYERS = [
  "AASILICATES",
  "TERRANOVA",
  "ILAGloBal",
  "RISHI MINERALS",
  "MAHARSHI MELTCHEMS",
  "HERRADINATH MINERALS",
  "BASHA",
  "JAYA PRAKASH",
  "SATEESH- RK MINES",
  "VARAHI, KADIRI",
  "SHAREEF",
  "AA ROCKS",
  "CHETTINADU",
  "PHOTON",
  "AKSHAYA KADTAL",
  "Srikara",
  "SIFT QUARTZ",
  "Vinayaka",
  "JJ SILICATES",
  "AR SOLUTIONS",
  "JAI BALAJI",
  "TRAMIN",
  "SHAJI",
  "Chandra Babu minerals",
  "KMN Industries",
  "SVIMDL",
];

const PERMIT_OPTIONS = ["MDL", "MINE"] as const;

export default function OBLPendingEditScreen({ navigation, route }: Props) {
  const { item } = route.params;

  // ✅ FIXED: initialize date from item.date (local-safe parsing)
  const [date, setDate] = useState(() => parseAnyDateToLocalDate(item.date || ""));
  const [showDate, setShowDate] = useState(false);

  const [stationeryNumber, setStationeryNumber] = useState(item.stationeryNumber || "");
  const [taxInvoiceNumber, setTaxInvoiceNumber] = useState(item.taxInvoiceNumber || "");
  const [vehicleNumber, setVehicleNumber] = useState(item.vehicleNumber || "");

  const [transitPermitTon, setTransitPermitTon] = useState(item.transitPermitTon || "");
  const [dispatchQtyTon, setDispatchQtyTon] = useState(item.dispatchQtyTon || "");
  const [costPerTon, setCostPerTon] = useState(item.costPerTon || "");
  const [advanceTransport, setAdvanceTransport] = useState(item.advanceTransport || "");
  const [toWhom, setToWhom] = useState(item.toWhom || "");
  const [permitGenerated, setPermitGenerated] = useState(item.permitGenerated || "");

  const [submitting, setSubmitting] = useState(false);

  const totalCost = useMemo(
    () => toNumber(dispatchQtyTon) * toNumber(costPerTon),
    [dispatchQtyTon, costPerTon]
  );
  const igst = useMemo(() => totalCost * 0.05, [totalCost]);
  const netBalance = useMemo(
    () => totalCost + igst - toNumber(advanceTransport),
    [totalCost, igst, advanceTransport]
  );

  const finalize = async () => {
    if (!stationeryNumber.trim()) return alert("Stationery Number required");
    if (!taxInvoiceNumber.trim()) return alert("Tax Invoice Number required");
    if (!vehicleNumber.trim()) return alert("Vehicle Number required");

    if (!transitPermitTon) return alert("Transit Permit (Ton) required to finalize");
    if (!dispatchQtyTon) return alert("Dispatch Quantity (Ton) required to finalize");
    if (!costPerTon) return alert("Cost Per Ton required to finalize");
    if (!toWhom) return alert("Buyer (To Whom) required to finalize");
    if (!permitGenerated) return alert("Permit Generated (MDL/MINE) required to finalize");

    const data = {
      stationeryNumber: stationeryNumber.trim(),
      taxInvoiceNumber: taxInvoiceNumber.trim(),
      vehicleNumber: vehicleNumber.trim(),

      // ✅ FIXED: send LOCAL date string (no -1 day shift)
      date: formatLocalDate(date),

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

    try {
      setSubmitting(true);
      const r = await finalizeOblPending(item.pendingId, data);
      if (!r.ok) {
        alert(r.error || "Finalize failed");
        return;
      }
      alert("Finalized ✅ Added to OBLAPURAM and marked FINALIZED");
      navigation.goBack();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={{ paddingBottom: 30 }}
          keyboardShouldPersistTaps="always"
        >
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
              <Text style={styles.backTxt}>←</Text>
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: "center" }}>
              <Text style={styles.title}>🕒 Finalize Pending</Text>
              <Text style={styles.sub}>Pending ID: {item.pendingId}</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Required (Pending)</Text>

            <Text style={styles.label}>Date</Text>
            <TouchableOpacity style={styles.datePill} onPress={() => setShowDate(true)} activeOpacity={0.9}>
              {/* ✅ FIXED display */}
              <Text style={styles.dateTxt}>{formatLocalDate(date)}</Text>
              <Text>📅</Text>
            </TouchableOpacity>

            {showDate && (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                onChange={(_, d) => {
                  setShowDate(false);
                  if (d) setDate(d);
                }}
              />
            )}

            <Text style={styles.label}>Stationery Number</Text>
            <TextInput style={styles.input} value={stationeryNumber} onChangeText={setStationeryNumber} />

            <Text style={styles.label}>Tax Invoice Number</Text>
            <TextInput style={styles.input} value={taxInvoiceNumber} onChangeText={setTaxInvoiceNumber} />

            <Text style={styles.label}>Vehicle Number</Text>
            <TextInput style={styles.input} value={vehicleNumber} onChangeText={setVehicleNumber} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Fill Remaining (Finalize)</Text>

            <Text style={styles.label}>Transit Permit (Ton)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={transitPermitTon}
              onChangeText={setTransitPermitTon}
            />

            <Text style={styles.label}>Dispatch Quantity (Ton)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={dispatchQtyTon}
              onChangeText={setDispatchQtyTon}
            />

            <Text style={styles.label}>Cost Per Ton</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={costPerTon} onChangeText={setCostPerTon} />

            <Text style={styles.label}>Advance Transport (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={advanceTransport}
              onChangeText={setAdvanceTransport}
            />

            <Text style={styles.label}>Buyer (To Whom)</Text>
            <SelectField
              label="Buyer (To Whom)"
              hideLabel
              value={toWhom}
              onChange={setToWhom}
              options={BUYERS}
              placeholder="Select buyer..."
              searchEnabled
            />

            <Text style={styles.label}>Permit Generated</Text>
            <SelectField
              label="Permit Generated"
              hideLabel
              value={permitGenerated}
              onChange={setPermitGenerated}
              options={[...PERMIT_OPTIONS]}
              placeholder="Select..."
              searchEnabled={false}
            />

            <View style={styles.readBox}>
              <Text style={styles.readK}>Total Cost</Text>
              <Text style={styles.readV}>₹ {totalCost.toFixed(2)}</Text>
              <Text style={styles.readK}>IGST (5%)</Text>
              <Text style={styles.readV}>₹ {igst.toFixed(2)}</Text>
              <Text style={styles.readK}>Net Balance</Text>
              <Text style={styles.readV}>₹ {netBalance.toFixed(2)}</Text>
            </View>

            {submitting ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator />
                <Text style={styles.loadingTxt}>Finalizing...</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.finalBtn} onPress={finalize} activeOpacity={0.9}>
                <Text style={styles.finalTxt}>✅ Finalize & Move to OBLAPURAM</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },

  topBar: { paddingTop: 8, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
  },
  backTxt: { fontWeight: "900", fontSize: 18, color: colors.textDark },
  title: { fontSize: 18, fontWeight: "900", color: colors.textDark },
  sub: { marginTop: 2, fontSize: 11, fontWeight: "700", color: colors.textLight },

  card: { backgroundColor: "#fff", borderRadius: 22, padding: 14, borderWidth: 1, borderColor: "#e5e7eb", marginTop: 10 },
  cardTitle: { fontSize: 14, fontWeight: "900", color: colors.textDark, marginBottom: 10 },

  label: { marginTop: 10, marginBottom: 6, fontWeight: "900", color: colors.textLight, fontSize: 12 },

  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "android" ? 12 : 14,
    fontWeight: "800",
    color: colors.textDark,
  },

  datePill: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dateTxt: { fontWeight: "900", color: colors.textDark },

  readBox: {
    marginTop: 14,
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(17,24,39,0.06)",
    padding: 12,
  },
  readK: { fontWeight: "900", color: colors.textLight, fontSize: 11, marginTop: 6 },
  readV: { fontWeight: "900", color: colors.textDark, fontSize: 14 },

  finalBtn: { marginTop: 14, height: 54, borderRadius: 18, backgroundColor: "#111827", alignItems: "center", justifyContent: "center" },
  finalTxt: { color: "#fff", fontWeight: "900" },

  loadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 12 },
  loadingTxt: { fontWeight: "800", color: colors.textLight },
});
