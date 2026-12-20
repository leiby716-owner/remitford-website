-- Staged migration. Do not switch the production URL until record migration and end-to-end tests pass.
-- Single revisioned compatibility state preserves the original application's record shape.
create table if not exists remitford_private.original_state (
  id int primary key check(id=1), revision bigint not null default 0,
  data jsonb not null default '{"stores":[],"payments":[],"checks":[],"documents":[]}'::jsonb
);
alter table remitford_private.original_state enable row level security;
revoke all on remitford_private.original_state from public, anon, authenticated;
insert into remitford_private.original_state(id) values(1) on conflict do nothing;
create table if not exists remitford_private.original_store_map (
  original_id text primary key,
  store_id uuid unique not null references public.remitford_stores(id)
);
alter table remitford_private.original_store_map enable row level security;
revoke all on remitford_private.original_store_map from public, anon, authenticated;
create or replace function remitford_private.original_store_allowed(p_id text,p_op text)
returns boolean language sql stable security definer set search_path='' as $$
 select remitford_private.email_session_verified()
 and (remitford_private.is_owner() or exists(
   select 1 from remitford_private.original_store_map m
   join public.remitford_store_access a on a.store_id=m.store_id
   join public.remitford_staff s on s.user_id=a.user_id
   where m.original_id=p_id and a.user_id=auth.uid() and s.active and a.can_view
   and case p_op when 'view' then true when 'add' then a.can_add
      when 'edit' then a.can_edit when 'delete' then a.can_delete else false end
 ));
$$;
revoke all on function remitford_private.original_store_allowed(text,text) from public,anon,authenticated;
create or replace function remitford_private.original_read()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r remitford_private.original_state%rowtype; outdata jsonb:='{}'; k text;
begin
 if not remitford_private.email_session_verified() then raise exception 'Active password session required' using errcode='42501'; end if;
 select * into strict r from remitford_private.original_state where id=1;
 if remitford_private.is_owner() then return jsonb_build_object('revision',r.revision,'data',r.data); end if;
 foreach k in array array['stores','payments','checks','documents'] loop
   outdata:=outdata||jsonb_build_object(k,coalesce((
     select jsonb_agg(x) from jsonb_array_elements(r.data->k) x
     where remitford_private.original_store_allowed(case when k='stores' then x->>'id' else x->>'storeId' end,'view')
   ),'[]'::jsonb));
 end loop;
 return jsonb_build_object('revision',r.revision,'data',outdata);
end $$;
revoke all on function remitford_private.original_read() from public,anon,authenticated;
create or replace function remitford_private.original_write(p_revision bigint,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r remitford_private.original_state%rowtype; owner boolean; k text; x jsonb; y jsonb; sid text; oldsid text; newdata jsonb; mapped uuid; ident text;
begin
 if not remitford_private.email_session_verified() then raise exception 'Active password session required' using errcode='42501'; end if;
 owner:=remitford_private.is_owner();
 if jsonb_typeof(p_data)<>'object' or pg_column_size(p_data)>10000000 then raise exception 'Invalid or oversized data'; end if;
 select * into strict r from remitford_private.original_state where id=1 for update;
 if r.revision<>p_revision then raise exception 'Records changed in another session. Reload before saving.' using errcode='40001'; end if;
 foreach k in array array['stores','payments','checks','documents'] loop
   if coalesce(jsonb_typeof(p_data->k),'')<>'array' then raise exception 'Invalid record collection'; end if;
   if exists (select 1 from jsonb_array_elements(p_data->k) v where jsonb_typeof(v)<>'object' or coalesce(v->>'id','')='' or length(v->>'id')>200) then raise exception 'Invalid record ID'; end if;
   if exists (select 1 from jsonb_array_elements(p_data->k) v group by v->>'id' having count(*)>1) then raise exception 'Duplicate record ID'; end if;
 end loop;
 if not owner and (p_data-'stores'-'payments'-'checks'-'documents')<>'{}'::jsonb then raise exception 'Owner-only records' using errcode='42501'; end if;
 -- Existing store mappings are retained, preserving staff store permissions. Workers cannot alter store identity or metadata.
 for x in select value from jsonb_array_elements(p_data->'stores') loop
   ident:=x->>'id';
   select value into y from jsonb_array_elements(r.data->'stores') where value->>'id'=ident;
   if not owner and (y is null or x<>y or not remitford_private.original_store_allowed(ident,'view')) then raise exception 'Store modification requires owner' using errcode='42501'; end if;
   if owner then
     if coalesce(x->>'name','')='' then raise exception 'Store name required'; end if;
     select store_id into mapped from remitford_private.original_store_map where original_id=ident;
     if mapped is null then
       insert into public.remitford_stores(name) values (x->>'name') returning id into mapped;
       insert into remitford_private.original_store_map values(ident,mapped);
     else update public.remitford_stores set name=x->>'name' where id=mapped and name<>x->>'name'; end if;
   end if;
 end loop;
 newdata:=case when owner then p_data else r.data end;
 foreach k in array array['payments','checks','documents'] loop
   for x in select value from jsonb_array_elements(p_data->k) loop
     sid:=x->>'storeId'; ident:=x->>'id';
     if sid is null or not exists(select 1 from jsonb_array_elements(p_data->'stores') v where v->>'id'=sid) then raise exception 'Missing approved store'; end if;
     select value into y from jsonb_array_elements(r.data->k) where value->>'id'=ident;
     if not owner then
       if y is null then
         if not remitford_private.original_store_allowed(sid,'add') then raise exception 'Add not allowed' using errcode='42501'; end if;
       else
         oldsid:=y->>'storeId';
         if oldsid is distinct from sid then raise exception 'Record store cannot be reassigned by worker' using errcode='42501'; end if;
         if not remitford_private.original_store_allowed(sid,'view') or (x<>y and not remitford_private.original_store_allowed(sid,'edit')) then raise exception 'Edit not allowed' using errcode='42501'; end if;
       end if;
     end if;
   end loop;
   if not owner then
     for y in select value from jsonb_array_elements(r.data->k) loop
       if remitford_private.original_store_allowed(y->>'storeId','view') and not exists(select 1 from jsonb_array_elements(p_data->k) v where v->>'id'=y->>'id')
       and not remitford_private.original_store_allowed(y->>'storeId','delete') then raise exception 'Delete not allowed' using errcode='42501'; end if;
     end loop;
     newdata:=jsonb_set(newdata,array[k],coalesce((select jsonb_agg(v) from jsonb_array_elements(r.data->k) v where not remitford_private.original_store_allowed(v->>'storeId','view')),'[]'::jsonb)||(p_data->k));
   end if;
 end loop;
 update remitford_private.original_state set revision=revision+1,data=newdata where id=1 returning revision into p_revision;
 return jsonb_build_object('revision',p_revision);
end $$;
revoke all on function remitford_private.original_write(bigint,jsonb) from public,anon,authenticated;
-- Public RPC wrappers delegate to private guarded implementations.
grant usage on schema remitford_private to authenticated;
grant execute on function remitford_private.original_read(),remitford_private.original_write(bigint,jsonb) to authenticated;
create or replace function public.remitford_original_read() returns jsonb language sql security invoker set search_path='' as $$select remitford_private.original_read()$$;
create or replace function public.remitford_original_write(p_revision bigint,p_data jsonb) returns jsonb language sql security invoker set search_path='' as $$select remitford_private.original_write(p_revision,p_data)$$;
revoke all on function public.remitford_original_read(),public.remitford_original_write(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.remitford_original_read(),public.remitford_original_write(bigint,jsonb) to authenticated;
-- Cloud document catalog: each attachment is tied to an approved store, never to a browser's local IndexedDB.
create table if not exists public.remitford_original_files (
  id text primary key, store_id uuid not null references public.remitford_stores(id), original_store_id text not null,
  doc_key text not null, name text not null, size bigint not null check(size>=0 and size<=15728640),
  modified bigint not null default 0, created_at timestamptz not null default now(), notes text not null default '',
  path text not null unique,
  check(path=store_id::text||'/original/'||id),
  check(id ~ '^[a-zA-Z0-9_-]{1,200}$')
);
alter table public.remitford_original_files enable row level security;
grant execute on function remitford_private.original_store_allowed(text,text) to authenticated;
create or replace function remitford_private.original_file_allowed(p_original text,p_store uuid,p_op text)
returns boolean language sql stable security definer set search_path='' as $$
select remitford_private.original_store_allowed(p_original,p_op) and exists(select 1 from remitford_private.original_store_map m where m.original_id=p_original and m.store_id=p_store)
$$;
revoke all on function remitford_private.original_file_allowed(text,uuid,text) from public,anon,authenticated;
grant execute on function remitford_private.original_file_allowed(text,uuid,text) to authenticated;
revoke all on public.remitford_original_files from public,anon;
grant select,insert,update,delete on public.remitford_original_files to authenticated;
create policy original_files_view on public.remitford_original_files for select to authenticated using (remitford_private.original_file_allowed(original_store_id,store_id,'view'));
create policy original_files_add on public.remitford_original_files for insert to authenticated with check (remitford_private.original_file_allowed(original_store_id,store_id,'add'));
create policy original_files_edit on public.remitford_original_files for update to authenticated using (remitford_private.original_file_allowed(original_store_id,store_id,'edit')) with check (remitford_private.original_file_allowed(original_store_id,store_id,'edit'));
create policy original_files_delete on public.remitford_original_files for delete to authenticated using (remitford_private.original_file_allowed(original_store_id,store_id,'delete'));
create or replace function remitford_private.original_store_ids() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_object_agg(m.original_id,m.store_id),'{}'::jsonb)
from remitford_private.original_store_map m where remitford_private.original_store_allowed(m.original_id,'view')
$$;
revoke all on function remitford_private.original_store_ids() from public,anon,authenticated;
grant execute on function remitford_private.original_store_ids() to authenticated;
create or replace function public.remitford_original_store_ids() returns jsonb language sql security invoker set search_path='' as $$select remitford_private.original_store_ids()$$;
revoke all on function public.remitford_original_store_ids() from public,anon,authenticated;
grant execute on function public.remitford_original_store_ids() to authenticated;
