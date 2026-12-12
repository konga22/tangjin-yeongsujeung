-- 탕진영수증: 표·함수·사진 통로. 한 프로젝트를 여러 앱이 나눠 쓰므로 모든 이름 앞에 tangjin_ 를 붙인다. 다른 앱의 표는 건드리지 않는다.
-- 실행: Supabase 대시보드 SQL Editor에 통째로 붙여 넣고 Run(다시 실행해도 된다).
-- 사전 조건: Authentication > Sign In / Providers 에서 "Allow anonymous sign-ins" 켜기(앱이 가입 없이 익명 로그인을 쓴다).
-- 보안 방식: 표는 행 보안만 켜고 정책을 하나도 두지 않아 직접 읽기·쓰기가 막힌다. 방 코드(6자리)를 아는 로그인(익명 포함) 사용자만 아래 tangjin_ 함수로 그 방을 읽고 쓴다.
--   사용자 번호는 클라이언트가 보내지 않고 서버의 auth.uid()를 쓴다(남의 이름으로 도장·상태 변경 불가).

create table if not exists tangjin_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name text not null check (char_length(name) between 1 and 14),
  hide_amount boolean not null default false,
  show_time boolean not null default false,
  owner_uid text not null,
  created_at timestamptz not null default now()
);
create table if not exists tangjin_members (
  room_id uuid not null references tangjin_rooms on delete cascade,
  uid text not null check (char_length(uid) between 4 and 40),
  nick text not null check (char_length(nick) between 1 and 12),
  joined_at timestamptz not null default now(),
  primary key (room_id, uid)
);
create table if not exists tangjin_items (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references tangjin_rooms on delete cascade,
  author_uid text not null,
  nick text not null,
  name text not null check (char_length(name) between 1 and 15),
  amount integer not null check (amount between 0 and 99999999),
  kind text not null default 'spend' check (kind in ('spend', 'none')),
  photo text check (photo is null or char_length(photo) < 600),
  created_at timestamptz not null default now()
);
create index if not exists tangjin_items_room on tangjin_items (room_id, created_at);
create table if not exists tangjin_carts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references tangjin_rooms on delete cascade,
  author_uid text not null,
  nick text not null,
  url text not null check (url ~ '^https?://' and char_length(url) < 1000),
  title text not null check (char_length(title) between 1 and 80),
  price integer check (price is null or price between 0 and 999999999),
  image text check (image is null or char_length(image) < 1000),
  status text not null default 'think' check (status in ('think', 'bought', 'saved')),
  created_at timestamptz not null default now()
);
create index if not exists tangjin_carts_room on tangjin_carts (room_id, created_at);
create table if not exists tangjin_times (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references tangjin_rooms on delete cascade,
  author_uid text not null,
  nick text not null,
  date text not null check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  image text not null check (char_length(image) < 600),
  created_at timestamptz not null default now()
);
create index if not exists tangjin_times_room on tangjin_times (room_id, created_at);
create table if not exists tangjin_stamps (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references tangjin_rooms on delete cascade,
  target_type text not null check (target_type in ('item', 'cart', 'time')),
  target_id uuid not null,
  author_uid text not null,
  nick text not null,
  kind text not null check (kind in ('ㅇㅈ', '미쳤냐', '사라', '참아')),
  line text not null default '' check (char_length(line) <= 60),
  created_at timestamptz not null default now(),
  unique (target_type, target_id, author_uid)       -- 한 사람이 한 대상에 도장 하나(바꾸기는 가능)
);
create index if not exists tangjin_stamps_room on tangjin_stamps (room_id, created_at);

-- 행 보안: 켜고 정책은 만들지 않는다(직접 접근 차단). 함수만 통로.
alter table tangjin_rooms enable row level security;
alter table tangjin_members enable row level security;
alter table tangjin_items enable row level security;
alter table tangjin_carts enable row level security;
alter table tangjin_times enable row level security;
alter table tangjin_stamps enable row level security;
revoke all on tangjin_rooms, tangjin_members, tangjin_items, tangjin_carts, tangjin_times, tangjin_stamps from anon, authenticated;

-- 내부 도우미(앱이 직접 부르지 못한다)
create or replace function tangjin_me() returns text language plpgsql stable security definer set search_path = public as $$
begin if auth.uid() is null then raise exception 'login required'; end if; return auth.uid()::text; end $$;

create or replace function tangjin_room_id(p_code text) returns uuid language sql stable security definer set search_path = public as
$$ select id from tangjin_rooms where code = upper(p_code) $$;

-- 사진 저장 정책용: 그 폴더 이름이 실제 있는 방 코드인지
create or replace function tangjin_room_exists(p_code text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from tangjin_rooms where code = p_code) $$;

create or replace function tangjin_snapshot(p_room uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'room', (select jsonb_build_object('id', r.id, 'code', r.code, 'name', r.name, 'hide_amount', r.hide_amount, 'show_time', r.show_time, 'created_at', r.created_at, 'owner_id', r.owner_uid) from tangjin_rooms r where r.id = p_room),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'author_id', i.author_uid, 'nick', i.nick, 'name', i.name, 'amount', i.amount, 'kind', i.kind, 'photo', i.photo, 'created_at', i.created_at) order by i.created_at) from (select * from tangjin_items where room_id = p_room order by created_at desc limit 300) i), '[]'),
    'carts', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'author_id', c.author_uid, 'nick', c.nick, 'url', c.url, 'title', c.title, 'price', c.price, 'image', c.image, 'status', c.status, 'created_at', c.created_at) order by c.created_at) from (select * from tangjin_carts where room_id = p_room order by created_at desc limit 100) c), '[]'),
    'times', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'author_id', t.author_uid, 'nick', t.nick, 'date', t.date, 'image', t.image, 'created_at', t.created_at) order by t.created_at) from (select * from tangjin_times where room_id = p_room order by created_at desc limit 60) t), '[]'),
    'stamps', coalesce((select jsonb_agg(jsonb_build_object('target_type', s.target_type, 'target_id', s.target_id, 'author_id', s.author_uid, 'nick', s.nick, 'kind', s.kind, 'line', s.line, 'created_at', s.created_at)) from tangjin_stamps s where s.room_id = p_room), '[]')
  )
$$;

-- 앱이 부르는 함수(모두 로그인한 사용자만). author_id는 돌려주지만 보내는 값으로는 쓰이지 않는다.
create or replace function tangjin_ping() returns boolean language sql stable security definer set search_path = public as $$ select true $$;

create or replace function tangjin_create_room(p_name text, p_hide boolean, p_nick text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v_code text; v_id uuid; v_try int := 0; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if (select count(*) from tangjin_rooms where owner_uid = me) >= 20 then raise exception 'too many rooms'; end if;
  loop
    v_code := ''; for i in 1..6 loop v_code := v_code || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    begin
      insert into tangjin_rooms (code, name, hide_amount, owner_uid) values (v_code, left(coalesce(nullif(trim(p_name), ''), '우리 방'), 14), coalesce(p_hide, false), me) returning id into v_id; exit;
    exception when unique_violation then v_try := v_try + 1; if v_try > 8 then raise; end if; end;
  end loop;
  insert into tangjin_members (room_id, uid, nick) values (v_id, me, left(coalesce(nullif(trim(p_nick), ''), '익명'), 12));
  return tangjin_snapshot(v_id);
end $$;

create or replace function tangjin_get_room(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code);
begin if v is null then return null; end if; return tangjin_snapshot(v); end $$;

create or replace function tangjin_join(p_code text, p_nick text) returns void language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code);
begin
  if v is null then return; end if;
  if not exists (select 1 from tangjin_members where room_id = v and uid = me) and (select count(*) from tangjin_members where room_id = v) >= 30 then return; end if;
  insert into tangjin_members (room_id, uid, nick) values (v, me, left(coalesce(nullif(trim(p_nick), ''), '익명'), 12))
  on conflict (room_id, uid) do update set nick = excluded.nick;
end $$;

create or replace function tangjin_add_item(p_code text, p_nick text, p_name text, p_amount int, p_kind text, p_photo text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code); r tangjin_items;
begin
  if v is null then raise exception 'no room'; end if;
  if (select count(*) from tangjin_items where room_id = v) >= 1500 then raise exception 'room full'; end if;
  if p_photo is not null and p_photo !~ '^https://[^/]+/storage/v1/object/public/tangjin-photos/' then raise exception 'bad photo'; end if;
  insert into tangjin_items (room_id, author_uid, nick, name, amount, kind, photo) values (v, me, left(p_nick, 12), left(trim(p_name), 15), greatest(p_amount, 0), case when p_kind = 'none' then 'none' else 'spend' end, p_photo) returning * into r;
  return jsonb_build_object('id', r.id, 'author_id', r.author_uid, 'nick', r.nick, 'name', r.name, 'amount', r.amount, 'kind', r.kind, 'photo', r.photo, 'created_at', r.created_at);
end $$;

create or replace function tangjin_add_cart(p_code text, p_nick text, p_url text, p_title text, p_price int, p_image text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code); r tangjin_carts;
begin
  if v is null then raise exception 'no room'; end if;
  if (select count(*) from tangjin_carts where room_id = v) >= 300 then raise exception 'room full'; end if;
  if p_image is not null and p_image !~ '^https?://' then raise exception 'bad image'; end if;
  insert into tangjin_carts (room_id, author_uid, nick, url, title, price, image) values (v, me, left(p_nick, 12), p_url, left(trim(p_title), 80), p_price, p_image) returning * into r;
  return jsonb_build_object('id', r.id, 'author_id', r.author_uid, 'nick', r.nick, 'url', r.url, 'title', r.title, 'price', r.price, 'image', r.image, 'status', r.status, 'created_at', r.created_at);
end $$;

create or replace function tangjin_set_cart_status(p_code text, p_id uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code);
begin
  if p_status not in ('think', 'bought', 'saved') then raise exception 'bad status'; end if;
  update tangjin_carts set status = p_status where id = p_id and room_id = v and author_uid = me;   -- 올린 사람만
end $$;

create or replace function tangjin_add_time(p_code text, p_nick text, p_date text, p_image text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code); r tangjin_times;
begin
  if v is null then raise exception 'no room'; end if;
  if p_image !~ '^https://[^/]+/storage/v1/object/public/tangjin-photos/' then raise exception 'bad photo'; end if;
  insert into tangjin_times (room_id, author_uid, nick, date, image) values (v, me, left(p_nick, 12), p_date, p_image) returning * into r;
  return jsonb_build_object('id', r.id, 'author_id', r.author_uid, 'nick', r.nick, 'date', r.date, 'image', r.image, 'created_at', r.created_at);
end $$;

create or replace function tangjin_stamp(p_code text, p_nick text, p_type text, p_target uuid, p_kind text, p_line text) returns void language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code); ok boolean;
begin
  if v is null then raise exception 'no room'; end if;
  if p_kind not in ('ㅇㅈ', '미쳤냐', '사라', '참아') then raise exception 'bad kind'; end if;
  ok := case p_type when 'item' then exists (select 1 from tangjin_items where id = p_target and room_id = v)
                    when 'cart' then exists (select 1 from tangjin_carts where id = p_target and room_id = v)
                    when 'time' then exists (select 1 from tangjin_times where id = p_target and room_id = v) else false end;
  if not ok then raise exception 'bad target'; end if;
  insert into tangjin_stamps (room_id, target_type, target_id, author_uid, nick, kind, line) values (v, p_type, p_target, me, left(p_nick, 12), p_kind, left(coalesce(p_line, ''), 60))
  on conflict (target_type, target_id, author_uid) do update set kind = excluded.kind, line = excluded.line, nick = excluded.nick, created_at = now();
end $$;

-- 방 이름·시연용 시간 탕진 스위치는 방장(방을 만든 사람)만 바꾼다
create or replace function tangjin_update_room(p_code text, p_name text, p_show_time boolean) returns void language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code);
begin
  update tangjin_rooms set name = left(coalesce(nullif(trim(p_name), ''), name), 14), show_time = coalesce(p_show_time, show_time) where id = v and owner_uid = me;
end $$;

-- 권한: 기본으로 모두에게 열리는 실행 권한을 걷고, 로그인한 사용자(익명 로그인 포함)에게만 준다. ping만 로그인 전에도 된다.
revoke all on function tangjin_me(), tangjin_room_id(text), tangjin_snapshot(uuid), tangjin_room_exists(text) from public, anon, authenticated;
revoke all on function tangjin_ping(), tangjin_create_room(text, boolean, text), tangjin_get_room(text), tangjin_join(text, text), tangjin_add_item(text, text, text, int, text, text),
  tangjin_add_cart(text, text, text, text, int, text), tangjin_set_cart_status(text, uuid, text), tangjin_add_time(text, text, text, text),
  tangjin_stamp(text, text, text, uuid, text, text), tangjin_update_room(text, text, boolean) from public, anon, authenticated;
grant execute on function tangjin_ping() to anon, authenticated;
grant execute on function tangjin_create_room(text, boolean, text), tangjin_get_room(text), tangjin_join(text, text), tangjin_add_item(text, text, text, int, text, text),
  tangjin_add_cart(text, text, text, text, int, text), tangjin_set_cart_status(text, uuid, text), tangjin_add_time(text, text, text, text),
  tangjin_stamp(text, text, text, uuid, text, text), tangjin_update_room(text, text, boolean), tangjin_room_exists(text) to authenticated;

-- 사진 통로: 공개 읽기 한 곳(tangjin-photos), 올리기는 로그인한 사용자가 실제 있는 방 코드 폴더에만, 3MB·이미지 형식만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tangjin-photos', 'tangjin-photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists tangjin_photos_insert on storage.objects;
create policy tangjin_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'tangjin-photos' and tangjin_room_exists((storage.foldername(name))[1]));
