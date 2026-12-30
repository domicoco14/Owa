# Ówà

A mobile app (Android and iPhone) for carpooling and fare-offer rides in Nigeria.

## What works in this code
- Email sign-up and sign-in, profile
- Driver application, and approval by an admin inside the app
- Ride requests (now or later), driver price offers, accept, cancel, finish
- Carpool trips: post, book one seat, cancel
- Phone calls between matched people, chat on rides and carpool trips
- Ratings for finished private rides, reports, share trip, call 112
- Admin: close reports and suspend accounts
- Account deletion

It type-checks and bundles for Android, and the database rules have local tests.
**It has not yet been run on a phone or against a live Supabase project.**

## Not built yet
Split ride, live map tracking, Paystack, BVN and licence checks, phone (SMS) sign-in,
carpool ratings, showing ratings to others, notifications, and a separate admin website.

## Setup
1. Create a **new** project at supabase.com (new keys, clean database).
2. In its SQL Editor, run `supabase/migrations/0001_owa_mobile.sql`,
   then `supabase/migrations/0002_safety.sql`.
3. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in the project URL and public key.
4. In `apps/mobile`: run `npm install`, then `npm start`, and open it with Expo Go.
5. To make yourself an admin, sign up in the app, find your user ID in Supabase under
   Authentication, then run: `insert into public.admins values ('YOUR-USER-ID');`

Cloud builds with EAS read `.env` values only if you also add them as EAS environment variables.

## Old website and old database
The website was removed from this branch; it is still in the Git history.
- Run `supabase/lockdown_old_project.sql` in the **old** project to close public access
  (the old website stops working). Storage buckets are not covered: check them by hand.
- Old passwords and keys are still in the public history. Change or delete them, or delete
  the old project once you have saved anything you need. Restrict or delete the Google Maps keys.

## Checking the database rules
On an empty local Postgres database, run `supabase/tests/stub.sql`, then both migrations,
then `supabase/tests/access_test.sql` and `supabase/tests/safety_test.sql`.

## Before launch
Confirm the app ID (`com.owa.ryde` here; an older config used `com.owa.ride`), and have a
developer review the security.
