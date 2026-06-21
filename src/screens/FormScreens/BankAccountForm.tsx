import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import colors from "../../constants/colors";

import * as DocumentPicker from "expo-document-picker";
// ✅ SDK 54 fix: use legacy filesystem API
import * as FileSystem from "expo-file-system/legacy";

import {
  appendToSheet,

  // ✅ NEW: separate pending queues
  getBankPendingListSVI,
  getBankPendingListSVF,
  bankPendingCreateBulkSVI,
  bankPendingCreateBulkSVF,
  bankPendingFinalizeBulkSVI,
  bankPendingFinalizeBulkSVF,

  type BankPendingItem,
} from "../../services/appsScriptApi";

// ✅ NEW dropdown
import SelectField from "../../components/SelectField";

function toNumberString(v: string) {
  const n = parseFloat((v || "").toString().replace(/,/g, ""));
  if (!Number.isFinite(n)) return "";
  return n.toFixed(2);
}

// ✅ Same dropdown values as SVI (ALL CAPS)
const FOR_REASON_OPTIONS = [
  "ADMIN",
  "BLASTING",
  "CODE OF EXPENDITURE",
  "EXCTREXP",
  "HIRE",
  "LABOUR",
  "OPPFUEL",
  "ROYALTY",
  "SALARY",
  "TEMPLE",
  "TIPEXPEN",
  "TIPFUEL",
  "M1",
  "M2",
  "M3",
  "M4",
  "M5",
  "LABOURLOAD",
  "OTHER",
];

const Field = React.memo(
  ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
    <View style={{ marginBottom: 12 }}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  )
);

const DatePill = React.memo(({ value, onPress }: { value: string; onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} style={styles.datePill} activeOpacity={0.9}>
    <Text style={styles.dateTxt}>{value}</Text>
    <Text style={styles.dateIcon}>📅</Text>
  </TouchableOpacity>
));

function normalizeHeader(h: string) {
  return String(h || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let cur: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (ch === '"') {
      const next = text[i + 1];
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && (ch === "," || ch === "\n" || ch === "\r")) {
      if (ch === "\r") continue;
      cur.push(cell);
      cell = "";

      if (ch === "\n") {
        rows.push(cur);
        cur = [];
      }
      continue;
    }

    cell += ch;
  }

  cur.push(cell);
  rows.push(cur);

  return rows.filter((r) => r.some((c) => String(c || "").trim() !== ""));
}

function parseDateToISO(d: string) {
  const s = String(d || "").trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  let m = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
  if (m) {
    const dd = m[1];
    const mm = m[2];
    const yyyy = m[3];
    return `${yyyy}-${mm}-${dd}`;
  }

  m = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{2})$/);
  if (m) {
    const dd = m[1];
    const mm = m[2];
    const yy = Number(m[3]);
    const yyyy = yy >= 70 ? 1900 + yy : 2000 + yy;
    return `${yyyy}-${mm}-${dd}`;
  }

  return "";
}

type Mode = "MANUAL" | "PENDING_SVI" | "PENDING_SVF";

export default function BankAccountForm() {
  // -------------------
  // Manual Entry state
  // -------------------
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [narration, setNarration] = useState("");
  const [withdrawal, setWithdrawal] = useState("");
  const [deposit, setDeposit] = useState("");
  const [remarks, setRemarks] = useState("");
  const [forReason, setForReason] = useState("");

  const [submitting, setSubmitting] = useState(false);

  // -------------------
  // Pending Import state
  // -------------------
  const [mode, setMode] = useState<Mode>("MANUAL");

  const [pendingLoading, setPendingLoading] = useState(false);
  const [pendingErr, setPendingErr] = useState<string | null>(null);
  const [pendingItems, setPendingItems] = useState<BankPendingItem[]>([]);
  const [pendingEdits, setPendingEdits] = useState<Record<string, { remarks: string; forReason: string }>>({});
  const [pendingSelected, setPendingSelected] = useState<Record<string, boolean>>({});

  const isPending = mode === "PENDING_SVI" || mode === "PENDING_SVF";
  const pendingTypeLabel = mode === "PENDING_SVF" ? "SVF" : "SVI";

  const loadPending = useCallback(async () => {
    setPendingLoading(true);
    setPendingErr(null);
    try {
      const r =
        mode === "PENDING_SVF"
          ? await getBankPendingListSVF()
          : await getBankPendingListSVI();

      if (!r.ok) {
        setPendingErr(r.error || "Could not load pending rows");
        setPendingItems([]);
        return;
      }

      setPendingItems(r.items || []);

      setPendingEdits((prev) => {
        const next = { ...prev };
        (r.items || []).forEach((it) => {
          if (!next[it.pendingId]) {
            next[it.pendingId] = { remarks: it.remarks || "", forReason: it.forReason || "" };
          }
        });
        return next;
      });
    } catch (e: any) {
      setPendingErr(String(e?.message || e));
      setPendingItems([]);
    } finally {
      setPendingLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    if (isPending) loadPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // -------------------
  // Manual submit
  // -------------------
  const handleManualSubmit = async () => {
    if (!narration || (!withdrawal && !deposit) || !remarks || !forReason) {
      alert("Please fill all required fields");
      return;
    }

    const formattedDate = date.toISOString().split("T")[0];

    const payload = {
      date: formattedDate,
      narration: narration.trim(),
      withdrawal: withdrawal ? toNumberString(withdrawal) : "",
      deposit: deposit ? toNumberString(deposit) : "",
      remarks: remarks.trim(),
      forReason: forReason.trim(),
    };

    try {
      setSubmitting(true);

      const result = await appendToSheet("GENERAL_EXPENDITURE", "BANK_ACCOUNT", payload);
      if (!result.ok) {
        alert(`Failed to submit: ${result.error || "Unknown error"}`);
        return;
      }

      alert("Saved to Google Sheet ✅");

      setDate(new Date());
      setNarration("");
      setWithdrawal("");
      setDeposit("");
      setRemarks("");
      setForReason("");
    } catch (e: any) {
      alert(`Failed: ${e?.message || String(e)}`);
    } finally {
      setSubmitting(false);
    }
  };

  // -------------------
  // CSV Upload -> BANK_PENDING_* bulk create
  // -------------------
  const handleUploadCsv = async () => {
    try {
      const pick = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "application/vnd.ms-excel", "*/*"],
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (pick.canceled) return;

      const asset = pick.assets?.[0];
      if (!asset?.uri) {
        Alert.alert("Import failed", "Could not read selected file.");
        return;
      }

      const content = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const grid = parseCsv(content);
      if (!grid.length || grid.length < 2) {
        Alert.alert("Import failed", "CSV looks empty.");
        return;
      }

      const headerRow = grid[0].map((x) => String(x || "").trim());
      const normalized = headerRow.map(normalizeHeader);

      const need = ["date", "narration", "withdrawal amt.", "deposit amt."];

      const missing = need.filter((h) => !normalized.includes(h));
      if (missing.length) {
        Alert.alert(
          "Import failed",
          `Missing headers: ${missing.join(", ")}\n\nExpected: Date, Narration, Withdrawal Amt., Deposit Amt.`
        );
        return;
      }

      const idxDate = normalized.indexOf("date");
      const idxNar = normalized.indexOf("narration");
      const idxW = normalized.indexOf("withdrawal amt.");
      const idxD = normalized.indexOf("deposit amt.");

      const rows = grid
        .slice(1)
        .map((r) => {
          const dateIso = parseDateToISO(String(r[idxDate] || ""));
          return {
            date: dateIso || String(r[idxDate] || "").trim(),
            narration: String(r[idxNar] || "").trim(),
            withdrawal: String(r[idxW] || "").trim(),
            deposit: String(r[idxD] || "").trim(),
          };
        })
        .filter((r) => r.date && r.narration);

      if (!rows.length) {
        Alert.alert("Import failed", "No valid rows found (need Date + Narration).");
        return;
      }

      const api =
        mode === "PENDING_SVF"
          ? await bankPendingCreateBulkSVF({ rows, sourceFile: asset.name || "CSV" })
          : await bankPendingCreateBulkSVI({ rows, sourceFile: asset.name || "CSV" });

      if (!api.ok) {
        Alert.alert("Import failed", api.error || "Could not create pending rows");
        return;
      }

      Alert.alert("Imported ✅", `Pending rows added: ${api.created || 0}`);
      await loadPending();
    } catch (e: any) {
      Alert.alert("Import failed", String(e?.message || e));
    }
  };

  // -------------------
  // Pending edits + selection
  // -------------------
  const visiblePending = useMemo(() => pendingItems, [pendingItems]);

  const setEdit = (pendingId: string, patch: Partial<{ remarks: string; forReason: string }>) => {
    setPendingEdits((prev) => ({
      ...prev,
      [pendingId]: {
        remarks: patch.remarks ?? prev[pendingId]?.remarks ?? "",
        forReason: patch.forReason ?? prev[pendingId]?.forReason ?? "",
      },
    }));
  };

  const toggleSelect = (pendingId: string) => {
    setPendingSelected((prev) => ({ ...prev, [pendingId]: !prev[pendingId] }));
  };

  const selectedIds = useMemo(
    () => Object.keys(pendingSelected).filter((k) => pendingSelected[k]),
    [pendingSelected]
  );

  const finalizeCount = useMemo(() => {
    return selectedIds.filter((id) => {
      const e = pendingEdits[id];
      return e && e.remarks.trim() && e.forReason.trim();
    }).length;
  }, [selectedIds, pendingEdits]);

  const handleSubmitSelected = async () => {
    if (!selectedIds.length) {
      Alert.alert("Submit", "Select at least one row.");
      return;
    }

    const items = selectedIds.map((pendingId) => ({
      pendingId,
      remarks: (pendingEdits[pendingId]?.remarks || "").trim(),
      forReason: (pendingEdits[pendingId]?.forReason || "").trim(),
    }));

    const invalid = items.filter((x) => !x.remarks || !x.forReason);
    if (invalid.length) {
      Alert.alert("Submit", "Some selected rows are missing Remarks or For Reason.");
      return;
    }

    setPendingLoading(true);
    try {
      const r =
        mode === "PENDING_SVF"
          ? await bankPendingFinalizeBulkSVF({ items })
          : await bankPendingFinalizeBulkSVI({ items });

      if (!r.ok) {
        Alert.alert("Submit failed", r.error || "Could not finalize");
        return;
      }
      Alert.alert("Submitted ✅", `Finalized rows: ${r.finalized || 0}`);

      setPendingSelected({});
      await loadPending();
    } catch (e: any) {
      Alert.alert("Submit failed", String(e?.message || e));
    } finally {
      setPendingLoading(false);
    }
  };

  // -------------------
  // UI
  // -------------------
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
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        >
          <View style={styles.header}>
            <Text style={styles.title}>🏦 Bank Account</Text>
            <Text style={styles.subTitle}>Enter daily bank transactions</Text>
          </View>

          {/* Tabs (3) */}
          <View style={styles.modeTabs}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === "MANUAL" && styles.modeBtnActive]}
              onPress={() => setMode("MANUAL")}
              activeOpacity={0.9}
            >
              <Text style={[styles.modeTxt, mode === "MANUAL" && styles.modeTxtActive]}>Manual</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, mode === "PENDING_SVI" && styles.modeBtnActive]}
              onPress={() => setMode("PENDING_SVI")}
              activeOpacity={0.9}
            >
              <Text style={[styles.modeTxt, mode === "PENDING_SVI" && styles.modeTxtActive]}>SVI Pending</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, mode === "PENDING_SVF" && styles.modeBtnActive]}
              onPress={() => setMode("PENDING_SVF")}
              activeOpacity={0.9}
            >
              <Text style={[styles.modeTxt, mode === "PENDING_SVF" && styles.modeTxtActive]}>SVF Pending</Text>
            </TouchableOpacity>
          </View>

          {/* MANUAL */}
          {mode === "MANUAL" && (
            <>
              <View style={styles.card}>
                <Field label="Date" hint="Required">
                  <DatePill value={date.toDateString()} onPress={() => setShowDatePicker(true)} />
                  {showDatePicker && (
                    <DateTimePicker
                      value={date}
                      mode="date"
                      display={Platform.OS === "ios" ? "inline" : "default"}
                      onChange={(_, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) setDate(selectedDate);
                      }}
                    />
                  )}
                </Field>

                <Field label="Narration" hint="Required">
                  <TextInput
                    style={styles.input}
                    placeholder="Narration"
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    value={narration}
                    onChangeText={setNarration}
                    blurOnSubmit={false}
                  />
                </Field>

                <View style={styles.row2}>
                  <View style={{ flex: 1 }}>
                    <Field label="Withdrawal">
                      <TextInput
                        style={styles.input}
                        placeholder="0"
                        placeholderTextColor="rgba(17,24,39,0.45)"
                        keyboardType="numeric"
                        value={withdrawal}
                        onChangeText={setWithdrawal}
                        blurOnSubmit={false}
                      />
                    </Field>
                  </View>

                  <View style={{ width: 12 }} />

                  <View style={{ flex: 1 }}>
                    <Field label="Deposit" hint="Fill any one">
                      <TextInput
                        style={styles.input}
                        placeholder="0"
                        placeholderTextColor="rgba(17,24,39,0.45)"
                        keyboardType="numeric"
                        value={deposit}
                        onChangeText={setDeposit}
                        blurOnSubmit={false}
                      />
                    </Field>
                  </View>
                </View>

                <Field label="Remarks" hint="Required">
                  <TextInput
                    style={styles.input}
                    placeholder="Remarks"
                    placeholderTextColor="rgba(17,24,39,0.45)"
                    value={remarks}
                    onChangeText={setRemarks}
                    blurOnSubmit={false}
                  />
                </Field>

                <Field label="For Reason" hint="Required">
                  <SelectField
                    label="For Reason"
                    value={forReason}
                    onChange={setForReason}
                    options={FOR_REASON_OPTIONS}
                    placeholder="SELECT REASON..."
                    hideLabel
                    containerStyle={{ marginBottom: 0 }}
                  />
                </Field>

                {submitting ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator />
                    <Text style={styles.loadingText}>Submitting...</Text>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.submitBtn} onPress={handleManualSubmit} activeOpacity={0.9}>
                    <Text style={styles.submitTxt}>✅ Submit</Text>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.footerHint}>
                Saves to <Text style={{ fontWeight: "900" }}>GENERAL_EXPENDITURE → BANK_ACCOUNT</Text>
              </Text>
            </>
          )}

          {/* PENDING (SVI/SVF) */}
          {isPending && (
            <>
              <View style={styles.card}>
                <View style={styles.importRow}>
                  <Text style={styles.importTitle}>📥 Import Statement ({pendingTypeLabel})</Text>
                  <TouchableOpacity style={styles.uploadBtn} onPress={handleUploadCsv} activeOpacity={0.9}>
                    <Text style={styles.uploadTxt}>Upload CSV</Text>
                  </TouchableOpacity>
                </View>

                {pendingLoading && (
                  <View style={{ marginTop: 10, alignItems: "center" }}>
                    <ActivityIndicator />
                    <Text style={{ marginTop: 8, color: colors.textLight, fontWeight: "700" }}>Loading...</Text>
                  </View>
                )}

                {pendingErr && (
                  <View style={styles.errBox}>
                    <Text style={styles.errTitle}>Error</Text>
                    <Text style={styles.errText}>{pendingErr}</Text>
                  </View>
                )}

                {!pendingLoading && !pendingErr && visiblePending.length === 0 && (
                  <View style={styles.okBox}>
                    <Text style={styles.okTxt}>No pending rows ✅</Text>
                  </View>
                )}

                {!pendingErr && visiblePending.length > 0 && (
                  <>
                    <Text style={styles.pendingHint}>
                      Select rows → fill <Text style={{ fontWeight: "900" }}>Remarks</Text> +{" "}
                      <Text style={{ fontWeight: "900" }}>For Reason</Text> → Submit
                    </Text>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                      <View>
                        <View style={[styles.tblRow, styles.tblHead]}>
                          <Text style={[styles.tblCell, { width: 40 }]}>✓</Text>
                          <Text style={[styles.tblCell, { width: 110 }]}>Date</Text>
                          <Text style={[styles.tblCell, { width: 260 }]}>Narration</Text>
                          <Text style={[styles.tblCell, { width: 120 }]}>Withdraw</Text>
                          <Text style={[styles.tblCell, { width: 120 }]}>Deposit</Text>
                          <Text style={[styles.tblCell, { width: 220 }]}>Remarks</Text>
                          <Text style={[styles.tblCell, { width: 200 }]}>For Reason</Text>
                        </View>

                        {visiblePending.map((it) => {
                          const edit = pendingEdits[it.pendingId] || { remarks: "", forReason: "" };
                          const checked = !!pendingSelected[it.pendingId];

                          return (
                            <View key={it.pendingId} style={styles.tblRow}>
                              <TouchableOpacity
                                style={[styles.chk, checked && styles.chkOn, { width: 40 }]}
                                onPress={() => toggleSelect(it.pendingId)}
                                activeOpacity={0.9}
                              >
                                <Text style={{ fontWeight: "900", color: checked ? "#fff" : colors.textDark }}>
                                  {checked ? "✓" : ""}
                                </Text>
                              </TouchableOpacity>

                              <Text style={[styles.tblCell, { width: 110 }]} numberOfLines={1}>
                                {it.date}
                              </Text>

                              <Text style={[styles.tblCell, { width: 260 }]} numberOfLines={2}>
                                {it.narration}
                              </Text>

                              <Text style={[styles.tblCell, { width: 120 }]} numberOfLines={1}>
                                {it.withdrawal || ""}
                              </Text>

                              <Text style={[styles.tblCell, { width: 120 }]} numberOfLines={1}>
                                {it.deposit || ""}
                              </Text>

                              <View style={{ width: 220, paddingRight: 10 }}>
                                <TextInput
                                  value={edit.remarks}
                                  onChangeText={(v) => setEdit(it.pendingId, { remarks: v })}
                                  placeholder="Type remarks..."
                                  placeholderTextColor="rgba(17,24,39,0.45)"
                                  style={styles.inlineInput}
                                />
                              </View>

                              <View style={{ width: 200 }}>
                                <SelectField
                                  label="For Reason"
                                  value={edit.forReason}
                                  onChange={(v) => setEdit(it.pendingId, { forReason: v })}
                                  options={FOR_REASON_OPTIONS}
                                  placeholder="SELECT..."
                                  hideLabel
                                  compact
                                  containerStyle={{ marginBottom: 0 }}
                                />
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    </ScrollView>

                    <TouchableOpacity
                      style={[styles.submitBtn, { marginTop: 14, backgroundColor: "#111827" }]}
                      onPress={handleSubmitSelected}
                      activeOpacity={0.9}
                    >
                      <Text style={styles.submitTxt}>
                        ✅ Submit Filled Rows ({finalizeCount}/{selectedIds.length})
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.submitBtn, { marginTop: 10, backgroundColor: "#60a5fa" }]}
                      onPress={loadPending}
                      activeOpacity={0.9}
                    >
                      <Text style={styles.submitTxt}>↻ Refresh Pending</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>

              <Text style={styles.footerHint}>
                Pending saves to{" "}
                <Text style={{ fontWeight: "900" }}>
                  {mode === "PENDING_SVF" ? "BANK_PENDING_SVF" : "BANK_PENDING_SVI"}
                </Text>{" "}
                • Final saves to <Text style={{ fontWeight: "900" }}>BANK_ACCOUNT</Text> (accountType={pendingTypeLabel})
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 16 },

  header: { paddingTop: 10, paddingBottom: 12, alignItems: "center" },
  title: { fontSize: 26, fontWeight: "900", color: colors.textDark },
  subTitle: { marginTop: 4, fontSize: 12, fontWeight: "700", color: colors.textLight },

  modeTabs: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 6,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 12,
  },
  modeBtn: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center" },
  modeBtnActive: { backgroundColor: "#111827" },
  modeTxt: { fontWeight: "900", color: colors.textDark, fontSize: 12 },
  modeTxtActive: { color: "#fff" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },

  labelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  label: { fontSize: 13, fontWeight: "900", color: colors.textLight },
  hint: { fontSize: 11, fontWeight: "900", color: "#6366f1" },

  input: {
    borderColor: "#e5e7eb",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "android" ? 12 : 14,
    fontSize: 16,
    backgroundColor: "#fff",
    color: colors.textDark,
    fontWeight: "700",
  },

  row2: { flexDirection: "row", alignItems: "flex-start" },

  datePill: {
    borderColor: "#e5e7eb",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: "#fff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dateTxt: { fontSize: 15, fontWeight: "800", color: colors.textDark },
  dateIcon: { fontSize: 16 },

  submitBtn: {
    marginTop: 6,
    height: 54,
    borderRadius: 18,
    backgroundColor: "#16a34a",
    alignItems: "center",
    justifyContent: "center",
  },
  submitTxt: { color: "#fff", fontWeight: "900", fontSize: 16 },

  loadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 10 },
  loadingText: { fontSize: 14, fontWeight: "800", color: colors.textLight },

  footerHint: { marginTop: 12, textAlign: "center", color: colors.textLight, fontWeight: "700" },

  importRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  importTitle: { fontWeight: "900", color: colors.textDark, fontSize: 16 },
  uploadBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTxt: { color: "#fff", fontWeight: "900" },

  okBox: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: "#dcfce7" },
  okTxt: { fontWeight: "900", color: "#166534", textAlign: "center" },

  errBox: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: "#fee2e2" },
  errTitle: { fontWeight: "900", color: "#991b1b", marginBottom: 6 },
  errText: { fontWeight: "700", color: "#991b1b" },

  pendingHint: { marginTop: 10, fontWeight: "700", color: colors.textLight },

  tblRow: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
  tblHead: { backgroundColor: "#f8fafc", borderRadius: 12, borderBottomWidth: 0, marginBottom: 6 },
  tblCell: { paddingVertical: 12, paddingHorizontal: 10, fontWeight: "800", color: colors.textDark, fontSize: 12 },

  chk: {
    height: 26,
    width: 26,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(17,24,39,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    marginRight: 6,
    backgroundColor: "#fff",
  },
  chkOn: { backgroundColor: "#111827", borderColor: "#111827" },

  inlineInput: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(17,24,39,0.12)",
    paddingHorizontal: 10,
    fontWeight: "700",
    color: colors.textDark,
    backgroundColor: "#fff",
  },
});
