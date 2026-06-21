import React, { useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import colors from '../constants/colors';
import { AppStackParamList } from '../navigation/StackNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'Dashboard'>;

function usePressScale() {
  const v = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(v, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 40,
      bounciness: 8,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(v, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 8,
    }).start();
  };

  return { v, onPressIn, onPressOut };
}

type CardProps = {
  title: string;
  subtitle: string;
  emoji: string;
  color: string;
  onPress: () => void;
};

function ActionCard({ title, subtitle, emoji, color, onPress }: CardProps) {
  const { v, onPressIn, onPressOut } = usePressScale();

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={[styles.card, { backgroundColor: color, transform: [{ scale: v }] }]}>
        <View style={styles.cardTopRow}>
          <Text style={styles.cardEmoji}>{emoji}</Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Open</Text>
          </View>
        </View>

        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function DashboardScreen({ navigation }: Props) {
  const cards = useMemo(
    () => [
      {
        title: 'General Expenditure',
        subtitle: 'Daily operational entries',
        emoji: '📊',
        color: '#a5b4fc',
        onPress: () => navigation.navigate('GeneralExpenditure'),
      },
      {
        title: 'PODISPATCH',
        subtitle: 'Dispatch + buyer reports',
        emoji: '🚛',
        color: '#fcd34d',
        onPress: () => navigation.navigate('PODISPATCH'),
      },
      {
        title: 'Material Dispatch',
        subtitle: 'SVI + MRR entries',
        emoji: '📦',
        color: '#6ee7b7',
        onPress: () => navigation.navigate('MaterialDispatch'),
      },
    ],
    [navigation]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>👋 Welcome to S V F </Text>
          <Text style={styles.subtitle}>Choose an option to continue</Text>
        </View>

        <View style={styles.cardsWrap}>
          {cards.map((c) => (
            <ActionCard
              key={c.title}
              title={c.title}
              subtitle={c.subtitle}
              emoji={c.emoji}
              color={c.color}
              onPress={c.onPress}
            />
          ))}
        </View>

        <Text style={styles.footerHint}>
          Smile: it's free therapy
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'android' ? 10 : 6,
    paddingBottom: 14,
  },

  header: { alignItems: 'center', marginTop: 10, marginBottom: 18 },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.textDark,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textLight,
    textAlign: 'center',
  },

  cardsWrap: { gap: 14, marginTop: 8 },

  card: {
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 5,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardEmoji: { fontSize: 22 },

  pill: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { fontWeight: '900', color: colors.textDark, fontSize: 12 },

  cardTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: '900',
    color: colors.textDark,
  },
  cardSubtitle: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(17,24,39,0.75)',
  },

  footerHint: {
    marginTop: 'auto',
    textAlign: 'center',
    color: colors.textLight,
    fontWeight: '700',
    fontSize: 12,
    paddingTop: 10,
  },
});
