-- Choosing a chain now selects that chain's products but still shows every chain's prices for them.
do $do$
declare src text; pair text[]; pairs text[][] := array[
 [' and (a.chain = '''' or c.chain_id = a.chain)', ''],
 ['(a.sub = '''' or s.sub_chain_id = a.sub)', '(not (a.chain = '''' or s.chain_id = a.chain) or a.sub = '''' or s.sub_chain_id = a.sub)'],
 ['(a.store = '''' or s.store_id = a.store)', '(not (a.chain = '''' or s.chain_id = a.chain) or a.store = '''' or s.store_id = a.store)'],
 ['where a.mode = ''promotions'' and coalesce(m.starts_at', 'where a.mode = ''promotions'' and (a.chain = '''' or r.chain_id = a.chain) and coalesce(m.starts_at'],
 ['where r.product_id = p.product_id', 'where r.product_id = p.product_id and (a.chain = '''' or rn.chain_id = a.chain)']];
begin
 select pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer)'::regprocedure) into src;
 if position('rn.chain_id = a.chain' in src) > 0 then return; end if;
 foreach pair slice 1 in array pairs loop
   if (length(src) - length(replace(src, pair[1], ''))) / length(pair[1]) <> 1 then
     raise exception 'catalog source changed near: %', pair[1];
   end if;
   src := replace(src, pair[1], pair[2]);
 end loop;
 execute src;
end $do$;
