import React, { useRef } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Animated } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import colors from "../constants/colors";
import { AppStackParamList } from "../navigation/StackNavigator";

type Props = NativeStackScreenProps<AppStackParamList, "PODISPATCH">;

function GridCard({
  title,
  hint,
  bg,
  onPress,
  emoji,
}: {
  title: string;
  hint: string;
  bg: string;
  emoji: string;
  onPress: () => void;
}) {
  const v = useRef(new Animated.Value(1)).current;

  const onIn = () =>
    Animated.spring(v, { toValue: 0.98, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  const onOut = () =>
    Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 8 }).start();

  return (
    <Pressable style={styles.cardWrap} onPress={onPress} onPressIn={onIn} onPressOut={onOut}>
      <Animated.View style={[styles.card, { backgroundColor: bg, transform: [{ scale: v }] }]}>
        <View style={styles.cardTop}>
          <Text style={styles.emoji}>{emoji}</Text>
          <View style={styles.openPill}>
            <Text style={styles.openPillText}>Open</Text>
          </View>
        </View>

        <Text style={styles.cardTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.cardHint} numberOfLines={2}>
          {hint}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function PODispatchScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 26 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>←</Text>
          </Pressable>

          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={styles.headerTitle}>🚛 PODISPATCH</Text>
            <Text style={styles.subTitle}>Choose a sheet to open</Text>
          </View>

          <View style={{ width: 44 }} />
        </View>

        <View style={styles.grid}>
          <GridCard
            title="Oblapuram"
            hint="Entry Form"
            emoji="🧾"
            bg="#c7d2fe"
            onPress={() => navigation.navigate("OblapuramForm")}
          />

          <GridCard
            title="OBL Payments"
            hint="Payment Entry"
            emoji="💳"
            bg="#bbf7d0"
            onPress={() => navigation.navigate("OBLPayments")}
          />

          <GridCard
            title="OBL Pending"
            hint="Pending Entries"
            emoji="⏳"
            bg="#bae6fd"
            onPress={() => navigation.navigate("OBLPendingList")}
          />

          <GridCard
            title="OBL-ABT"
            hint="Summary Screen"
            emoji="📌"
            bg="#ddd6fe"
            onPress={() => navigation.navigate("OBLABT")}
          />

          <GridCard
            title="Royalty"
            hint="UI next"
            emoji="🏛️"
            bg="#fde68a"
            onPress={() => navigation.navigate("RoyaltyForm")}
          />
        </View>

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>Note</Text>
          <Text style={styles.noteText}>
            Backend sync is on 🔗
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
    marginBottom: 14,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { fontSize: 18, fontWeight: "900", color: colors.textDark },

  headerTitle: { fontSize: 20, fontWeight: "900", color: colors.textDark },
  subTitle: { marginTop: 5, color: colors.textLight, fontWeight: "700", fontSize: 12 },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 14,
  },

  cardWrap: {
    width: "48%",
  },

  card: {
    width: "100%",
    borderRadius: 20,
    padding: 14,
    minHeight: 118,
    borderWidth: 1,
    borderColor: "rgba(17,24,39,0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },

  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  emoji: { fontSize: 20 },

  openPill: {
    backgroundColor: "rgba(255,255,255,0.6)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  openPillText: { fontWeight: "900", color: colors.textDark, fontSize: 12 },

  cardTitle: { marginTop: 12, fontSize: 15, fontWeight: "900", color: colors.textDark },
  cardHint: { marginTop: 6, fontSize: 12, fontWeight: "800", color: "rgba(17,24,39,0.65)" },

  noteBox: {
    marginTop: 18,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    padding: 14,
  },
  noteTitle: { fontSize: 14, fontWeight: "900", color: colors.textDark, marginBottom: 6 },
  noteText: { color: colors.textLight, fontWeight: "700", lineHeight: 18 },
});
