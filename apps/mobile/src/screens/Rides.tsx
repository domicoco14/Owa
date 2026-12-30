import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { supabase } from '../supabase';
import { Badge, Button, c, Card, Input, Line, naira, parseWhen, Price, Route, Row, run, Screen, Title, useLoad, when } from '../ui';
import { Safety } from '../safety';
import Chat from './Chat';

type Ride = { id: string; passenger_id: string; driver_id: string | null; pickup: string; dropoff: string;
  offered_fare: number; agreed_fare: number | null; scheduled_for: string | null; status: string };
type Offer = { id: string; amount: number; driver_name: string; vehicle: string; plate_number: string };

export default function Rides({ myId, isDriver }: { myId: string; isDriver: boolean }) {
  const [rides, setRides] = useState<Ride[]>([]);
  const [offers, setOffers] = useState<Record<string, Offer[]>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [chat, setChat] = useState<string | null>(null);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [fare, setFare] = useState('');
  const [later, setLater] = useState('');
  const [rated, setRated] = useState<string[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase.from('ride_requests').select('*')
      .in('status', ['open', 'accepted', 'completed']).order('created_at', { ascending: false }).limit(30);
    if (!data) return;
    setRides(data);
    const done = await supabase.from('ratings').select('request_id');
    if (done.data) setRated(done.data.map((x) => x.request_id));
    const mine = data.filter((r) => r.passenger_id === myId && r.status === 'open');
    const results = await Promise.all(mine.map((r) => supabase.rpc('offers_for', { p_request: r.id })));
    setOffers(Object.fromEntries(mine.map((r, i) => [r.id, results[i].data ?? []])));
  }, [myId]);
  const { busy, refresh } = useLoad(load);

  const act = async (fn: string, args: object) => { await run(supabase.rpc(fn, args)); await load(); };

  const request = async () => {
    const at = later.trim() ? parseWhen(later) : null;
    if (later.trim() && !at) return Alert.alert('Check the time', 'Use this form: 2027-03-08 07:30');
    if (!/^\d+$/.test(fare)) return Alert.alert('Check the fare', 'Type a whole number of naira.');
    if (await run(supabase.rpc('request_ride', { p_pickup: pickup, p_dropoff: dropoff, p_fare: Number(fare), p_when: at }))) {
      setPickup(''); setDropoff(''); setFare(''); setLater('');
      await load();
    }
  };

  if (chat) return <Chat rideId={chat} myId={myId} onBack={() => setChat(null)} />;

  return (
    <Screen busy={busy} onRefresh={refresh}>
      <View style={{ backgroundColor: c.text, borderRadius: 24, padding: 18, gap: 10 }}>
      <Text style={{ color: c.brand, fontSize: 26, fontWeight: '900' }}>Where are you going?</Text>
      <Input placeholder="Pickup" value={pickup} onChangeText={setPickup} />
      <Input placeholder="Drop-off" value={dropoff} onChangeText={setDropoff} />
      <Input placeholder="Your fare (₦)" keyboardType="number-pad" value={fare} onChangeText={setFare} />
      <Input placeholder="Later? 2027-03-08 07:30 (optional)" value={later} onChangeText={setLater} />
      <Button label="Find a driver" onPress={request} />
      </View>

      <Title>{isDriver ? 'Rides and requests' : 'Your rides'}</Title>
      {rides.length === 0 && <Line dim>Nothing here yet.</Line>}
      {rides.map((r) => {
        const mine = r.passenger_id === myId;
        return (
          <Card key={r.id}>
            <Row>
              <Price amount={r.agreed_fare ?? r.offered_fare} note={r.agreed_fare ? 'agreed' : 'offered'} />
              <Badge label={r.status} />
            </Row>
            <Route from={r.pickup} to={r.dropoff} />
            {r.scheduled_for && <Line dim>Leaving {when(r.scheduled_for)}</Line>}
            {mine && r.status === 'open' && (offers[r.id] ?? []).map((o) => (
              <Card key={o.id}>
                <Line>{o.driver_name} asks {naira(o.amount)}</Line>
                <Line dim>{o.vehicle} · {o.plate_number}</Line>
                <Button label="Accept" onPress={() => act('accept_offer', { p_offer: o.id, p_amount: o.amount })} />
              </Card>
            ))}
            {!mine && r.status === 'open' && (
              <>
                <Input placeholder={`Your price (they offer ${r.offered_fare})`} keyboardType="number-pad"
                  value={amounts[r.id] ?? ''} onChangeText={(v) => setAmounts({ ...amounts, [r.id]: v })} />
                <Button label="Send offer" onPress={() =>
                  act('make_offer', { p_request: r.id, p_amount: Number(amounts[r.id] || r.offered_fare) })} />
              </>
            )}
            {r.status === 'accepted' && <Button label="Call or chat" onPress={() => setChat(r.id)} />}
            {r.status === 'accepted' && r.driver_id === myId && (
              <Button plain label="Ride finished" onPress={() => act('complete_ride', { p_request: r.id })} />
            )}
            {(r.status === 'open' || r.status === 'accepted') && (mine || r.driver_id === myId) && (
              <Button plain label="Cancel ride" onPress={() => act('cancel_ride', { p_request: r.id })} />
            )}
            {r.status === 'completed' && !rated.includes(r.id) && (
              <>
                <Line dim>Rate this ride</Line>
                <Row>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Button key={n} small plain label={`${n} ★`} onPress={() => act('rate_ride', { p_request: r.id, p_stars: n })} />
                  ))}
                </Row>
              </>
            )}
            {(r.status === 'accepted' || r.status === 'completed') && (
              <Safety rideId={r.id} summary={`${r.pickup} to ${r.dropoff}`} />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
