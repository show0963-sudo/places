-- 블레스 누크 구독 결제(포트원 정기결제) · Supabase practice 프로젝트
-- nook-sync.sql(이용 등급 표 nook_entitlements)을 먼저 실행한 뒤에 실행하세요. 여러 번 실행해도 안전해요.
--
-- 표 2개. 둘 다 브라우저에서는 읽기·쓰기 모두 막혀 있고, 결제 서버(Edge Function nook-billing)만 씁니다.
--   nook_subscriptions : 사람마다 구독 하나(등급, 상태, 이번 이용 기간, 다음 결제 예약, 빌링키)
--   nook_payments      : 결제 한 건마다 한 줄(같은 결제를 두 번 처리하지 않게 하는 기록)
-- 실제 이용 권한은 nook_entitlements(plan, until)에 반영되고, 방 앱은 그 표만 봐요.
-- until = 이번 기간 끝 + 1일(결제 지연 여유). 웹훅이 오지 않아도 기한이 지나면 저절로 꺼져요.

create table if not exists public.nook_subscriptions (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  plan            text not null check (plan in ('plus','pro')),          -- plus = 월 1,900원, pro = 월 4,900원
  next_plan       text check (next_plan in ('plus','pro')),              -- 다음 결제부터 바뀔 등급(낮추기)
  status          text not null check (status in ('active','canceled','past_due','ended')),
  billing_key     text,                                                  -- 포트원 빌링키(서버 전용)
  method          text,                                                  -- 화면 표시용: card / transfer / tosspay / kakaopay / naverpay
  period_start    timestamptz,
  period_end      timestamptz,
  next_payment_id text,
  retry           integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.nook_subscriptions enable row level security;
revoke all on public.nook_subscriptions from anon, authenticated;

create table if not exists public.nook_payments (
  payment_id  text primary key,
  user_id     uuid references auth.users(id) on delete set null,
  plan        text,
  amount      integer,
  kind        text check (kind in ('first','renew','upgrade','retry')),
  status      text not null,                                             -- PAID / FAILED / CANCELLED
  reason      text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists nook_payments_user on public.nook_payments (user_id, created_at desc);
alter table public.nook_payments enable row level security;
revoke all on public.nook_payments from anon, authenticated;

-- 결제 서버(service_role)만 읽고 씀. 새 표는 기본 권한이 없는 프로젝트라 직접 부여해요.
grant select, insert, update, delete on public.nook_subscriptions, public.nook_payments, public.nook_entitlements to service_role;

-- 미리 구독 신청(결제사 계약 전). 사람마다 한 줄, 결제 서버만 읽고 씀.
create table if not exists public.nook_preorders (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plan       text not null check (plan in ('plus','pro')),
  created_at timestamptz not null default now()
);
alter table public.nook_preorders enable row level security;
revoke all on public.nook_preorders from anon, authenticated;
grant select, insert, update, delete on public.nook_preorders to service_role;
--   select p.plan, p.created_at, u.email from public.nook_preorders p join auth.users u on u.id = p.user_id order by p.created_at;

-- 운영자 무료 권한: note가 '운영자'로 시작하면 결제 서버가 그 사람 권한을 절대 바꾸지 않아요(최고 등급 유지).
--   update public.nook_entitlements set plan = 'pro', until = null, note = '운영자 무료', updated_at = now()
--     where user_id = (select id from auth.users where email = '운영자 메일');

-- 운영자용 확인
--   select s.*, e.plan as ent_plan, e.until from public.nook_subscriptions s
--     left join public.nook_entitlements e using (user_id) order by s.updated_at desc;
--   select * from public.nook_payments order by created_at desc limit 50;
