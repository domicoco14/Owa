-- ==============================================================================
-- 🚀 ÓwÀ Mobility Platform — Complete Database Migration & PostgREST Schema Reload
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
-- ==============================================================================

-- 1. Ensure passenger_phone column exists on ride_requests table
ALTER TABLE public.ride_requests 
ADD COLUMN IF NOT EXISTS passenger_phone TEXT;

-- 2. Ensure all related driver & trip columns exist on ride_requests
ALTER TABLE public.ride_requests 
ADD COLUMN IF NOT EXISTS accepted_driver_id UUID,
ADD COLUMN IF NOT EXISTS accepted_driver_name TEXT,
ADD COLUMN IF NOT EXISTS accepted_driver_phone TEXT,
ADD COLUMN IF NOT EXISTS accepted_driver_vehicle TEXT,
ADD COLUMN IF NOT EXISTS accepted_driver_plate TEXT,
ADD COLUMN IF NOT EXISTS accepted_fare NUMERIC;

-- 3. Ensure ride_bids table exists and has necessary columns
CREATE TABLE IF NOT EXISTS public.ride_bids (
    id UUID PRIMARY KEY DEFAULT gen_random_policy_id(),
    ride_request_id UUID REFERENCES public.ride_requests(id) ON DELETE CASCADE,
    driver_id UUID,
    driver_name TEXT,
    driver_phone TEXT,
    bid_amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'PENDING',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Grant Full Permissions to anon and authenticated roles
GRANT ALL ON TABLE public.ride_requests TO anon, authenticated, postgres, service_role;
GRANT ALL ON TABLE public.ride_bids TO anon, authenticated, postgres, service_role;

-- 5. Enable RLS with permissive policies for ride_requests
ALTER TABLE public.ride_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert ride_requests" ON public.ride_requests;
CREATE POLICY "Allow public insert ride_requests" 
ON public.ride_requests FOR INSERT 
TO public 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select ride_requests" ON public.ride_requests;
CREATE POLICY "Allow public select ride_requests" 
ON public.ride_requests FOR SELECT 
TO public 
USING (true);

DROP POLICY IF EXISTS "Allow public update ride_requests" ON public.ride_requests;
CREATE POLICY "Allow public update ride_requests" 
ON public.ride_requests FOR UPDATE 
TO public 
USING (true);

-- 6. Enable RLS with permissive policies for ride_bids
ALTER TABLE public.ride_bids ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert ride_bids" ON public.ride_bids;
CREATE POLICY "Allow public insert ride_bids" 
ON public.ride_bids FOR INSERT 
TO public 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select ride_bids" ON public.ride_bids;
CREATE POLICY "Allow public select ride_bids" 
ON public.ride_bids FOR SELECT 
TO public 
USING (true);

DROP POLICY IF EXISTS "Allow public update ride_bids" ON public.ride_bids;
CREATE POLICY "Allow public update ride_bids" 
ON public.ride_bids FOR UPDATE 
TO public 
USING (true);

-- 7. Force PostgREST to IMMEDIATELY reload schema cache
NOTIFY pgrst, 'reload schema';

SELECT 'SUCCESS: Columns created, permissions granted, RLS updated, and PostgREST schema cache reloaded!' AS status;
