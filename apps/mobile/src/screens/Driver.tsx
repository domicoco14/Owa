import { useCallback, useState } from 'react';
import { supabase } from '../supabase';
import { Button, Card, Input, Line, run, Screen, Title, useLoad } from '../ui';
import AdminReports from './Admin';

export type Application = { user_id: string; license_number: string; vehicle: string; plate_number: string;
  status: 'pending' | 'approved' | 'rejected'; review_note: string | null };
type Pending = Application & { profiles: { full_name: string; phone: string } };

export default function Driver({ mine, isAdmin, onChange }: { mine: Application | null; isAdmin: boolean; onChange: () => Promise<void> }) {
  const [license, setLicense] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [plate, setPlate] = useState('');
  const [queue, setQueue] = useState<Pending[]>([]);

  const load = useCallback(async () => {
    await onChange();
    if (!isAdmin) return;
    const { data } = await supabase.from('driver_applications').select('*, profiles(full_name, phone)').eq('status', 'pending');
    if (data) setQueue(data as Pending[]);
  }, [isAdmin, onChange]);
  const { busy, refresh } = useLoad(load);

  const apply = async () => {
    if (await run(supabase.rpc('apply_as_driver', { p_license: license, p_vehicle: vehicle, p_plate: plate }))) await onChange();
  };
  const review = async (user: string, ok: boolean) => {
    await run(supabase.rpc('review_driver', { p_user: user, p_approve: ok }));
    await load();
  };

  return (
    <Screen busy={busy} onRefresh={refresh}>
      <Title>Drive with Ówà</Title>
      {mine && <Line>Your application: {mine.status}</Line>}
      {(!mine || mine.status === 'rejected') && (
        <>
          <Input placeholder="Driver's licence number" autoCapitalize="characters" value={license} onChangeText={setLicense} />
          <Input placeholder="Car, e.g. Toyota Corolla, silver" value={vehicle} onChangeText={setVehicle} />
          <Input placeholder="Plate number" autoCapitalize="characters" value={plate} onChangeText={setPlate} />
          <Button label="Apply" onPress={apply} />
        </>
      )}
      {mine?.status === 'pending' && <Line dim>We will check your documents and inspect the car.</Line>}
      {isAdmin && (
        <>
          <Title>Waiting for approval</Title>
          {queue.length === 0 && <Line dim>No applications waiting.</Line>}
          {queue.map((a) => (
            <Card key={a.user_id}>
              <Line>{a.profiles.full_name} · {a.profiles.phone}</Line>
              <Line dim>Licence {a.license_number}</Line>
              <Line dim>{a.vehicle} · {a.plate_number}</Line>
              <Button label="Approve" onPress={() => review(a.user_id, true)} />
              <Button plain label="Reject" onPress={() => review(a.user_id, false)} />
            </Card>
          ))}
          <AdminReports />
        </>
      )}
    </Screen>
  );
}
