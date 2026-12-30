-- Run after 0001. Ratings, reports, suspension, carpool chat, account deletion.

create table public.suspended (user_id uuid primary key references public.profiles(id) on delete cascade);

create table public.ratings (
  request_id uuid not null references public.ride_requests(id) on delete cascade,
  rater_id uuid not null references public.profiles(id) on delete cascade,
  ratee_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  primary key (request_id, rater_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references public.profiles(id) on delete set null,
  reported_id uuid references public.profiles(id) on delete set null,
  request_id uuid references public.ride_requests(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  details text not null check (length(trim(details)) between 5 and 2000),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

create table public.trip_messages (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

-- A driver deleting their account must not delete passengers' ride history.
alter table public.ride_requests drop constraint ride_requests_driver_id_fkey,
  add constraint ride_requests_driver_id_fkey foreign key (driver_id)
  references public.profiles(id) on delete set null;

alter table public.suspended enable row level security;
alter table public.ratings enable row level security;
alter table public.reports enable row level security;
alter table public.trip_messages enable row level security;

create policy see_suspended on public.suspended for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy see_ratings on public.ratings for select to authenticated using (rater_id = auth.uid());
create policy see_reports on public.reports for select to authenticated using (public.is_admin());
create policy see_trip_messages on public.trip_messages for select to authenticated
  using (public.drives_trip(trip_id) or public.has_active_booking(trip_id));

revoke all on public.suspended, public.ratings, public.reports, public.trip_messages from anon, authenticated;
grant select on public.suspended, public.ratings, public.reports, public.trip_messages to authenticated;

-- Suspended people cannot create anything new (reports are still allowed).
create function public.block_suspended() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.suspended where user_id = auth.uid()) then
    raise exception 'Your account is suspended';
  end if;
  return new;
end $$;
create trigger no_suspended before insert on public.ride_requests for each row execute function public.block_suspended();
create trigger no_suspended before insert or update on public.fare_offers for each row execute function public.block_suspended();
create trigger no_suspended before insert on public.trips for each row execute function public.block_suspended();
create trigger no_suspended before insert on public.bookings for each row execute function public.block_suspended();
create trigger no_suspended before insert on public.messages for each row execute function public.block_suspended();
create trigger no_suspended before insert on public.trip_messages for each row execute function public.block_suspended();

create function public.set_suspended(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if not p_on then delete from public.suspended where user_id = p_user; return; end if;
  insert into public.suspended values (p_user) on conflict do nothing;
  delete from public.fare_offers where driver_id = p_user;
  update public.ride_requests set status = 'cancelled'
    where status in ('open','accepted') and (passenger_id = p_user or driver_id = p_user);
  update public.trips set status = 'cancelled' where status = 'open' and driver_id = p_user;
  update public.bookings set status = 'cancelled' where status = 'booked' and passenger_id = p_user;
end $$;

create function public.rate_ride(p_request uuid, p_stars integer) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.ride_requests; other uuid;
begin
  select * into r from public.ride_requests where id = p_request and status = 'completed'
    and auth.uid() in (passenger_id, driver_id);
  if not found then raise exception 'You can only rate your finished rides'; end if;
  other := case when r.passenger_id = auth.uid() then r.driver_id else r.passenger_id end;
  insert into public.ratings values (p_request, auth.uid(), other, p_stars);
end $$;

create function public.report_problem(p_details text, p_request uuid default null, p_trip uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare other uuid;
begin
  if p_request is not null then
    select case when passenger_id = auth.uid() then driver_id else passenger_id end into other
      from public.ride_requests where id = p_request and auth.uid() in (passenger_id, driver_id);
    if not found then raise exception 'Not your ride'; end if;
  elsif p_trip is not null then
    if not (public.drives_trip(p_trip) or public.has_booking(p_trip)) then raise exception 'Not your trip'; end if;
    select nullif(driver_id, auth.uid()) into other from public.trips where id = p_trip;
  end if;
  if (select count(*) from public.reports where reporter_id = auth.uid()
      and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Too many reports today. Call support.';
  end if;
  insert into public.reports (reporter_id, reported_id, request_id, trip_id, details)
  values (auth.uid(), other, p_request, p_trip, trim(p_details));
end $$;

create function public.close_report(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.reports set status = 'closed' where id = p_id;
end $$;

create function public.send_trip_message(p_trip uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip and status = 'open')
     or not (public.drives_trip(p_trip) or public.has_active_booking(p_trip)) then
    raise exception 'Chat is for people on this trip';
  end if;
  insert into public.trip_messages (trip_id, sender_id, body) values (p_trip, auth.uid(), trim(p_body));
end $$;

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from public.suspended where user_id = auth.uid()) then
    raise exception 'Contact support to delete a suspended account';
  end if;
  if exists (select 1 from public.ride_requests where status = 'accepted'
             and auth.uid() in (passenger_id, driver_id))
     or exists (select 1 from public.trips t join public.bookings b on b.trip_id = t.id and b.status = 'booked'
             where t.status = 'open' and auth.uid() in (t.driver_id, b.passenger_id)) then
    raise exception 'Finish or cancel your current rides first';
  end if;
  update public.ride_requests set status = 'cancelled' where status = 'open' and passenger_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
