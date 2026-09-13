-- ====================================================================
-- ÓWÀ MOBILITY PLATFORM — SUPABASE DATABASE MIGRATION SCRIPT
-- Run this in your Supabase Dashboard SQL Editor (https://supabase.com/dashboard)
-- ====================================================================

-- 1. Create or update ride_requests table
CREATE TABLE IF NOT EXISTS public.ride_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    passenger_id UUID,
    passenger_name TEXT NOT NULL,
    passenger_phone TEXT,
    pickup_address TEXT NOT NULL,
    dropoff_address TEXT NOT NULL,
    pickup_lat DOUBLE PRECISION,
    pickup_lng DOUBLE PRECISION,
    dropoff_lat DOUBLE PRECISION,
    dropoff_lng DOUBLE PRECISION,
    offered_fare NUMERIC NOT NULL,
    status TEXT NOT NULL DEFAULT 'SEARCHING', -- 'SEARCHING', 'ACCEPTED', 'IN_PROGRESS', 'CANCELLED', 'COMPLETED'
    accepted_driver_id UUID,
    accepted_driver_name TEXT,
    accepted_driver_phone TEXT,
    accepted_driver_vehicle TEXT,
    accepted_driver_plate TEXT,
    accepted_fare NUMERIC,
    selected_driver_id UUID,
    selected_driver_name TEXT,
    negotiation_fare NUMERIC,
    passenger_accepted BOOLEAN NOT NULL DEFAULT false,
    driver_accepted BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure passenger_phone column exists if table was created previously
ALTER TABLE public.ride_requests ADD COLUMN IF NOT EXISTS passenger_phone TEXT;
ALTER TABLE public.ride_requests ADD COLUMN IF NOT EXISTS selected_driver_id UUID;
ALTER TABLE public.ride_requests ADD COLUMN IF NOT EXISTS selected_driver_name TEXT;
ALTER TABLE public.ride_requests ADD COLUMN IF NOT EXISTS negotiation_fare NUMERIC;
ALTER TABLE public.ride_requests ADD COLUMN IF NOT EXISTS passenger_accepted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.ride_requests ADD COLUMN IF NOT EXISTS driver_accepted BOOLEAN NOT NULL DEFAULT false;

-- Remove strict foreign key constraints to allow flexible user auth IDs
ALTER TABLE public.ride_requests DROP CONSTRAINT IF EXISTS ride_requests_passenger_id_fkey;
ALTER TABLE public.ride_requests DROP CONSTRAINT IF EXISTS ride_requests_accepted_driver_id_fkey;

-- 2. Create ride_bids table
CREATE TABLE IF NOT EXISTS public.ride_bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_request_id UUID REFERENCES public.ride_requests(id) ON DELETE CASCADE,
    driver_id UUID,
    driver_name TEXT NOT NULL,
    driver_phone TEXT,
    bid_amount NUMERIC NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ride_bids ADD COLUMN IF NOT EXISTS driver_phone TEXT;
ALTER TABLE public.ride_bids DROP CONSTRAINT IF EXISTS ride_bids_driver_id_fkey;

-- 3. Create driver_locations table for live GPS tracking
CREATE TABLE IF NOT EXISTS public.driver_locations (
    driver_id UUID PRIMARY KEY,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    heading DOUBLE PRECISION,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.driver_locations DROP CONSTRAINT IF EXISTS driver_locations_driver_id_fkey;

-- 4. Create driver_applications table for admin queue verification
CREATE TABLE IF NOT EXISTS public.driver_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone_number TEXT,
    nin TEXT,
    bvn TEXT,
    license_number TEXT,
    vehicle_make_model TEXT,
    vehicle_year TEXT,
    vehicle_color TEXT,
    plate_number TEXT,
    bank_name TEXT,
    account_number TEXT,
    account_name TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'VERIFIED', 'REJECTED'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.driver_applications DROP CONSTRAINT IF EXISTS driver_applications_user_id_fkey;

-- 5. Create ride_messages table for In-Ride WhatsApp-Style Chat (Passenger ↔ Driver)
CREATE TABLE IF NOT EXISTS public.ride_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_request_id UUID REFERENCES public.ride_requests(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL DEFAULT 'PASSENGER', -- 'PASSENGER' or 'DRIVER'
    message_text TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ride_messages DROP CONSTRAINT IF EXISTS ride_messages_ride_request_id_fkey;

-- 6. Negotiation offer history for unlimited passenger/driver counters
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

-- 7. Enable Row Level Security (RLS)
ALTER TABLE public.ride_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read ride negotiation offers" ON public.ride_negotiation_offers;
CREATE POLICY "Allow read ride negotiation offers" ON public.ride_negotiation_offers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert ride negotiation offers" ON public.ride_negotiation_offers;
CREATE POLICY "Allow insert ride negotiation offers" ON public.ride_negotiation_offers FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update ride negotiation offers" ON public.ride_negotiation_offers;
CREATE POLICY "Allow update ride negotiation offers" ON public.ride_negotiation_offers FOR UPDATE USING (true);

-- 8. Create RLS Policies for real-time access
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

DROP POLICY IF EXISTS "Allow delete ride_requests" ON public.ride_requests;
CREATE POLICY "Allow delete ride_requests" ON public.ride_requests FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow delete ride_bids" ON public.ride_bids;
CREATE POLICY "Allow delete ride_bids" ON public.ride_bids FOR DELETE USING (true);

-- Driver Location RLS: Broad SELECT for live passenger tracking, ALL for driver upsert
DROP POLICY IF EXISTS "Allow read driver_locations" ON public.driver_locations;
CREATE POLICY "Allow read driver_locations" ON public.driver_locations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow write driver_locations" ON public.driver_locations;
CREATE POLICY "Allow write driver_locations" ON public.driver_locations FOR ALL USING (true) WITH CHECK (true);

-- Driver Applications RLS: Broad SELECT, INSERT, UPDATE for Admin verification
DROP POLICY IF EXISTS "Allow read driver_applications" ON public.driver_applications;
CREATE POLICY "Allow read driver_applications" ON public.driver_applications FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert driver_applications" ON public.driver_applications;
CREATE POLICY "Allow insert driver_applications" ON public.driver_applications FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update driver_applications" ON public.driver_applications;
CREATE POLICY "Allow update driver_applications" ON public.driver_applications FOR UPDATE USING (true);

-- Ride Messages RLS: Broad SELECT, INSERT, UPDATE for active in-ride chat
DROP POLICY IF EXISTS "Allow read ride_messages" ON public.ride_messages;
CREATE POLICY "Allow read ride_messages" ON public.ride_messages FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert ride_messages" ON public.ride_messages;
CREATE POLICY "Allow insert ride_messages" ON public.ride_messages FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update ride_messages" ON public.ride_messages;
CREATE POLICY "Allow update ride_messages" ON public.ride_messages FOR UPDATE USING (true);

-- 9. Enable Supabase Realtime for ride_requests, ride_bids, driver_locations, driver_applications, ride_messages, and negotiation offers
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

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'driver_locations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_locations;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'driver_applications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_applications;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'ride_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'ride_negotiation_offers'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ride_negotiation_offers;
  END IF;
END $$;
