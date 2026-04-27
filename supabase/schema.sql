-- ============================================================
-- 기도 더하기 - Supabase Schema
-- ============================================================

-- UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

-- profiles: mirrors auth.users with app-specific fields
create table public.profiles (
  id         uuid references auth.users(id) on delete cascade primary key,
  name       text not null,
  email      text not null,
  role       text not null default 'member'
               check (role in ('superadmin', 'celleader', 'member')),
  photo_url  text,
  created_at timestamptz not null default now()
);

-- cells: a cell group
create table public.cells (
  id          uuid default uuid_generate_v4() primary key,
  name        text not null,
  leader_id   uuid references public.profiles(id) on delete set null,
  invite_code text unique not null,
  created_at  timestamptz not null default now()
);

-- cell_members: many-to-many users <-> cells
create table public.cell_members (
  id        uuid default uuid_generate_v4() primary key,
  cell_id   uuid not null references public.cells(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (cell_id, user_id)
);

-- posts: prayer requests
create table public.posts (
  id              uuid default uuid_generate_v4() primary key,
  cell_id         uuid not null references public.cells(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  content         text not null,
  bible_chapters  int not null default 0,
  answered        boolean not null default false,
  is_bible_record boolean not null default false, -- 말씀 기록 관리에서 생성한 경우 true, 피드에 노출 안 됨
  created_at      timestamptz not null default now()
);

-- prayers: who prayed for a post (toggle)
create table public.prayers (
  id         uuid default uuid_generate_v4() primary key,
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

-- comments: comments on a post
create table public.comments (
  id         uuid default uuid_generate_v4() primary key,
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  content    text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- HELPER FUNCTIONS (security definer = runs as owner)
-- ============================================================

create or replace function public.is_cell_member(p_cell_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.cell_members
    where cell_id = p_cell_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_superadmin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'superadmin'
  );
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.cells       enable row level security;
alter table public.cell_members enable row level security;
alter table public.posts       enable row level security;
alter table public.prayers     enable row level security;
alter table public.comments    enable row level security;

-- ---- profiles ----
create policy "profiles: own or same-cell can read" on public.profiles
  for select using (
    id = auth.uid()
    or public.is_superadmin()
    or exists (
      select 1
      from public.cell_members cm_me
      join public.cell_members cm_them
        on cm_me.cell_id = cm_them.cell_id
      where cm_me.user_id = auth.uid()
        and cm_them.user_id = profiles.id
    )
  );

create policy "profiles: insert own" on public.profiles
  for insert with check (id = auth.uid());

create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid());

-- ---- cells ----
-- 비로그인 상태에서도 초대코드 검증이 가능하도록 SELECT는 공개.
-- cells 테이블에는 민감한 데이터가 없으므로 공개 읽기 허용.
create policy "cells: public can read" on public.cells
  for select using (true);

create policy "cells: celleader or superadmin can update" on public.cells
  for update using (
    public.is_superadmin()
    or (
      public.is_cell_member(id)
      and exists (
        select 1 from public.profiles
        where id = auth.uid()
          and role in ('celleader', 'superadmin')
      )
    )
  );

-- ---- cell_members ----
create policy "cell_members: member or superadmin can read" on public.cell_members
  for select using (
    public.is_superadmin()
    or public.is_cell_member(cell_id)
  );

create policy "cell_members: user inserts self" on public.cell_members
  for insert with check (user_id = auth.uid());

-- ---- posts ----
create policy "posts: member or superadmin can read" on public.posts
  for select using (
    public.is_superadmin()
    or public.is_cell_member(cell_id)
  );

create policy "posts: member can insert in own cell" on public.posts
  for insert with check (
    user_id = auth.uid()
    and public.is_cell_member(cell_id)
  );

-- 셀장/superadmin은 자신의 셀 내 모든 멤버 대신 게시물 생성 가능 (말씀 기록 관리용)
create policy "posts: celleader can insert for any member" on public.posts
  for insert with check (
    exists (
      select 1 from public.profiles p
      join public.cell_members cm on cm.user_id = p.id
      where p.id = auth.uid()
        and p.role in ('celleader', 'superadmin')
        and cm.cell_id = cell_id
    )
  );

-- update: 단일 통합 정책
--   superadmin/celleader → 모든 posts 수정 가능
--   일반 member → 본인 posts만 수정 가능
create policy "posts: update access" on public.posts
  for update using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles
      where id = auth.uid()
        and role in ('superadmin', 'celleader')
    )
  );

-- 본인 게시물 삭제 또는 superadmin/celleader가 모든 게시물 삭제 가능
create policy "posts: delete access" on public.posts
  for delete using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles
      where id = auth.uid()
        and role in ('superadmin', 'celleader')
    )
  );

-- ============================================================
-- RPC: update_bible_chapters — 단일 post_id 업데이트 (security definer)
-- ============================================================
-- 단순 버전: post_id로 bible_chapters 업데이트 (security definer로 RLS 우회)
-- 접근 제어는 앱 레벨(celleader/superadmin만 해당 화면 진입 가능)에서 처리
create or replace function public.update_bible_chapters(
  p_post_id  uuid,
  p_chapters int
)
returns void
language plpgsql
security definer
as $$
begin
  update public.posts set bible_chapters = p_chapters where id = p_post_id;
end;
$$;

-- ============================================================
-- RPC: save_bible_chapters (security definer — RLS 완전 우회)
-- superadmin/celleader가 다른 멤버의 bible_chapters를 수정할 때
-- RLS를 우회해 확실하게 저장하기 위해 함수 내부에서 권한 체크
-- ============================================================
create or replace function public.save_bible_chapters(
  p_cell_id    uuid,
  p_user_id    uuid,
  p_week_start timestamptz,
  p_chapters   int
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role      text;
  v_same_cell boolean;
  v_week_end  timestamptz;
  v_first_id  uuid;
  v_new_id    uuid;
begin
  -- 호출자 권한 조회
  select role into v_role from profiles where id = auth.uid();

  -- 타인 수정 시 권한 체크
  if p_user_id <> auth.uid() then
    if v_role not in ('superadmin', 'celleader') then
      raise exception 'permission denied';
    end if;
    -- celleader는 자신의 셀만 수정 가능 (superadmin은 무제한)
    if v_role = 'celleader' then
      select exists(
        select 1 from cell_members
        where user_id = auth.uid() and cell_id = p_cell_id
      ) into v_same_cell;
      if not v_same_cell then
        raise exception 'permission denied: not a member of this cell';
      end if;
    end if;
  end if;

  v_week_end := p_week_start + interval '6 days 23 hours 59 minutes 59 seconds';

  -- 해당 주차의 모든 게시물 bible_chapters → 0 (합산 초기화)
  update posts
  set bible_chapters = 0
  where user_id   = p_user_id
    and cell_id   = p_cell_id
    and created_at >= p_week_start
    and created_at <= v_week_end;

  -- 첫 번째 게시물 조회
  select id into v_first_id
  from posts
  where user_id   = p_user_id
    and cell_id   = p_cell_id
    and created_at >= p_week_start
    and created_at <= v_week_end
  order by created_at
  limit 1;

  if v_first_id is not null then
    -- 기존 게시물에 새 장수 저장
    update posts set bible_chapters = p_chapters where id = v_first_id;
    return v_first_id;
  else
    -- 해당 주차 게시물 없으면 신규 생성 (주 일요일 정오)
    insert into posts (cell_id, user_id, content, bible_chapters, created_at)
    values (p_cell_id, p_user_id, '말씀 읽기 기록', p_chapters,
            p_week_start + interval '12 hours')
    returning id into v_new_id;
    return v_new_id;
  end if;
end;
$$;

-- ---- prayers ----
create policy "prayers: visible to cell members" on public.prayers
  for select using (
    public.is_superadmin()
    or exists (
      select 1 from public.posts p
      where p.id = prayers.post_id
        and public.is_cell_member(p.cell_id)
    )
  );

create policy "prayers: user inserts own" on public.prayers
  for insert with check (user_id = auth.uid());

create policy "prayers: user deletes own" on public.prayers
  for delete using (user_id = auth.uid());

-- ---- comments ----
create policy "comments: visible to cell members" on public.comments
  for select using (
    public.is_superadmin()
    or exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and public.is_cell_member(p.cell_id)
    )
  );

create policy "comments: member can insert in own cell" on public.comments
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.posts p
      where p.id = post_id
        and public.is_cell_member(p.cell_id)
    )
  );

-- ============================================================
-- STORAGE
-- ============================================================

-- Create avatars bucket (run in Supabase dashboard Storage tab OR via API)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict do nothing;

-- Storage RLS
create policy "avatars: public read" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "avatars: owner upload" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "avatars: owner update" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "avatars: owner delete" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================================
-- SEED DATA (optional – remove before production)
-- ============================================================
-- Example: create a cell with invite code ABC123
-- insert into public.cells (name, invite_code) values ('1청년부', 'ABC123');
