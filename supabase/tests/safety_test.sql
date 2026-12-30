-- Run after access_test.sql, in the same database.
\set ON_ERROR_STOP on
create function pg_temp.expect_fail(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then return; end;
  raise exception 'SHOULD HAVE FAILED: %', q;
end $$;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok - %', what; end $$;
set role authenticated;
set test.uid='00000000-0000-0000-0000-00000000000a';
select id as rid from ride_requests where status='completed' limit 1 \gset
select id as tid from trips limit 1 \gset
select rate_ride(:'rid', 5);
select pg_temp.expect_fail(format('select rate_ride(%L, 1)', :'rid'));
select report_problem('Driver was rude', :'rid');
select pg_temp.check((select count(*) from reports)=0, 'users cannot read reports');
select send_trip_message(:'tid', 'At the bus stop');
select pg_temp.expect_fail('select delete_my_account()');
select pg_temp.expect_fail($q$ select set_suspended('00000000-0000-0000-0000-00000000000b', true) $q$);
set test.uid='00000000-0000-0000-0000-00000000000c';
select pg_temp.check((select count(*) from trip_messages)=0, 'stranger sees no trip chat');
select pg_temp.expect_fail(format('select send_trip_message(%L, ''hi'')', :'tid'));
select pg_temp.expect_fail(format('select rate_ride(%L, 1)', :'rid'));
select pg_temp.expect_fail(format('select report_problem(''not mine'', %L)', :'rid'));
set test.uid='00000000-0000-0000-0000-00000000000d';
select pg_temp.check((select reported_id from reports)='00000000-0000-0000-0000-00000000000b', 'admin sees who was reported');
select set_suspended('00000000-0000-0000-0000-00000000000b', true);
set test.uid='00000000-0000-0000-0000-00000000000b';
select pg_temp.expect_fail($q$ select post_trip('Yaba','Lekki', now()+interval '1 day', 2, 1500) $q$);
select pg_temp.expect_fail($q$ select request_ride('Yaba','Lekki', 1500) $q$);
select pg_temp.expect_fail('select delete_my_account()');
set test.uid='00000000-0000-0000-0000-00000000000d';
select set_suspended('00000000-0000-0000-0000-00000000000b', false);
set test.uid='00000000-0000-0000-0000-00000000000b';
select delete_my_account();
reset role;
select pg_temp.check((select count(*) from ride_requests where status='completed' and driver_id is null)=1, 'ride history survives driver deletion');
\echo ALL SAFETY TESTS PASSED
