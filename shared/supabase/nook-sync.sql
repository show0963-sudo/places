-- 블레스 누크 클라우드 백업(구독자 전용) · Supabase practice 프로젝트
-- 여러 번 실행해도 안전해요. SQL Editor에 통째로 붙여 넣고 Run.
--
-- 표 2개 + 저장소 1개
--   nook_entitlements : 사람마다 이용 등급. 결제가 열리기 전에는 운영자가 SQL로 직접 켜요.
--                       본인 것만 읽을 수 있고, 브라우저에서는 고칠 수 없어요.
--   nook_sync         : 방 앱 기록(키 하나 = 한 줄). 본인 것만, 그리고 백업 등급일 때만 읽고 쓸 수 있어요.
--   nook-backup(저장소): 옷 사진 같은 파일. 폴더 이름이 본인 id인 곳만, 백업 등급일 때만.

-- 1) 이용 등급 ------------------------------------------------------------
create table if not exists public.nook_entitlements (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plan       text not null default 'free' check (plan in ('free','plus','pro')),  -- plus = 월 1,900원, pro = 월 4,900원
  until      timestamptz,                -- 비워 두면 기한 없음
  note       text,
  updated_at timestamptz not null default now()
);
alter table public.nook_entitlements enable row level security;
drop policy if exists "own entitlement read" on public.nook_entitlements;
create policy "own entitlement read" on public.nook_entitlements for select to authenticated using (user_id = auth.uid());
-- insert/update/delete 정책은 일부러 없음: 브라우저(로그인한 사람 포함)는 등급을 바꿀 수 없어요.
revoke insert, update, delete on public.nook_entitlements from anon, authenticated;
-- 이 프로젝트는 새 표에 기본 권한이 없어요 → 읽기 권한을 직접 줘요(RLS가 본인 줄만 허용). 12-09 빠져 있어 백업이 멈췄던 원인
grant select on public.nook_entitlements to authenticated;
-- truncate는 RLS를 건너뛰므로 브라우저 역할에서 빼요
revoke truncate, trigger, references on public.nook_entitlements from anon, authenticated;

create or replace function public.nook_can_sync() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.nook_entitlements e
    where e.user_id = auth.uid() and e.plan in ('plus','pro') and (e.until is null or e.until > now())
  );
$$;
revoke all on function public.nook_can_sync() from public;
grant execute on function public.nook_can_sync() to authenticated;

-- 2) 방 기록 --------------------------------------------------------------
create table if not exists public.nook_sync (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  k          text not null check (length(k) between 1 and 300),   -- 예: vp.log, gym.logs, idb:nook-closet/items/abc
  v          jsonb,
  m          bigint not null,            -- 바꾼 기기의 시각(ms). 더 늦은 쪽이 이겨요.
  deleted    boolean not null default false,
  device     text check (device is null or length(device) <= 40),
  updated_at timestamptz not null default now(),
  primary key (user_id, k),
  constraint nook_sync_v_size check (v is null or pg_column_size(v) <= 2000000)
);
create index if not exists nook_sync_user_updated on public.nook_sync (user_id, updated_at);
alter table public.nook_sync enable row level security;
drop policy if exists "own sync rows" on public.nook_sync;
create policy "own sync rows" on public.nook_sync for all to authenticated
  using (user_id = auth.uid() and public.nook_can_sync())
  with check (user_id = auth.uid() and public.nook_can_sync());
revoke all on public.nook_sync from anon;
grant select, insert, update, delete on public.nook_sync to authenticated;
revoke truncate, trigger, references on public.nook_sync from authenticated;

-- 올리기: 같은 키는 시각(m)이 더 늦을 때만 덮어써요(오래된 기기가 새 기록을 덮지 않게).
create or replace function public.nook_sync_push(rows jsonb) returns integer
language plpgsql security invoker set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null or not public.nook_can_sync() then raise exception 'nook_sync_not_allowed'; end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) > 300 then raise exception 'nook_sync_bad_batch'; end if;
  insert into public.nook_sync as s (user_id, k, v, m, deleted, device, updated_at)
  select auth.uid(), r->>'k', case when coalesce((r->>'d')::boolean, false) then null else r->'v' end,
         (r->>'m')::bigint, coalesce((r->>'d')::boolean, false), left(r->>'dev', 40), now()
  from jsonb_array_elements(rows) r
  on conflict (user_id, k) do update
    set v = excluded.v, m = excluded.m, deleted = excluded.deleted, device = excluded.device, updated_at = now()
    where s.m < excluded.m;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.nook_sync_push(jsonb) from public;
grant execute on function public.nook_sync_push(jsonb) to authenticated;

-- 3) 파일 저장소(비공개) ---------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('nook-backup', 'nook-backup', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

drop policy if exists "nook backup own read"   on storage.objects;
drop policy if exists "nook backup own write"  on storage.objects;
drop policy if exists "nook backup own update" on storage.objects;
drop policy if exists "nook backup own delete" on storage.objects;
create policy "nook backup own read" on storage.objects for select to authenticated
  using (bucket_id = 'nook-backup' and (storage.foldername(name))[1] = auth.uid()::text and public.nook_can_sync());
create policy "nook backup own write" on storage.objects for insert to authenticated
  with check (bucket_id = 'nook-backup' and (storage.foldername(name))[1] = auth.uid()::text and public.nook_can_sync());
create policy "nook backup own update" on storage.objects for update to authenticated
  using (bucket_id = 'nook-backup' and (storage.foldername(name))[1] = auth.uid()::text and public.nook_can_sync());
create policy "nook backup own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'nook-backup' and (storage.foldername(name))[1] = auth.uid()::text and public.nook_can_sync());

-- 4) 운영자용: 한 사람 켜기/끄기 (결제가 열리기 전 임시) -------------------
-- 켜기:  insert into public.nook_entitlements (user_id, plan, note)
--          select id, 'plus', '베타' from auth.users where email = '사람 메일'
--        on conflict (user_id) do update set plan = excluded.plan, updated_at = now();
-- 끄기:  update public.nook_entitlements set plan = 'free', updated_at = now()
--          where user_id = (select id from auth.users where email = '사람 메일');
