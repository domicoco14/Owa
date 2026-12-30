import { useCallback, useState } from 'react';
import { supabase } from '../supabase';
import { Button, Card, Line, run, Title, useLoad } from '../ui';

type Report = { id: number; details: string; reported_id: string | null };

/** Open reports and suspended accounts. The database only returns these to admins. */
export default function AdminReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [suspended, setSuspended] = useState<{ user_id: string; profiles: { full_name: string } }[]>([]);
  const load = useCallback(async () => {
    const [r, s] = await Promise.all([
      supabase.from('reports').select('id,details,reported_id').eq('status', 'open').order('id'),
      supabase.from('suspended').select('user_id, profiles(full_name)'),
    ]);
    if (r.data) setReports(r.data);
    if (s.data) setSuspended(s.data as unknown as typeof suspended);
  }, []);
  useLoad(load);
  const act = async (fn: string, args: object) => { await run(supabase.rpc(fn, args)); await load(); };
  return (
    <>
      <Title>Reports</Title>
      {reports.length === 0 && <Line dim>No open reports.</Line>}
      {reports.map((r) => (
        <Card key={r.id}>
          <Line>{r.details}</Line>
          {r.reported_id && (
            <Button plain label="Suspend reported person" onPress={() => act('set_suspended', { p_user: r.reported_id, p_on: true })} />
          )}
          <Button label="Close report" onPress={() => act('close_report', { p_id: r.id })} />
        </Card>
      ))}
      {suspended.map((s) => (
        <Card key={s.user_id}>
          <Line>{s.profiles.full_name} is suspended</Line>
          <Button plain label="Lift suspension" onPress={() => act('set_suspended', { p_user: s.user_id, p_on: false })} />
        </Card>
      ))}
    </>
  );
}
