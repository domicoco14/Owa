-- Add two-sided negotiation state to existing ride requests.
ALTER TABLE public.ride_requests
  ADD COLUMN IF NOT EXISTS selected_driver_id UUID,
  ADD COLUMN IF NOT EXISTS selected_driver_name TEXT,
  ADD COLUMN IF NOT EXISTS negotiation_fare NUMERIC,
  ADD COLUMN IF NOT EXISTS passenger_accepted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS driver_accepted BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.ride_negotiation_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_request_id UUID NOT NULL REFERENCES public.ride_requests(id) ON DELETE CASCADE,
  driver_id UUID,
  driver_name TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('PASSENGER', 'DRIVER')),
  amount NUMERIC NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACCEPTED', 'DECLINED', 'SUPERSEDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ride_negotiation_offers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read ride negotiation offers" ON public.ride_negotiation_offers;
CREATE POLICY "Allow read ride negotiation offers" ON public.ride_negotiation_offers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert ride negotiation offers" ON public.ride_negotiation_offers;
CREATE POLICY "Allow insert ride negotiation offers" ON public.ride_negotiation_offers FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update ride negotiation offers" ON public.ride_negotiation_offers;
CREATE POLICY "Allow update ride negotiation offers" ON public.ride_negotiation_offers FOR UPDATE USING (true);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'ride_negotiation_offers'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_negotiation_offers;
  END IF;
END $$;