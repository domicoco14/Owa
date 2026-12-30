import { useState } from 'react';
import { Alert, View } from 'react-native';
import { supabase } from '../supabase';
import { Button, Card, Input, Line, Logo, Screen, Title } from '../ui';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [joining, setJoining] = useState(false);

  const submit = async () => {
    const creds = { email: email.trim(), password };
    const { data, error } = joining ? await supabase.auth.signUp(creds) : await supabase.auth.signInWithPassword(creds);
    if (error) Alert.alert('Could not sign in', error.message);
    else if (joining && !data.session) Alert.alert('Check your email', 'Confirm your address, then sign in.');
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
        <Logo width={230} />
        <Line dim>Share rides. Split costs.</Line>
      </View>
      <Card>
        <Title>{joining ? 'Create your account' : 'Welcome back'}</Title>
        <Input placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
        <Button label={joining ? 'Create account' : 'Sign in'} onPress={submit} />
      </Card>
      <Button plain label={joining ? 'I already have an account' : 'New here? Create an account'} onPress={() => setJoining(!joining)} />
    </Screen>
  );
}
