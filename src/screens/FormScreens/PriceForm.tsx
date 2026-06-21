import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import colors from '../../constants/colors';
import { AppStackParamList } from '../../navigation/StackNavigator';
import DateField from "../../components/DateField";

type Props = NativeStackScreenProps<AppStackParamList, 'PriceForm'>;

export default function PriceForm({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
        <Text style={styles.backText}>←</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Price</Text>
      <Text style={styles.subtitle}>UI will be built next</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16, justifyContent: 'center' },
  backBtn: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 18, fontWeight: '900', color: colors.textDark },
  title: { fontSize: 26, fontWeight: '900', color: colors.textDark, textAlign: 'center' },
  subtitle: { marginTop: 10, fontSize: 14, fontWeight: '800', color: colors.textLight, textAlign: 'center' },
});
