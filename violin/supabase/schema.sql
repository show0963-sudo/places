-- 현악기 연습실 랭킹판 — Supabase SQL Editor 에 통째로 붙여넣고 Run.
-- 누구나 읽기·올리기만 되고, 수정·삭제는 안 된다(정책 없음). 도배는 닉네임당 1분 3건으로 막는다.

create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  piece_key   text not null check (char_length(piece_key) between 3 and 120),
  piece_title text not null check (char_length(piece_title) between 1 and 200),
  section     text not null check (section ~ '^[0-9]{1,4}-[0-9]{1,4}$'),
  instrument  text not null check (instrument in ('violin','viola','cello')),
  nickname    text not null check (char_length(btrim(nickname)) between 1 and 20),
  score       int  not null check (score between 0 and 100),
  pitch_acc   int  check (pitch_acc between 0 and 100),
  time_acc    int  check (time_acc between 0 and 100),
  bpm         int  check (bpm between 20 and 400),
  ratio       real not null check (ratio >= 1 and ratio <= 1.3),      -- 원템포 이상만
  notes       int  check (notes between 1 and 100000),
  audio_path  text check (audio_path is null or audio_path ~ '^[a-z0-9/_.-]{5,120}$'),
  video_url   text check (video_url is null or video_url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be)/[A-Za-z0-9_?=&/.-]{1,200}$')
);
create index if not exists scores_board on public.scores (piece_key, section, score desc, created_at);

alter table public.scores enable row level security;
drop policy if exists "read all" on public.scores;
drop policy if exists "insert all" on public.scores;
create policy "read all"   on public.scores for select to anon, authenticated using (true);
create policy "insert all" on public.scores for insert to anon, authenticated with check (true);
grant select, insert on public.scores to anon, authenticated;

-- 시각은 서버가 정하고(앞당겨 '최초'를 가로채지 못하게), 닉네임당 1분에 3건까지
create or replace function public.scores_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.nickname := btrim(new.nickname);
  if (select count(*) from public.scores
        where nickname = new.nickname and created_at > now() - interval '1 minute') >= 3 then
    raise exception 'too many submissions, wait a minute';
  end if;
  return new;
end $$;
drop trigger if exists scores_guard on public.scores;
create trigger scores_guard before insert on public.scores for each row execute function public.scores_guard();

-- 연주 녹음(3MB 이하 오디오) — 공개 읽기, 누구나 올리기, 덮어쓰기·삭제 불가
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('takes', 'takes', true, 3145728, array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav'])
on conflict (id) do nothing;
drop policy if exists "takes upload" on storage.objects;
create policy "takes upload" on storage.objects for insert to anon, authenticated with check (bucket_id = 'takes');
