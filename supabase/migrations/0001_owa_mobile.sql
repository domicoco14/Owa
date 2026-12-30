-- Owa mobile app schema. Run on a NEW, empty Supabase project.
-- Rule: the app may only READ tables (filtered by row level security).
-- Every change goes through a function below that checks who is asking.
-- Money is whole naira.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$')
);

-- Add admins by hand in the SQL Editor. The app cannot write here.
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table public.driver_applications (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  license_number text not null check (length(trim(license_number)) >= 5),
  vehicle text not null check (length(trim(vehicle)) >= 3),
  plate_number text not null check (length(trim(plate_number)) >= 5),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  review_note text,
  created_at timestamptz not null default now()
);

-- Private (inDrive-style) rides
create table public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  passenger_id uuid not null references public.profiles(id) on delete cascade,
  pickup text not null check (length(trim(pickup)) >= 3),
  dropoff text not null check (length(trim(dropoff)) >= 3),
  offered_fare integer not null check (offered_fare between 100 and 1000000),
  scheduled_for timestamptz,
  status text not null default 'open' check (status in ('open','accepted','completed','cancelled')),
  driver_id uuid references public.profiles(id),
  agreed_fare integer,
  created_at timestamptz not null default now()
);

create table public.fare_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.ride_requests(id) on delete cascade,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount between 100 and 1000000),
  created_at timestamptz not null default now(),
  unique (request_id, driver_id)
);

-- Carpool trips (scheduled by nature)
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete cascade,
  origin text not null check (length(trim(origin)) >= 3),
  destination text not null check (length(trim(destination)) >= 3),
  departs_at timestamptz not null,
  seats_total integer not null check (seats_total between 1 and 7),
  price_per_seat integer not null check (price_per_seat between 100 and 1000000),
  status text not null default 'open' check (status in ('open','completed','cancelled'))
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  passenger_id uuid not null references public.profiles(id) on delete cascade,
  seats integer not null check (seats between 1 and 7),
  status text not null default 'booked' check (status in ('booked','cancelled'))
);
create unique index one_active_booking on public.bookings (trip_id, passenger_id) where status = 'booked';

create table public.messages (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.ride_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

-- Helpers (security definer avoids policies querying each other in a loop)
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.is_driver() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.driver_applications where user_id = auth.uid() and status = 'approved') $$;

create function public.has_booking(p_trip uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.bookings where trip_id = p_trip and passenger_id = auth.uid()) $$;

create function public.has_active_booking(p_trip uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.bookings where trip_id = p_trip and passenger_id = auth.uid() and status = 'booked') $$;

create function public.drives_trip(p_trip uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.trips where id = p_trip and driver_id = auth.uid()) $$;

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.driver_applications enable row level security;
alter table public.ride_requests enable row level security;
alter table public.fare_offers enable row level security;
alter table public.trips enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;

create policy own_profile on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy own_application on public.driver_applications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy see_requests on public.ride_requests for select to authenticated
  using (passenger_id = auth.uid() or driver_id = auth.uid() or (status = 'open' and public.is_driver()));
create policy see_offers on public.fare_offers for select to authenticated
  using (driver_id = auth.uid() or exists (
    select 1 from public.ride_requests r where r.id = request_id and r.passenger_id = auth.uid()));
create policy see_trips on public.trips for select to authenticated
  using (status = 'open' or driver_id = auth.uid() or public.has_booking(id));
create policy see_bookings on public.bookings for select to authenticated
  using (passenger_id = auth.uid() or public.drives_trip(trip_id));
create policy see_messages on public.messages for select to authenticated
  using (exists (select 1 from public.ride_requests r where r.id = request_id
                 and auth.uid() in (r.passenger_id, r.driver_id)));

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.driver_applications, public.ride_requests,
  public.fare_offers, public.trips, public.bookings, public.messages to authenticated;

-- Actions
create function public.save_profile(p_name text, p_phone text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.profiles values (auth.uid(), trim(p_name), trim(p_phone))
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone;
end $$;

create function public.apply_as_driver(p_license text, p_vehicle text, p_plate text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.driver_applications (user_id, license_number, vehicle, plate_number)
  values (auth.uid(), p_license, p_vehicle, p_plate)
  on conflict (user_id) do update set license_number = excluded.license_number,
    vehicle = excluded.vehicle, plate_number = excluded.plate_number,
    status = 'pending', review_note = null;
end $$;

create function public.review_driver(p_user uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.driver_applications
    set status = case when p_approve then 'approved' else 'rejected' end, review_note = p_note
    where user_id = p_user;
  if not found then raise exception 'No such application'; end if;
end $$;

create function public.request_ride(p_pickup text, p_dropoff text, p_fare integer,
  p_when timestamptz default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if p_when is not null and p_when < now() then raise exception 'Pick a future time'; end if;
  insert into public.ride_requests (passenger_id, pickup, dropoff, offered_fare, scheduled_for)
  values (auth.uid(), p_pickup, p_dropoff, p_fare, p_when) returning id into v_id;
  return v_id;
end $$;

create function public.make_offer(p_request uuid, p_amount integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_driver() then raise exception 'Approved drivers only'; end if;
  perform 1 from public.ride_requests
    where id = p_request and status = 'open' and passenger_id <> auth.uid() for update;
  if not found then raise exception 'Ride is not open'; end if;
  insert into public.fare_offers (request_id, driver_id, amount) values (p_request, auth.uid(), p_amount)
  on conflict (request_id, driver_id) do update set amount = excluded.amount, created_at = now();
end $$;

-- p_amount is the price the passenger saw, so a driver cannot change it just before acceptance.
create function public.accept_offer(p_offer uuid, p_amount integer) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.fare_offers;
begin
  select * into o from public.fare_offers where id = p_offer for update;
  if not found then raise exception 'Offer not found'; end if;
  if o.amount <> p_amount then raise exception 'The driver changed this offer'; end if;
  if not exists (select 1 from public.driver_applications
                 where user_id = o.driver_id and status = 'approved') then
    raise exception 'Driver is no longer approved';
  end if;
  update public.ride_requests set status = 'accepted', driver_id = o.driver_id, agreed_fare = o.amount
    where id = o.request_id and passenger_id = auth.uid() and status = 'open';
  if not found then raise exception 'Ride is not open'; end if;
end $$;

create function public.cancel_ride(p_request uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ride_requests set status = 'cancelled'
    where id = p_request and status in ('open','accepted') and auth.uid() in (passenger_id, driver_id);
  if not found then raise exception 'Cannot cancel this ride'; end if;
end $$;

create function public.complete_ride(p_request uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ride_requests set status = 'completed'
    where id = p_request and status = 'accepted' and driver_id = auth.uid();
  if not found then raise exception 'Only the driver can finish an accepted ride'; end if;
end $$;

create function public.post_trip(p_origin text, p_destination text, p_departs timestamptz,
  p_seats integer, p_price integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.is_driver() then raise exception 'Approved drivers only'; end if;
  if p_departs <= now() then raise exception 'Pick a future time'; end if;
  insert into public.trips (driver_id, origin, destination, departs_at, seats_total, price_per_seat)
  values (auth.uid(), p_origin, p_destination, p_departs, p_seats, p_price) returning id into v_id;
  return v_id;
end $$;

create function public.seats_left(p_trip uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select t.seats_total - coalesce((select sum(seats) from public.bookings
    where trip_id = t.id and status = 'booked'), 0)::integer
  from public.trips t where t.id = p_trip
$$;

create function public.book_seat(p_trip uuid, p_seats integer default 1) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  -- Locking the trip row stops two people taking the last seat.
  perform 1 from public.trips where id = p_trip and status = 'open'
    and departs_at > now() and driver_id <> auth.uid() for update;
  if not found then raise exception 'Trip is not available'; end if;
  if p_seats is null or p_seats < 1 or p_seats > public.seats_left(p_trip) then
    raise exception 'Not enough seats';
  end if;
  insert into public.bookings (trip_id, passenger_id, seats) values (p_trip, auth.uid(), p_seats);
end $$;

create function public.cancel_booking(p_trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.bookings set status = 'cancelled'
    where trip_id = p_trip and passenger_id = auth.uid() and status = 'booked';
  if not found then raise exception 'No booking to cancel'; end if;
end $$;

create function public.send_message(p_request uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.ride_requests where id = p_request and status = 'accepted'
                 and auth.uid() in (passenger_id, driver_id)) then
    raise exception 'Chat opens once a ride is accepted';
  end if;
  insert into public.messages (request_id, sender_id, body) values (p_request, auth.uid(), trim(p_body));
end $$;

-- Name and phone of the other person, only while a ride is accepted.
create function public.ride_contact(p_request uuid) returns table (full_name text, phone text)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.phone from public.ride_requests r
  join public.profiles p on p.id = case when r.passenger_id = auth.uid() then r.driver_id else r.passenger_id end
  where r.id = p_request and r.status = 'accepted' and auth.uid() in (r.passenger_id, r.driver_id)
$$;

-- Offers on my ride, with the driver's name and car.
create function public.offers_for(p_request uuid)
returns table (id uuid, amount integer, driver_name text, vehicle text, plate_number text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.amount, p.full_name, d.vehicle, d.plate_number
  from public.fare_offers o
  join public.ride_requests r on r.id = o.request_id and r.passenger_id = auth.uid()
  join public.profiles p on p.id = o.driver_id
  join public.driver_applications d on d.user_id = o.driver_id and d.status = 'approved'
  where o.request_id = p_request order by o.amount
$$;

create function public.list_trips()
returns table (id uuid, origin text, destination text, departs_at timestamptz, price_per_seat integer,
  seats_left integer, driver_name text, vehicle text, mine boolean, booked boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.origin, t.destination, t.departs_at, t.price_per_seat, public.seats_left(t.id),
    p.full_name, d.vehicle, t.driver_id = auth.uid(), public.has_active_booking(t.id)
  from public.trips t
  join public.profiles p on p.id = t.driver_id
  join public.driver_applications d on d.user_id = t.driver_id and d.status = 'approved'
  where t.status = 'open' and auth.uid() is not null
    and (t.departs_at > now() or t.driver_id = auth.uid() or public.has_active_booking(t.id))
  order by t.departs_at
$$;

-- Passengers see their driver's number; the driver sees booked passengers' numbers.
create function public.trip_contacts(p_trip uuid) returns table (full_name text, phone text, seats integer)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.phone, null::integer from public.trips t
  join public.profiles p on p.id = t.driver_id
  where t.id = p_trip and t.status = 'open' and public.has_active_booking(t.id)
  union all
  select p.full_name, p.phone, b.seats from public.trips t
  join public.bookings b on b.trip_id = t.id and b.status = 'booked'
  join public.profiles p on p.id = b.passenger_id
  where t.id = p_trip and t.status = 'open' and t.driver_id = auth.uid()
$$;

create function public.close_trip(p_trip uuid, p_cancel boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.trips set status = case when p_cancel then 'cancelled' else 'completed' end
    where id = p_trip and driver_id = auth.uid() and status = 'open';
  if not found then raise exception 'Cannot close this trip'; end if;
end $$;

-- Nobody who is signed out can call anything.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
