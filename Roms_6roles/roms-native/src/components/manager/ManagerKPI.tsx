import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

interface Props {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'primary' | string;
  style?: ViewStyle;
}

const palette: Record<string, { bg: string; fg: string }> = {
  default: { bg: '#f5f5f4', fg: '#57534e' },
  success: { bg: '#dcfce7', fg: '#15803d' },
  warning: { bg: '#ffedd5', fg: '#c2410c' },
  danger: { bg: '#fee2e2', fg: '#b91c1c' },
  primary: { bg: '#ffedd5', fg: '#ea580c' },
};

export default function ManagerKPI({ icon: Icon, label, value, detail, variant = 'default', style }: Props) {
  const tone = palette[variant] ?? palette.default;
  return (
    <View style={[styles.card, style]}>
      <View style={[styles.iconBox, { backgroundColor: tone.bg }]}>
        <Icon size={21} color={tone.fg} />
      </View>
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 155, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e7e2dc', padding: 16, gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  content: { gap: 4 },
  label: { color: '#78716c', fontSize: 12, fontWeight: '600' },
  value: { color: '#1c1917', fontSize: 23, fontWeight: '800' },
  detail: { color: '#a8a29e', fontSize: 11, lineHeight: 16 },
});
