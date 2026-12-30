import { useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../supabase';
import { Button, Input, run, Screen, Title } from '../ui';

export type Me = { id: string; full_name: string; phone: string };

export default function Profile({ me, onSaved }: { me: Me | null; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(me?.full_name ?? '');
  const [phone, setPhone] = useState(me?.phone ?? '');
  const save = async () => {
    if (await run(supabase.rpc('save_profile', { p_name: name, p_phone: phone.replace(/\s/g, '') }))) await onSaved();
  };
  const remove = () =>
    Alert.alert('Delete your account?', 'This cannot be undone.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        if (await run(supabase.rpc('delete_my_account'))) await supabase.auth.signOut({ scope: 'local' });
      } },
    ]);
  return (
    <Screen>
      <Title>{me ? 'Your profile' : 'Tell us who you are'}</Title>
      <Input placeholder="Full name" value={name} onChangeText={setName} />
      <Input placeholder="Phone number, e.g. 08012345678" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <Button label="Save" onPress={save} />
      {me && <Button plain label="Sign out" onPress={() => supabase.auth.signOut()} />}
      {me && <Button plain label="Delete my account" onPress={remove} />}
    </Screen>
  );
}
