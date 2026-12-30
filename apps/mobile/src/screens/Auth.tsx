import { useState } from 'react';
import { Alert, Image } from 'react-native';
import { supabase } from '../supabase';
import { Button, Input, Line, Screen, Title } from '../ui';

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
      <Image source={require('../../assets/owa-logo.png')} style={{ width: 140, height: 140, alignSelf: 'center' }} resizeMode="contain" />
      <Title>{joining ? 'Create your account' : 'Sign in to Ówà'}</Title>
      <Input placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Input placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
      <Button label={joining ? 'Create account' : 'Sign in'} onPress={submit} />
      <Button plain label={joining ? 'I already have an account' : 'New here? Create an account'} onPress={() => setJoining(!joining)} />
      <Line dim>Phone number sign-in needs a paid SMS provider and will be added later.</Line>
    </Screen>
  );
}
