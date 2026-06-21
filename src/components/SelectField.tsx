import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  TextInput,
  FlatList,
  Pressable,
  Platform,
  ViewStyle,
  TextStyle,
} from "react-native";
import colors from "../constants/colors";

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;

  // NEW (for table usage / compact usage)
  hideLabel?: boolean;
  compact?: boolean;
  containerStyle?: ViewStyle;
  boxStyle?: ViewStyle;
  textStyle?: TextStyle;
  searchEnabled?: boolean;
};

export default function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "Select...",
  hideLabel = false,
  compact = false,
  containerStyle,
  boxStyle,
  textStyle,
  searchEnabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const enableSearch = searchEnabled ?? options.length >= 10;

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!enableSearch || !s) return options;
    return options.filter((o) => o.toLowerCase().includes(s));
  }, [q, options, enableSearch]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setQ("");
  };

  return (
    <View style={[{ marginBottom: compact ? 0 : 12 }, containerStyle]}>
      {!hideLabel ? <Text style={styles.label}>{label}</Text> : null}

      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.box,
          compact && styles.boxCompact,
          boxStyle,
        ]}
        onPress={() => setOpen(true)}
      >
        <Text
          style={[
            styles.boxText,
            compact && styles.boxTextCompact,
            !value ? styles.placeholder : null,
            textStyle,
          ]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Text style={styles.arrow}>▾</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>{label}</Text>

            {enableSearch ? (
              <View style={styles.searchWrap}>
                <TextInput
                  value={q}
                  onChangeText={setQ}
                  placeholder="Search..."
                  placeholderTextColor="rgba(17,24,39,0.45)"
                  style={styles.searchInput}
                  autoCorrect={false}
                  autoCapitalize="none"
                />
              </View>
            ) : null}

            <FlatList
              data={filtered}
              keyExtractor={(item) => item}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => {
                const active = item === value;
                return (
                  <TouchableOpacity
                    onPress={() => pick(item)}
                    activeOpacity={0.85}
                    style={[styles.optRow, active && styles.optRowActive]}
                  >
                    <Text style={[styles.optText, active && styles.optTextActive]}>{item}</Text>
                    {active ? <Text style={styles.tick}>✓</Text> : null}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyTxt}>No results</Text>
              }
            />

            <TouchableOpacity style={styles.doneBtn} onPress={() => setOpen(false)} activeOpacity={0.9}>
              <Text style={styles.doneTxt}>Close</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "900", color: "rgba(17,24,39,0.65)", marginBottom: 6 },

  box: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(17,24,39,0.08)",
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  boxCompact: {
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 10,
  },

  boxText: { fontWeight: "800", fontSize: 16, color: colors.textDark, flex: 1, paddingRight: 10 },
  boxTextCompact: { fontSize: 13, fontWeight: "900" },
  placeholder: { color: "rgba(17,24,39,0.45)" },
  arrow: { fontSize: 18, fontWeight: "900", color: colors.textLight },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
    paddingBottom: Platform.OS === "ios" ? 20 : 10,
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 12,
    paddingBottom: 14,
    paddingHorizontal: 14,
  },
  sheetTitle: { textAlign: "center", fontWeight: "900", color: colors.textDark, marginBottom: 10 },

  searchWrap: {
    borderWidth: 1,
    borderColor: "rgba(17,24,39,0.12)",
    borderRadius: 14,
    backgroundColor: "#f8fafc",
    marginBottom: 10,
  },
  searchInput: {
    height: 44,
    paddingHorizontal: 12,
    fontWeight: "800",
    color: colors.textDark,
  },

  optRow: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  optRowActive: { backgroundColor: "rgba(99,102,241,0.12)" },
  optText: { fontWeight: "900", color: colors.textDark },
  optTextActive: { color: "#4338ca" },
  tick: { fontWeight: "900", color: "#4338ca" },

  emptyTxt: { textAlign: "center", paddingVertical: 18, fontWeight: "800", color: colors.textLight },

  doneBtn: {
    marginTop: 10,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  doneTxt: { color: "#fff", fontWeight: "900" },
});
