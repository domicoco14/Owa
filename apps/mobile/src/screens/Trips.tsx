import { useCallback, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { supabase } from '../supabase';
import { Badge, Button, Card, Input, Line, parseWhen, Price, Route, Row, run, Screen, Title, useLoad, when } from '../ui';
import { Safety } from '../safety';
import Chat from './Chat';

type Trip = { id: string; origin: string; destination: string; departs_at: string; price_per_seat: number;
  seats_left: number; driver_name: string; vehicle: string; mine: boolean; booked: boolean };
type Contact = { full_name: string; phone: string; seats: number | null };

export default function Trips({ myId, isDriver }: { myId: string; isDriver: boolean }) {
  const [chat, setChat] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [contacts, setContacts] = useState<Record<string, Contact[]>>({});
  const [f, setF] = useState({ origin: '', destination: '', at: '', seats: '', price: '' });

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('list_trips');
    if (!data) return;
    const list = data as Trip[];
    setTrips(list);
    const joined = list.filter((t) => t.mine || t.booked);
    const results = await Promise.all(joined.map((t) => supabase.rpc('trip_contacts', { p_trip: t.id })));
    setContacts(Object.fromEntries(joined.map((t, i) => [t.id, results[i].data ?? []])));
  }, []);
  const { busy, refresh } = useLoad(load);
  const act = async (fn: string, args: object) => { await run(supabase.rpc(fn, args)); await load(); };

  const post = async () => {
    const at = parseWhen(f.at);
    if (!at) return Alert.alert('Check the time', 'Use this form: 2027-03-08 07:30');
    if (!/^\d+$/.test(f.seats) || !/^\d+$/.test(f.price)) return Alert.alert('Check seats and price', 'Use whole numbers.');
    if (await run(supabase.rpc('post_trip', { p_origin: f.origin, p_destination: f.destination, p_departs: at,
      p_seats: Number(f.seats), p_price: Number(f.price) }))) {
      setF({ origin: '', destination: '', at: '', seats: '', price: '' });
      await load();
    }
  };

  if (chat) return <Chat tripId={chat} myId={myId} onBack={() => setChat(null)} />;

  return (
    <Screen busy={busy} onRefresh={refresh}>
      {isDriver && (
        <Button plain label={posting ? 'Close' : '+  Post a trip'} onPress={() => setPosting(!posting)} />
      )}
      {isDriver && posting && (
        <Card>
          <Title>Post a carpool trip</Title>
          <Input placeholder="From" value={f.origin} onChangeText={(origin) => setF({ ...f, origin })} />
          <Input placeholder="To" value={f.destination} onChangeText={(destination) => setF({ ...f, destination })} />
          <Input placeholder="Leaving: 2027-03-08 07:30" value={f.at} onChangeText={(at) => setF({ ...f, at })} />
          <Input placeholder="Seats" keyboardType="number-pad" value={f.seats} onChangeText={(seats) => setF({ ...f, seats })} />
          <Input placeholder="Price per seat (₦)" keyboardType="number-pad" value={f.price} onChangeText={(price) => setF({ ...f, price })} />
          <Button label="Post trip" onPress={post} />
        </Card>
      )}
      <Title>Carpool trips</Title>
      {trips.length === 0 && <Line dim>No trips yet.</Line>}
      {trips.map((t) => (
        <Card key={t.id}>
          <Row>
            <Price amount={t.price_per_seat} note="a seat" />
            <Badge label={t.mine ? 'your trip' : t.booked ? 'booked' : t.seats_left ? `${t.seats_left} left` : 'full'} />
          </Row>
          <Route from={t.origin} to={t.destination} />
          <Line dim>{when(t.departs_at)}</Line>
          <Line dim>{t.driver_name} · {t.vehicle}</Line>
          {!t.mine && !t.booked && t.seats_left > 0 && (
            <Button label="Book one seat" onPress={() => act('book_seat', { p_trip: t.id })} />
          )}
          {(contacts[t.id] ?? []).map((p) => (
            <Button key={p.phone} plain label={`Call ${p.full_name}${p.seats ? ` (${p.seats} seat)` : ''}`}
              onPress={() => Linking.openURL(`tel:${p.phone}`)} />
          ))}
          {(t.mine || t.booked) && (
            <>
              <Button label="Trip chat" onPress={() => setChat(t.id)} />
              <Safety tripId={t.id} summary={`${t.origin} to ${t.destination}, ${when(t.departs_at)}, driver ${t.driver_name}, ${t.vehicle}`} />
            </>
          )}
          {t.booked && <Button plain label="Cancel my seat" onPress={() => act('cancel_booking', { p_trip: t.id })} />}
          {t.mine && <Button label="Trip finished" onPress={() => act('close_trip', { p_trip: t.id, p_cancel: false })} />}
          {t.mine && <Button plain label="Cancel trip" onPress={() => act('close_trip', { p_trip: t.id, p_cancel: true })} />}
        </Card>
      ))}
    </Screen>
  );
}
