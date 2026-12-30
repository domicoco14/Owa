import Ionicons from '@expo/vector-icons/Ionicons';
import type { Session } from '@supabase/supabase-js';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Auth from './src/screens/Auth';
import Driver, { Application } from './src/screens/Driver';
import Profile, { Me } from './src/screens/Profile';
import Rides from './src/screens/Rides';
import Trips from './src/screens/Trips';
import { configured, supabase } from './src/supabase';
import { Button, c, Line, Logo, Screen } from './src/ui';

const TABS = ['Rides', 'Carpool', 'Drive', 'Profile'] as const;
const ICONS = { Rides: 'car-outline', Carpool: 'people-outline', Drive: 'speedometer-outline', Profile: 'person-outline' } as const;

function Main({ userId }: { userId: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Rides');
  const [me, setMe] = useState<Me | null>(null);
  const [app, setApp] = useState<Application | null>(null);
  const [isAdmin, setAdmin] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(async () => {
    const [p, a, admin] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('driver_applications').select('*').eq('user_id', userId).maybeSingle(),
      supabase.rpc('is_admin'),
    ]);
    if (p.error || a.error) return setState((s) => (s === 'loading' ? 'error' : s));
    setMe(p.data);
    setApp(a.data);
    setAdmin(admin.data === true);
    setState('ready');
  }, [userId]);
  useEffect(() => { load(); }, [load]);

  if (state === 'loading') return <ActivityIndicator style={{ flex: 1 }} color={c.brand} />;
  if (state === 'error')
    return (
      <Screen>
        <Line>Could not connect. Check your internet and try again.</Line>
        <Button label="Try again" onPress={() => { setState('loading'); return load(); }} />
      </Screen>
    );
  if (!me) return <Profile me={null} onSaved={load} />;

  const isDriver = app?.status === 'approved';
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 18, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo width={92} />
        <Text style={{ color: c.text, fontWeight: '700' }}>Hello, {me.full_name.split(' ')[0]}</Text>
      </View>
      <View style={{ flex: 1 }}>
        {tab === 'Rides' && <Rides myId={userId} isDriver={isDriver} />}
        {tab === 'Carpool' && <Trips myId={userId} isDriver={isDriver} />}
        {tab === 'Drive' && <Driver mine={app} isAdmin={isAdmin} onChange={load} />}
        {tab === 'Profile' && <Profile me={me} onSaved={load} />}
      </View>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
        {TABS.map((t) => (
          <Pressable key={t} accessibilityRole="tab" onPress={() => setTab(t)} style={{ flex: 1, padding: 10, alignItems: 'center', gap: 2 }}>
            <View style={{ paddingHorizontal: 18, paddingVertical: 4, borderRadius: 99, backgroundColor: tab === t ? c.brand : 'transparent' }}>
              <Ionicons name={ICONS[t]} size={22} color={tab === t ? c.text : c.dim} />
            </View>
            <Text style={{ color: tab === t ? c.text : c.dim, fontWeight: '700', fontSize: 12 }}>{t}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style="dark" />
        {!configured ? (
          <Screen><Line>Setup needed: add your Supabase address and public key to apps/mobile/.env</Line></Screen>
        ) : session ? (
          <Main key={session.user.id} userId={session.user.id} />
        ) : (
          <Auth />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
