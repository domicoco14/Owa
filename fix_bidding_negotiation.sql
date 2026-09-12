-- Add two-sided negotiation state to existing ride requests.
ALTER TABLE public.ride_requests
  ADD COLUMN IF NOT EXISTS selected_driver_id UUID,
  ADD COLUMN IF NOT EXISTS selected_driver_name TEXT,
  ADD COLUMN IF NOT EXISTS negotiation_fare NUMERIC,
  ADD COLUMN IF NOT EXISTS passenger_accepted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS driver_accepted BOOLEAN NOT NULL DEFAULT false;