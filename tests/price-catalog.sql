begin;
set local statement_timeout='15s';
do $$
declare code text; typ text; result jsonb; original_count integer;
begin
 select it->>'ItemCode',it->>'ItemType' into code,typ
 from price_data.promotions m,jsonb_array_elements(m.terms->'Groups'->'Group') g,
 jsonb_array_elements(g->'PromotionItems'->'PromotionItem') it where promotion_id='4694580' limit 1;
 if code is null then raise exception 'Required pilot fixture absent'; end if;
 result:=public.price_catalog(code,'search','','',20,0);
 if jsonb_array_length(result->'results')<>1 then raise exception 'Exact code lookup failed'; end if;
 original_count:=jsonb_array_length(result->'results'->0->'offers');
 insert into price_data.branches(chain_id,sub_chain_id,branch_id,name) values('7290027600007','015','999001','ROLLBACK TEST');
 insert into price_data.source_files(chain_id,sub_chain_id,branch_id,kind,file_name,source_time,sha256,row_count)
 select chain_id,sub_chain_id,'999001',kind,replace(file_name,'-012-','-999001-'),source_time,sha256,row_count
 from price_data.source_files where branch_id='012';
 insert into price_data.prices select chain_id,sub_chain_id,'999001',item_code,item_type,price,unit_price,source_updated_at,replace(file_name,'-012-','-999001-')
 from price_data.prices where branch_id='012' and item_code=code and item_type=typ;
 insert into price_data.promotions select chain_id,sub_chain_id,'999001','test-copy',description,starts_at,ends_at,
 terms || '{"PromotionID":"test-copy","PromotionUpdateTime":"2026-11-10T00:00:00"}'::jsonb,
 item_codes,replace(file_name,'-012-','-999001-') from price_data.promotions where branch_id='012' and promotion_id='4694580';
 result:=public.price_catalog(code,'search','','',20,0);
 if jsonb_array_length(result->'results')<>1 then raise exception 'Product duplicated across branches'; end if;
 if jsonb_array_length(result->'results'->0->'offers')<>original_count then raise exception 'Identical offer not consolidated'; end if;
 if not exists(select 1 from jsonb_array_elements(result->'results'->0->'offers') o where jsonb_array_length(o->'branches')=2)
 then raise exception 'Branch list missing'; end if;
 update price_data.promotions set terms=jsonb_set(terms,'{ClubID}','"different membership"') where branch_id='999001';
 result:=public.price_catalog(code,'search','','',20,0);
 if jsonb_array_length(result->'results'->0->'offers')<>original_count+1 then raise exception 'Distinct membership merged'; end if;
 result:=public.price_catalog(code,'search','','999001',20,0);
 if jsonb_array_length(result->'results'->0->'prices')<>1 then raise exception 'Branch filter failed'; end if;
 if jsonb_array_length(public.price_catalog('חלב','search','','',-5,0)->'results')>1 then raise exception 'Limit not bounded'; end if;
end $$;
set local role anon;
select jsonb_array_length(public.price_catalog('חלב','search','','',3,0)->'results') anonymous_results;
rollback;
