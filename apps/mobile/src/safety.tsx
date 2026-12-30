import { useState } from 'react';
import { Alert, Linking, Share } from 'react-native';
import { supabase } from './supabase';
import { Button, Input, run } from './ui';

/** Share trip, emergency call and report, for one ride or carpool trip. */
export function Safety({ rideId, tripId, summary }: { rideId?: string; tripId?: string; summary: string }) {
  const [reporting, setReporting] = useState(false);
  const [details, setDetails] = useState('');
  const report = async () => {
    const args = { p_details: details, p_request: rideId ?? null, p_trip: tripId ?? null };
    if (await run(supabase.rpc('report_problem', args))) {
      setDetails(''); setReporting(false);
      Alert.alert('Report sent', 'This is not monitored live. In an emergency, call 112.');
    }
  };
  return (
    <>
      <Button plain label="Share trip details" onPress={() => Share.share({ message: `My Ówà trip: ${summary}` })} />
      <Button plain label="Emergency: call 112" onPress={() => Linking.openURL('tel:112')} />
      <Button plain label={reporting ? 'Close report' : 'Report a problem'} onPress={() => setReporting(!reporting)} />
      {reporting && (
        <>
          <Input placeholder="What happened?" multiline value={details} onChangeText={setDetails} />
          <Button label="Send report" onPress={report} />
        </>
      )}
    </>
  );
}
