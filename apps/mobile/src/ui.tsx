import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

export const c = { bg: '#0B0F19', card: '#151B2B', text: '#FFFFFF', dim: '#94A3B8', brand: '#C6FF00', danger: '#F87171' };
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

export function Button({ label, onPress, plain }: { label: string; onPress: () => unknown; plain?: boolean }) {
  const [busy, setBusy] = useState(false);
  const press = async () => { setBusy(true); try { await onPress(); } finally { setBusy(false); } };
  return (
    <Pressable accessibilityRole="button" disabled={busy} onPress={press} style={[s.button, plain && s.plain, busy && { opacity: 0.5 }]}>
      <Text style={[s.buttonText, plain && { color: c.brand }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 14, gap: 8 },
  title: { color: c.text, fontSize: 22, fontWeight: '800' },
  line: { color: c.text, fontSize: 15 },
  input: { backgroundColor: c.card, color: c.text, borderRadius: 10, padding: 12, fontSize: 16, borderWidth: 1, borderColor: '#263048' },
  button: { backgroundColor: c.brand, borderRadius: 10, padding: 13, alignItems: 'center' },
  plain: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.brand },
  buttonText: { color: c.bg, fontWeight: '800', fontSize: 16 },
});
