import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { supabase } from '../supabase';
import { Button, Card, Input, Line, run, Screen, Title, useLoad } from '../ui';

type Msg = { id: number; sender_id: string; body: string };

export default function Chat({ rideId, myId, onBack }: { rideId: string; myId: string; onBack: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [other, setOther] = useState<{ full_name: string; phone: string } | null>(null);
  const [text, setText] = useState('');
  const load = useCallback(async () => {
    const [m, p] = await Promise.all([
      supabase.from('messages').select('id,sender_id,body').eq('request_id', rideId).order('id'),
      supabase.rpc('ride_contact', { p_request: rideId }),
    ]);
    if (m.data) setMsgs(m.data);
    if (p.data) setOther(p.data[0] ?? null);
  }, [rideId]);
  const { busy, refresh } = useLoad(load, 3000);
  const send = async () => {
    if (text.trim() && (await run(supabase.rpc('send_message', { p_request: rideId, p_body: text })))) {
      setText('');
      await load();
    }
  };
  return (
    <Screen busy={busy} onRefresh={refresh}>
      <Button plain label="Back" onPress={onBack} />
      <Title>{other?.full_name ?? 'Chat'}</Title>
      {other && <Button label={`Call ${other.phone}`} onPress={() => Linking.openURL(`tel:${other.phone}`)} />}
      {msgs.map((m) => (
        <Card key={m.id}>
          <Line dim>{m.sender_id === myId ? 'You' : other?.full_name ?? 'Them'}</Line>
          <Line>{m.body}</Line>
        </Card>
      ))}
      <Input placeholder="Message" value={text} onChangeText={setText} />
      <Button label="Send" onPress={send} />
    </Screen>
  );
}
