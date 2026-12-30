import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

// Colours taken from the Ówà logo: amber and deep navy on white.
export const c = { bg: '#F7F7F5', card: '#FFFFFF', line: '#E7E5E0', text: '#061020', dim: '#5C6473', brand: '#F8A800', soft: '#FFF3D6', danger: '#B3261E' };
const RATIO = 260 / 402;
export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
export const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });

/** "2027-03-08 07:30" in the phone's own time. Returns null if it is not a real date. */
export function parseWhen(text: string): string | null {
  const m = text.trim().match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})$/);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const date = new Date(y, mo - 1, d, h, mi);
  const same = date.getMonth() === mo - 1 && date.getDate() === d && date.getHours() === h && date.getMinutes() === mi;
  return same ? date.toISOString() : null;
}

/** Runs a Supabase call and shows any error. Returns true when it worked. */
export async function run(call: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await call;
  if (error) Alert.alert('Could not do that', error.message);
  return !error;
}

/** Loads data now, on pull-to-refresh, and every few seconds. */
export function useLoad(load: () => Promise<void>, everyMs = 8000) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    load();
    const t = setInterval(load, everyMs);
    return () => clearInterval(t);
  }, [load, everyMs]);
  const refresh = useCallback(async () => { setBusy(true); await load(); setBusy(false); }, [load]);
  return { busy, refresh };
}

export function Screen({ children, busy = false, onRefresh }: { children: ReactNode; busy?: boolean; onRefresh?: () => void }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh && <RefreshControl refreshing={busy} onRefresh={onRefresh} tintColor={c.brand} />}>
      {children}
    </ScrollView>
  );
}
export const Card = ({ children }: { children: ReactNode }) => <View style={s.card}>{children}</View>;
export const Title = ({ children }: { children: ReactNode }) => <Text style={s.title}>{children}</Text>;
export const Line = ({ children, dim }: { children: ReactNode; dim?: boolean }) => (
  <Text style={[s.line, dim && { color: c.dim }]}>{children}</Text>
);
export const Input = (p: TextInputProps) => <TextInput placeholderTextColor={c.dim} {...p} style={s.input} />;
export const Logo = ({ width }: { width: number }) => (
  <Image source={require('../assets/owa-wordmark.png')} accessibilityLabel="Ówà" resizeMode="contain"
    style={{ width, height: width * RATIO }} />
);
export const Row = ({ children }: { children: ReactNode }) => <View style={s.row}>{children}</View>;

/** Pickup and drop-off, one under the other. */
export const Route = ({ from, to }: { from: string; to: string }) => (
  <View style={{ gap: 6 }}>
    <Text style={s.place}><Text style={{ color: c.brand }}>●  </Text>{from}</Text>
    <Text style={s.place}><Text style={{ color: c.text }}>■  </Text>{to}</Text>
  </View>
);
export const Price = ({ amount, note }: { amount: number; note?: string }) => (
  <Text style={s.price}>{naira(amount)}{note && <Text style={s.note}> {note}</Text>}</Text>
);
export const Badge = ({ label }: { label: string }) => {
  const live = label === 'accepted' || label === 'booked' || label === 'approved';
  return (
    <View style={[s.badge, live && { backgroundColor: c.brand }]}>
      <Text style={[s.badgeText, live && { color: c.text }]}>{label.toUpperCase()}</Text>
    </View>
  );
};

type ButtonProps = { label: string; onPress: () => unknown; plain?: boolean; small?: boolean; danger?: boolean };
export function Button({ label, onPress, plain, small, danger }: ButtonProps) {
  const [busy, setBusy] = useState(false);
  const press = async () => { setBusy(true); try { await onPress(); } finally { setBusy(false); } };
  return (
    <Pressable accessibilityRole="button" disabled={busy} onPress={press}
      style={({ pressed }) => [s.button, plain && s.plain, danger && { borderColor: c.danger },
        small && s.small, (busy || pressed) && { opacity: 0.6 }]}>
      <Text style={[s.buttonText, danger && { color: c.danger }, small && { fontSize: 13 }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { padding: 18, gap: 14, paddingBottom: 32 },
  card: { backgroundColor: c.card, borderRadius: 22, padding: 18, gap: 12, elevation: 3,
    shadowColor: c.text, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  title: { color: c.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  line: { color: c.text, fontSize: 15, lineHeight: 21 },
  input: { backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: c.line },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  place: { color: c.text, fontSize: 16, fontWeight: '600' },
  price: { color: c.text, fontSize: 22, fontWeight: '800' },
  note: { color: c.dim, fontSize: 13, fontWeight: '500' },
  badge: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: c.soft },
  badgeText: { color: c.text, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  button: { backgroundColor: c.brand, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: c.brand },
  plain: { backgroundColor: c.card, borderColor: c.line },
  small: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 99, flexGrow: 1 },
  buttonText: { color: c.text, fontWeight: '800', fontSize: 16 },
});
