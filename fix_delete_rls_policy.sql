-- Allow public delete policy on ride_requests and ride_bids
DROP POLICY IF EXISTS "Allow public delete ride_requests" ON public.ride_requests;
CREATE POLICY "Allow public delete ride_requests" 
ON public.ride_requests FOR DELETE 
TO public 
USING (true);

DROP POLICY IF EXISTS "Allow public delete ride_bids" ON public.ride_bids;
CREATE POLICY "Allow public delete ride_bids" 
ON public.ride_bids FOR DELETE 
TO public 
USING (true);

NOTIFY pgrst, 'reload schema';
