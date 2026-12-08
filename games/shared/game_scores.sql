-- 게임방 공용 랭킹판: Supabase(practice) SQL Editor 에 통째로 붙여넣고 Run. 여러 번 실행해도 돼요.
-- 누구나 읽기, 구글 로그인한 사람만 올리기, 수정·삭제는 안 돼요(관리는 대시보드에서).

create table if not exists public.game_scores (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game        text not null check (game ~ '^[a-z0-9-]{2,30}$'),          -- ink-garden, one-stroke ...
  board       text not null check (board ~ '^[a-z0-9:_-]{1,40}$'),       -- all:0, week:2026-50:0 ...
  nickname    text not null check (char_length(btrim(nickname)) between 1 and 20),
  score       bigint not null check (score between 0 and 1000000000000),
  detail      jsonb check (detail is null or pg_column_size(detail) < 2000)
);
create index if not exists game_scores_board on public.game_scores (game, board, score desc, created_at);
create index if not exists game_scores_user on public.game_scores (user_id, game, board);

alter table public.game_scores enable row level security;
drop policy if exists "game read all" on public.game_scores;
drop policy if exists "game insert own" on public.game_scores;
create policy "game read all"   on public.game_scores for select to anon, authenticated using (true);
create policy "game insert own" on public.game_scores for insert to authenticated with check (user_id = auth.uid());
revoke insert, update, delete on public.game_scores from anon;
grant select on public.game_scores to anon, authenticated;
grant insert on public.game_scores to authenticated;

-- 시각과 사용자는 서버가 정하고, 한 사람당 1분에 8건까지
create or replace function public.game_scores_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  new.user_id := auth.uid();
  new.nickname := btrim(new.nickname);
  if (select count(*) from public.game_scores
        where user_id = new.user_id and created_at > now() - interval '1 minute') >= 8 then
    raise exception 'too many submissions, wait a minute';
  end if;
  return new;
end $$;
drop trigger if exists game_scores_guard on public.game_scores;
create trigger game_scores_guard before insert on public.game_scores for each row execute function public.game_scores_guard();

-- 한 사람의 최고 기록만 모은 순위표
create or replace view public.game_best as
  select distinct on (game, board, user_id) id, game, board, user_id, nickname, score, detail, created_at
  from public.game_scores
  order by game, board, user_id, score desc, created_at asc;
grant select on public.game_best to anon, authenticated;
