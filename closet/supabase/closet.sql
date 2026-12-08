-- 옷장 코디 랭킹: Supabase(practice 프로젝트) SQL Editor 에 통째로 붙여넣고 Run. 여러 번 실행해도 된다.
-- 누구나 보기, 구글 로그인한 사람만 올리기·좋아요, 내 것만 지우기. 숨김(hidden)은 운영자가 대시보드에서.

create table if not exists public.closet_looks (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nickname    text not null check (char_length(btrim(nickname)) between 1 and 20),
  title       text not null default '' check (char_length(title) <= 40),
  occasion    text not null check (occasion ~ '^[a-z_]{2,20}$'),
  temp        int  check (temp between -40 and 50),
  image_path  text not null check (image_path ~ '^[0-9a-f-]{36}/[a-z0-9]{4,40}\.jpg$'),
  hidden      boolean not null default false
);
create index if not exists closet_looks_recent on public.closet_looks (created_at desc);

create table if not exists public.closet_likes (
  look_id     bigint not null references public.closet_looks(id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (look_id, user_id)
);
create index if not exists closet_likes_user on public.closet_likes (user_id);

alter table public.closet_looks enable row level security;
alter table public.closet_likes enable row level security;
drop policy if exists "looks read" on public.closet_looks;
drop policy if exists "looks insert own" on public.closet_looks;
drop policy if exists "looks delete own" on public.closet_looks;
create policy "looks read"       on public.closet_looks for select to anon, authenticated using (not hidden or user_id = auth.uid());
create policy "looks insert own" on public.closet_looks for insert to authenticated with check (user_id = auth.uid() and hidden = false);
create policy "looks delete own" on public.closet_looks for delete to authenticated using (user_id = auth.uid());
drop policy if exists "likes read" on public.closet_likes;
drop policy if exists "likes insert own" on public.closet_likes;
drop policy if exists "likes delete own" on public.closet_likes;
create policy "likes read"       on public.closet_likes for select to anon, authenticated using (true);
create policy "likes insert own" on public.closet_likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes delete own" on public.closet_likes for delete to authenticated using (user_id = auth.uid());
revoke all on public.closet_looks, public.closet_likes from anon;
grant select on public.closet_looks, public.closet_likes to anon, authenticated;
grant insert, delete on public.closet_looks, public.closet_likes to authenticated;

-- 시각·작성자는 서버가 정하고, 한 사람당 1시간에 5개까지
create or replace function public.closet_looks_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.user_id := auth.uid();
  new.hidden := false;
  new.nickname := btrim(new.nickname);
  if (select count(*) from public.closet_looks where user_id = new.user_id and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many looks, wait a while';
  end if;
  if split_part(new.image_path, '/', 1) <> new.user_id::text then
    raise exception 'image path must start with your user id';
  end if;
  return new;
end $$;
drop trigger if exists closet_looks_guard on public.closet_looks;
create trigger closet_looks_guard before insert on public.closet_looks for each row execute function public.closet_looks_guard();

create or replace function public.closet_likes_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.created_at := now(); new.user_id := auth.uid(); return new; end $$;
drop trigger if exists closet_likes_guard on public.closet_likes;
create trigger closet_likes_guard before insert on public.closet_likes for each row execute function public.closet_likes_guard();

-- 랭킹판: 좋아요 수(전체, 최근 7일)를 붙인 보기
create or replace view public.closet_look_board with (security_invoker = true) as
select l.id, l.created_at, l.user_id, l.nickname, l.title, l.occasion, l.temp, l.image_path,
       count(k.look_id)::int as likes,
       (count(k.look_id) filter (where k.created_at > now() - interval '7 days'))::int as likes_week
from public.closet_looks l
left join public.closet_likes k on k.look_id = l.id
where not l.hidden
group by l.id;
grant select on public.closet_look_board to anon, authenticated;

-- 코디 사진(600KB 이하 jpg): 공개 읽기, 로그인한 사람이 자기 폴더({user id}/...)에만 올리기
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('looks', 'looks', true, 614400, array['image/jpeg'])
on conflict (id) do nothing;
drop policy if exists "looks upload own" on storage.objects;
create policy "looks upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'looks' and (storage.foldername(name))[1] = auth.uid()::text);
