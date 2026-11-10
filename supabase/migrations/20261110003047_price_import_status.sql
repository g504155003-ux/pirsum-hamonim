create function public.price_import_status(p_meta jsonb)
returns jsonb language sql stable security invoker set search_path=''
as $$
 select jsonb_build_object(
 'completed',exists(select 1 from price_data.source_files
 where chain_id=p_meta->>'chain_id' and sub_chain_id=p_meta->>'sub_chain_id'
 and branch_id=p_meta->>'branch_id' and kind=p_meta->>'kind' and file_name=p_meta->>'file_name'),
 'latest_time',(select max(source_time) from price_data.source_files
 where chain_id=p_meta->>'chain_id' and sub_chain_id=p_meta->>'sub_chain_id'
 and branch_id=p_meta->>'branch_id' and kind=p_meta->>'kind')
 );
$$;
revoke all on function public.price_import_status(jsonb) from public,anon,authenticated;
grant execute on function public.price_import_status(jsonb) to service_role;
