import React, { useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from '../constants/colors';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { AppStackParamList } from '../navigation/StackNavigator';

type NavigationProp = NativeStackNavigationProp<AppStackParamList, 'MaterialDispatch'>;

function BigButton({
  title,
  subtitle,
  emoji,
  onPress,
  bg,
}: {
  title: string;
  subtitle: string;
  emoji: string;
  onPress: () => void;
  bg: string;
}) {
  const v = useRef(new Animated.Value(1)).current;

  const onIn = () =>
    Animated.spring(v, { toValue: 0.98, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  const onOut = () =>
    Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 8 }).start();

  return (
    <Pressable onPress={onPress} onPressIn={onIn} onPressOut={onOut}>
      <Animated.View style={[styles.button, { backgroundColor: bg, transform: [{ scale: v }] }]}>
        <Text style={styles.btnEmoji}>{emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.buttonText}>{title}</Text>
          <Text style={styles.btnSub}>{subtitle}</Text>
        </View>
        <Text style={styles.chev}>›</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function MaterialDispatchScreen() {
  const navigation = useNavigation<NavigationProp>();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🚚 Material Dispatch</Text>
          <Text style={styles.subText}>Choose your entry type</Text>
        </View>

        <View style={{ gap: 12 }}>
          <BigButton
            title="SVI Form"
            subtitle="Dispatch bill entry"
            emoji="📑"
            bg="#93c5fd"
            onPress={() => navigation.navigate('MaterialSVIForm')}
          />

          <BigButton
            title="MRR Form"
            subtitle="Material receiving entry"
            emoji="📋"
            bg="#86efac"
            onPress={() => navigation.navigate('MaterialMRRForm')}
          />
        </View>

        <Text style={styles.footerHint}>
          Have a good day! 😊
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
    justifyContent: 'center',
  },

  header: { alignItems: 'center', marginBottom: 18 },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.textDark,
    marginBottom: 8,
    textAlign: 'center',
  },
  subText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textLight ?? colors.textDim,
    textAlign: 'center',
  },

  button: {
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4,
  },
  btnEmoji: { fontSize: 22 },
  buttonText: { fontSize: 16, fontWeight: '900', color: colors.textDark },
  btnSub: { marginTop: 3, fontSize: 12, fontWeight: '700', color: 'rgba(17,24,39,0.7)' },
  chev: { fontSize: 22, fontWeight: '900', color: 'rgba(17,24,39,0.55)' },

  footerHint: {
    marginTop: 18,
    textAlign: 'center',
    color: colors.textLight,
    fontWeight: '700',
    fontSize: 12,
  },
});
