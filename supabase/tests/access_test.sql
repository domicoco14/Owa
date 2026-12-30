\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),
 ('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d');
insert into public.admins values ('00000000-0000-0000-0000-00000000000d');

-- expect_fail(sql): raises if the statement succeeds
create function pg_temp.expect_fail(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then return; end;
  raise exception 'SHOULD HAVE FAILED: %', q;
end $$;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok - %', what; end $$;

set role authenticated;
-- A passenger, B driver, C stranger, D admin
set test.uid='00000000-0000-0000-0000-00000000000a'; select save_profile('Ada Passenger','08000000001');
set test.uid='00000000-0000-0000-0000-00000000000b'; select save_profile('Bayo Driver','08000000002');
select apply_as_driver('LAG12345','Toyota Corolla','ABC123XY');
select pg_temp.expect_fail($q$ select review_driver('00000000-0000-0000-0000-00000000000b', true) $q$);
select pg_temp.expect_fail($q$ update driver_applications set status='approved' $q$);
select pg_temp.expect_fail($q$ select post_trip('Yaba','Lekki', now()+interval '1 day', 2, 1500) $q$);
select pg_temp.expect_fail($q$ insert into admins values (auth.uid()) $q$);
set test.uid='00000000-0000-0000-0000-00000000000c'; select save_profile('Chi Stranger','08000000003');
select pg_temp.check((select count(*) from driver_applications)=0, 'stranger sees no applications');
select pg_temp.check((select count(*) from profiles)=1, 'stranger sees only own profile');
set test.uid='00000000-0000-0000-0000-00000000000d';
select review_driver('00000000-0000-0000-0000-00000000000b', true);

set test.uid='00000000-0000-0000-0000-00000000000a';
select request_ride('Yaba bus stop','Ikeja City Mall', 2500) as rid \gset
set test.uid='00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select count(*) from ride_requests)=0, 'non-driver cannot see open rides');
select pg_temp.expect_fail(format('select make_offer(%L, 2000)', :'rid'));
set test.uid='00000000-0000-0000-0000-00000000000b';
select make_offer(:'rid', 3000);
select id as oid from fare_offers \gset
select pg_temp.expect_fail(format('select accept_offer(%L, 3000)', :'oid'));
select make_offer(:'rid', 3500);
set test.uid='00000000-0000-0000-0000-00000000000a';
select pg_temp.expect_fail(format('select accept_offer(%L, 3000)', :'oid'));
select accept_offer(:'oid', 3500);
select pg_temp.check((select phone from ride_contact(:'rid'))='08000000002', 'passenger gets driver phone');
select send_message(:'rid', 'I am outside');
set test.uid='00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select count(*) from messages)=0, 'stranger sees no chat');
select pg_temp.check((select count(*) from ride_contact(:'rid'))=0, 'stranger gets no phone');
select pg_temp.expect_fail(format('select cancel_ride(%L)', :'rid'));
select pg_temp.expect_fail(format('select send_message(%L, ''hi'')', :'rid'));

set test.uid='00000000-0000-0000-0000-00000000000b';
select complete_ride(:'rid');
select post_trip('Yaba','Lekki', now()+interval '1 day', 2, 1500) as tid \gset
select pg_temp.expect_fail(format('select book_seat(%L)', :'tid'));
set test.uid='00000000-0000-0000-0000-00000000000a';
select pg_temp.expect_fail(format('select book_seat(%L, 3)', :'tid'));
select book_seat(:'tid', 2);
select pg_temp.check((select phone from trip_contacts(:'tid'))='08000000002', 'booked passenger gets driver phone');
select pg_temp.check((select seats_left=0 and booked from list_trips() where id=:'tid'), 'trip list shows my booking');
set test.uid='00000000-0000-0000-0000-00000000000c';
select pg_temp.check(seats_left(:'tid')=0, 'no seats left');
select pg_temp.expect_fail(format('select book_seat(%L)', :'tid'));
select pg_temp.check((select count(*) from bookings)=0, 'stranger sees no bookings');
select pg_temp.check((select count(*) from trip_contacts(:'tid'))=0, 'stranger gets no trip phones');
select pg_temp.check((select count(*) from offers_for(:'rid'))=0, 'stranger sees no offers');
select pg_temp.expect_fail(format('select close_trip(%L, true)', :'tid'));

reset role; set role anon; set test.uid='';
select pg_temp.expect_fail('select * from profiles');
select pg_temp.expect_fail('select * from trips');
select pg_temp.expect_fail($q$ select request_ride('aaa','bbb',500) $q$);
reset role;
\echo ALL ACCESS TESTS PASSED
