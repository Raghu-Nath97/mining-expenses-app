import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from '../constants/colors';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../navigation/StackNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'Login'>;

// ✅ Put the logo here: mining-expense-app/assets/SVF-LOGO1.png
// LoginScreen.tsx is in: mining-expense-app/src/screens
const LOGO = require('../../assets/SVF-LOGO1.png');

// ✅ HARD-CODED USERS (replace with your real credentials)
const ALLOWED_USERS = [
  { username: 'RaghuR', password: 'Admin@123' },
  { username: 'SreenivasG', password: 'Admin@123' },
  { username: 'VenkatM', password: 'Admin@123' },
  { username: 'Bharghav', password: 'User@123' },
];

export default function LoginScreen({ navigation }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const passRef = useRef<TextInput>(null);

  const allowedMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const u of ALLOWED_USERS) m.set(u.username.trim(), u.password);
    return m;
  }, []);

  const handleLogin = () => {
    const u = username.trim();
    const p = password.trim();

    if (!u || !p) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    const expectedPass = allowedMap.get(u);
    if (!expectedPass || expectedPass !== p) {
      Alert.alert('Access Denied', 'Invalid username or password');
      return;
    }

    navigation.replace('Dashboard');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={styles.logoWrap}>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          </View>

          {/* Title text (optional but looks good) */}
          <View style={styles.topBlock}>
            <Text style={styles.heading}>Admin Login</Text>
            <Text style={styles.subHeading}>Authorized users only</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              placeholder="Enter username"
              placeholderTextColor="rgba(17,24,39,0.45)"
              value={username}
              onChangeText={setUsername}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => passRef.current?.focus()}
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Password</Text>
            <TextInput
              ref={passRef}
              placeholder="Enter password"
              placeholderTextColor="rgba(17,24,39,0.45)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <Pressable style={styles.loginBtn} onPress={handleLogin}>
              <Text style={styles.loginBtnTxt}>Login</Text>
            </Pressable>

            <Text style={styles.hint}>Admin only Login Portal 🛡️</Text>
          </View>

          <View style={{ height: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Background picked to match your logo (dark navy tone)
  safe: { flex: 1, backgroundColor: '#0b1f2a' },

  container: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    justifyContent: 'center',
  },

  logoWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },
  logo: {
    width: '100%',
    maxWidth: 340,
    height: 170,
  },

  topBlock: { alignItems: 'center', marginBottom: 14 },
  heading: {
    fontSize: 24,
    fontWeight: '900',
    color: '#ffffff',
    textAlign: 'center',
  },
  subHeading: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
  },

  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 18,
    elevation: 6,
  },

  label: {
    fontSize: 12,
    fontWeight: '900',
    color: 'rgba(17,24,39,0.65)',
    marginBottom: 6,
  },

  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textDark,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)',
  },

  loginBtn: {
    marginTop: 16,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 18,
    elevation: 4,
  },
  loginBtnTxt: { color: '#fff', fontWeight: '900', fontSize: 16 },

  hint: {
    marginTop: 12,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.textLight,
  },
});
