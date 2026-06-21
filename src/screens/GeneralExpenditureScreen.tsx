import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Animated,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import colors from '../constants/colors';
import { AppStackParamList } from '../navigation/StackNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'GeneralExpenditure'>;

function ActionRow({
  title,
  subtitle,
  emoji,
  bg,
  onPress,
}: {
  title: string;
  subtitle: string;
  emoji: string;
  bg: string;
  onPress: () => void;
}) {
  const v = useRef(new Animated.Value(1)).current;

  const inAnim = () =>
    Animated.spring(v, { toValue: 0.98, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  const outAnim = () =>
    Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 8 }).start();

  return (
    <Pressable onPress={onPress} onPressIn={inAnim} onPressOut={outAnim}>
      <Animated.View style={[styles.row, { backgroundColor: bg, transform: [{ scale: v }] }]}>
        <View style={styles.rowLeft}>
          <Text style={styles.rowEmoji}>{emoji}</Text>
          <View>
            <Text style={styles.rowTitle}>{title}</Text>
            <Text style={styles.rowSub}>{subtitle}</Text>
          </View>
        </View>

        <Text style={styles.chev}>›</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function GeneralExpenditureScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backTxt}>←</Text>
          </Pressable>

          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.header}>General Expenditure</Text>
            <Text style={styles.subheader}>Select a category to fill details</Text>
          </View>

          <View style={{ width: 44 }} />
        </View>

        <View style={{ gap: 12, marginTop: 10 }}>
          <ActionRow
            title="SVI"
            subtitle="Expenses + receipts"
            emoji="🧾"
            bg="#c7d2fe"
            onPress={() => navigation.navigate('SVIForm')}
          />

          <ActionRow
            title="Bank Account"
            subtitle="Credits / debits"
            emoji="🏦"
            bg="#fde68a"
            onPress={() => navigation.navigate('BankAccountForm')}
          />

          <ActionRow
            title="Item Expenditure (Auto)"
            subtitle="Read-only / auto from other sheets"
            emoji="📋"
            bg="#a5f3fc"
            onPress={() => navigation.navigate('ItemExpenditureNotice')}
          />

          <ActionRow
            title="MRRKML"
            subtitle="KML / MRR linked entries"
            emoji="📄"
            bg="#fbcfe8"
            onPress={() => navigation.navigate('MRRKMLForm')}
          />

          <ActionRow
            title="Blasting"
            subtitle="Auto totals + validations"
            emoji="💣"
            bg="#bbf7d0"
            onPress={() => navigation.navigate('BlastingForm')}
          />

          <ActionRow
            title="Members"
            subtitle="Member-related entries"
            emoji="👨‍👩‍👧"
            bg="#fcd34d"
            onPress={() => navigation.navigate('MembersForm')}
          />

          <ActionRow
            title="Labour"
            subtitle="Auto totals + attendance"
            emoji="🧑‍🏭"
            bg="#fdba74"
            onPress={() => navigation.navigate('LabourForm')}
          />
        </View>

        <Text style={styles.footerHint}>
          Everything is saved automatically! 😊
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 10 : 6,
    paddingBottom: 18,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  backTxt: { fontSize: 18, fontWeight: '900', color: colors.textDark },

  header: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.textDark,
    textAlign: 'center',
  },
  subheader: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textLight,
    textAlign: 'center',
  },

  row: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowEmoji: { fontSize: 22 },
  rowTitle: { fontSize: 16, fontWeight: '900', color: colors.textDark },
  rowSub: { marginTop: 3, fontSize: 12, fontWeight: '700', color: 'rgba(17,24,39,0.7)' },
  chev: { marginLeft: 'auto', fontSize: 22, fontWeight: '900', color: 'rgba(17,24,39,0.55)' },

  footerHint: {
    marginTop: 16,
    textAlign: 'center',
    color: colors.textLight,
    fontWeight: '700',
    fontSize: 12,
  },
});
