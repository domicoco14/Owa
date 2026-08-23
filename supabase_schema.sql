-- ====================================================================
-- ÓWÀ MOBILITY PLATFORM — SUPABASE DATABASE MIGRATION SCRIPT
-- Run this in your Supabase Dashboard SQL Editor (https://supabase.com/dashboard)
-- ====================================================================

-- 1. Create ride_requests table
CREATE TABLE IF NOT EXISTS public.ride_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    passenger_id UUID,
    passenger_name TEXT NOT NULL,
    pickup_address TEXT NOT NULL,
    dropoff_address TEXT NOT NULL,
    pickup_lat DOUBLE PRECISION,
    pickup_lng DOUBLE PRECISION,
    dropoff_lat DOUBLE PRECISION,
    dropoff_lng DOUBLE PRECISION,
    offered_fare NUMERIC NOT NULL,
    status TEXT NOT NULL DEFAULT 'SEARCHING', -- 'SEARCHING', 'ACCEPTED', 'CANCELLED', 'COMPLETED'
    accepted_driver_id UUID,
    accepted_driver_name TEXT,
    accepted_driver_phone TEXT,
    accepted_driver_vehicle TEXT,
    accepted_driver_plate TEXT,
    accepted_fare NUMERIC,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Remove strict foreign key constraints to allow flexible user auth IDs
ALTER TABLE public.ride_requests DROP CONSTRAINT IF EXISTS ride_requests_passenger_id_fkey;
ALTER TABLE public.ride_requests DROP CONSTRAINT IF EXISTS ride_requests_accepted_driver_id_fkey;

-- 2. Create ride_bids table
CREATE TABLE IF NOT EXISTS public.ride_bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_request_id UUID REFERENCES public.ride_requests(id) ON DELETE CASCADE,
    driver_id UUID,
    driver_name TEXT NOT NULL,
    bid_amount NUMERIC NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ride_bids DROP CONSTRAINT IF EXISTS ride_bids_driver_id_fkey;

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.ride_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_bids ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies for real-time access
DROP POLICY IF EXISTS "Allow read ride_requests" ON public.ride_requests;
CREATE POLICY "Allow read ride_requests" ON public.ride_requests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert ride_requests" ON public.ride_requests;
CREATE POLICY "Allow insert ride_requests" ON public.ride_requests FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update ride_requests" ON public.ride_requests;
CREATE POLICY "Allow update ride_requests" ON public.ride_requests FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow read ride_bids" ON public.ride_bids;
CREATE POLICY "Allow read ride_bids" ON public.ride_bids FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert ride_bids" ON public.ride_bids;
CREATE POLICY "Allow insert ride_bids" ON public.ride_bids FOR INSERT WITH CHECK (true);

-- 5. Enable Supabase Realtime for ride_requests & ride_bids
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'ride_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_requests;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'ride_bids'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_bids;
  END IF;
END $$;
