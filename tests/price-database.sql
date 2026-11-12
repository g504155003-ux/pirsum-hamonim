
begin;
insert into price_data.branches values('test','001','001','בדיקת יבוא',null,null,null);
do $$
declare m jsonb; r jsonb; bad jsonb; result jsonb; failed boolean;
begin
 m := '{"chain_id":"test","sub_chain_id":"001","branch_id":"001","kind":"PriceFull","file_name":"PriceFulltest-001-001-20261101-010000.gz","source_time":"2026-11-01T01:00:00","sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","row_count":1}'::jsonb;
 r := '[{"item_code":"00123","item_type":"1","name":"מוצר בדיקה","price":12.5,"unit_qty":"קילוגרם","unit_price":12.5}]'::jsonb;
 result := public.price_import_full(m,r);
 if result->>'status'<>'imported' then raise exception 'initial import failed'; end if;
 result := public.price_import_full(m,r);
 if result->>'status'<>'unchanged' then raise exception 'idempotency failed'; end if;
 bad := m || '{"file_name":"PriceFulltest-001-001-20261102-010000.gz","source_time":"2026-11-02T01:00:00","row_count":2}'::jsonb;
 failed := false;
 begin perform public.price_import_full(bad,r||r); exception when others then failed:=true; end;
 if not failed then raise exception 'duplicate rows were accepted'; end if;
 if (select count(*) from price_data.prices where chain_id='test')<>1 or
 (select price from price_data.prices where chain_id='test')<>12.5 or
 (select count(*) from price_data.source_files where chain_id='test')<>1 then raise exception 'rollback failed'; end if;
 failed := false;
 begin perform public.price_import_full(m||'{"sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}',r);
 exception when others then failed:=true; end;
 if not failed then raise exception 'changed hash accepted'; end if;
 failed := false;
 begin perform public.price_import_full(m||'{"file_name":"PriceFulltest-001-001-20261001-010000.gz","source_time":"2026-10-01T01:00:00"}',r);
 exception when others then failed:=true; end;
 if not failed then raise exception 'older snapshot accepted'; end if;
 if has_function_privilege('anon','public.price_import_full(jsonb,jsonb)','EXECUTE') then raise exception 'anonymous import allowed'; end if;
 if has_schema_privilege('anon','price_data','USAGE') then raise exception 'anonymous schema allowed'; end if;
 -- A newer valid snapshot replaces the prior branch atomically.
 result := public.price_import_full(bad||'{"row_count":1}', '[{"item_code":"00456","item_type":"1","name":"חלופי","price":8}]');
 if (select count(*) from price_data.prices where chain_id='test')<>1 or
 not exists(select 1 from price_data.prices where chain_id='test' and item_code='00456' and price=8)
 then raise exception 'replacement failed'; end if;
 -- An explicitly empty complete promotion file clears obsolete offers.
 m:=m||'{"kind":"PromoFull","file_name":"PromoFulltest-001-001-20261101-010000.gz","row_count":1}';
 r:='[{"promotion_id":"1","description":"בדיקה","starts_at":"2026-11-01T00:00:00+02:00","ends_at":"2026-11-20T23:59:59+02:00","terms":{},"item_codes":["00456"]}]';
 perform public.price_import_full(m,r);
 perform public.price_import_full(m||'{"file_name":"PromoFulltest-001-001-20261102-010000.gz","source_time":"2026-11-02T01:00:00","row_count":0}','[]');
 if exists(select 1 from price_data.promotions where chain_id='test') then raise exception 'empty full promo did not clear stale offers'; end if;
end $$;
select 'passed: initial import, idempotency, rollback, hash mismatch, ordering, permissions, replacement, empty promotions' as result;
rollback;
