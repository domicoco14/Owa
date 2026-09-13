-- Ówà test reset: remove all ride-related records, but keep users,
-- profiles, driver applications, and verification records.
-- Run this in the Supabase SQL Editor.

BEGIN;

-- ride_requests cascades to ride_bids, ride_messages, and negotiation offers
-- when those tables were created from the project schema.
TRUNCATE TABLE public.ride_requests CASCADE;

-- Locations do not cascade from a ride request because they are keyed by driver.
TRUNCATE TABLE public.driver_locations;

COMMIT;

-- Optional verification:
-- SELECT COUNT(*) AS ride_requests FROM public.ride_requests;
-- SELECT COUNT(*) AS driver_locations FROM public.driver_locations;
-- SELECT COUNT(*) AS ride_bids FROM public.ride_bids;
-- SELECT COUNT(*) AS ride_messages FROM public.ride_messages;
-- SELECT COUNT(*) AS negotiation_offers FROM public.ride_negotiation_offers;

-- Browser cleanup (run separately in DevTools Console for each test browser):
-- Object.keys(localStorage)
--   .filter((key) => key.startsWith('owa_ride_') || key === 'owa_active_ride_requests' || key === 'owa_last_passenger_ride_id')
--   .forEach((key) => localStorage.removeItem(key));
-- location.reload();
