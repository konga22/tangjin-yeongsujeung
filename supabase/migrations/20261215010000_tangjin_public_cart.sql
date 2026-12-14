-- 전국 사말까: 친구끼리 올린 사말까를 원하면 "전국에도(익명)"로 올려, 모르는 사람들이 사라·참아 투표만 하게 한다.
-- 사용자 지시(12/14 밤): "사말까 올리면 친구끼리가 켜져 있는데 전국 사말까도 볼 수 있게 하자. 그 대신 익명으로."
-- 익명을 지키는 방법
--   1) 전국 목록 함수는 별명·방 코드·방 이름·올린 사람 번호를 아예 돌려주지 않는다(제목·가격·사진·쇼핑몰 주소만).
--   2) 쇼핑몰 주소는 ?·# 뒤(추적 꼬리, 공유한 사람 아이디가 들어가는 경우가 있다)를 잘라서 돌려준다.
--   3) 우리 사진 통로의 사진은 경로 첫 폴더가 방 코드라서, 전국 글은 사진을 pub/ 폴더에 따로 올린다. 방 코드 폴더 사진이 붙은 글은 전국 목록에서 사진을 빼고 돌려준다.
--   4) 전국 투표는 방 도장(tangjin_stamps)과 다른 표에 둔다. 방 친구들의 이름 붙은 도장·한마디는 전국에 안 나간다.
--   5) 신고 3번이면 숨긴다. 올린 사람은 언제든 전국에서 내릴 수 있다.
-- 표는 지금처럼 행 보안만 켜고 정책 없이 막아 두고, tangjin_ 함수로만 읽고 쓴다.

alter table tangjin_carts add column if not exists scope text not null default 'room';
alter table tangjin_carts drop constraint if exists tangjin_carts_scope_check;
alter table tangjin_carts add constraint tangjin_carts_scope_check check (scope in ('room', 'all'));
alter table tangjin_carts add column if not exists hidden boolean not null default false;
create index if not exists tangjin_carts_public on tangjin_carts (created_at desc) where scope = 'all' and not hidden;

create table if not exists tangjin_public_votes (
  cart_id uuid not null references tangjin_carts on delete cascade,
  voter_uid text not null,
  kind text not null check (kind in ('사라', '참아')),
  created_at timestamptz not null default now(),
  primary key (cart_id, voter_uid)
);
create table if not exists tangjin_public_reports (
  cart_id uuid not null references tangjin_carts on delete cascade,
  reporter_uid text not null,
  created_at timestamptz not null default now(),
  primary key (cart_id, reporter_uid)
);
alter table tangjin_public_votes enable row level security;
alter table tangjin_public_reports enable row level security;
revoke all on tangjin_public_votes, tangjin_public_reports from anon, authenticated;

-- 방 안에서 보는 목록에도 scope를 넣고, 전국 투표 수를 같이 준다(올린 사람이 "전국 사라 12 · 참아 30"을 보게)
create or replace function tangjin_snapshot(p_room uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'room', (select jsonb_build_object('id', r.id, 'code', r.code, 'name', r.name, 'hide_amount', r.hide_amount, 'show_time', r.show_time, 'created_at', r.created_at, 'owner_id', r.owner_uid) from tangjin_rooms r where r.id = p_room),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'author_id', i.author_uid, 'nick', i.nick, 'name', i.name, 'amount', i.amount, 'kind', i.kind, 'photo', i.photo, 'created_at', i.created_at) order by i.created_at) from (select * from tangjin_items where room_id = p_room order by created_at desc limit 300) i), '[]'),
    'carts', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'author_id', c.author_uid, 'nick', c.nick, 'url', c.url, 'title', c.title, 'price', c.price, 'image', c.image, 'status', c.status, 'created_at', c.created_at,
        'scope', c.scope, 'hidden', c.hidden,
        'pub_sara', (select count(*) from tangjin_public_votes v where v.cart_id = c.id and v.kind = '사라'),
        'pub_chama', (select count(*) from tangjin_public_votes v where v.cart_id = c.id and v.kind = '참아')) order by c.created_at)
      from (select * from tangjin_carts where room_id = p_room order by created_at desc limit 100) c), '[]'),
    'times', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'author_id', t.author_uid, 'nick', t.nick, 'date', t.date, 'image', t.image, 'created_at', t.created_at) order by t.created_at) from (select * from tangjin_times where room_id = p_room order by created_at desc limit 60) t), '[]'),
    'stamps', coalesce((select jsonb_agg(jsonb_build_object('target_type', s.target_type, 'target_id', s.target_id, 'author_id', s.author_uid, 'nick', s.nick, 'kind', s.kind, 'line', s.line, 'created_at', s.created_at)) from tangjin_stamps s where s.room_id = p_room), '[]')
  )
$$;

-- 올린 사람만 전국에 올리기·내리기. 방 코드 폴더 사진이 붙어 있으면 올리기를 막는다(앱은 전국 글 사진을 pub/에 올린다).
create or replace function tangjin_set_cart_scope(p_code text, p_id uuid, p_scope text) returns void language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); v uuid := tangjin_room_id(p_code); c tangjin_carts;
begin
  if p_scope not in ('room', 'all') then raise exception 'bad scope'; end if;
  select * into c from tangjin_carts where id = p_id and room_id = v and author_uid = me;
  if not found then raise exception 'not yours'; end if;
  if p_scope = 'all' and c.image ~ '/storage/v1/object/public/tangjin-photos/' and c.image !~ '/storage/v1/object/public/tangjin-photos/pub/' then raise exception 'room photo'; end if;
  update tangjin_carts set scope = p_scope where id = p_id;
end $$;

-- 전국 목록: 이름·방은 없이. p_before로 더 불러오기. mine = 내 글인지(내 글엔 투표 버튼 대신 '내 글' 표시)
create or replace function tangjin_public_feed(p_before timestamptz default null, p_limit int default 30) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me text := tangjin_me();
begin
  return coalesce((select jsonb_agg(x order by (x->>'created_at')::timestamptz desc) from (
    select jsonb_build_object(
      'id', c.id,
      'title', c.title,
      'price', c.price,
      'url', regexp_replace(c.url, '[?#].*$', ''),
      'image', case when c.image ~ '/storage/v1/object/public/tangjin-photos/' and c.image !~ '/storage/v1/object/public/tangjin-photos/pub/' then null else c.image end,
      'status', c.status,
      'created_at', c.created_at,
      'sara', (select count(*) from tangjin_public_votes v where v.cart_id = c.id and v.kind = '사라'),
      'chama', (select count(*) from tangjin_public_votes v where v.cart_id = c.id and v.kind = '참아'),
      'my', (select v.kind from tangjin_public_votes v where v.cart_id = c.id and v.voter_uid = me),
      'mine', c.author_uid = me) as x
    from tangjin_carts c
    where c.scope = 'all' and not c.hidden and (p_before is null or c.created_at < p_before)
    order by c.created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), 50)) q), '[]');
end $$;

-- 전국 투표: 한 사람 한 표(바꾸기 가능). 내 글에는 못 찍는다. 같은 표를 또 누르면 취소.
create or replace function tangjin_public_vote(p_id uuid, p_kind text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me(); old text;
begin
  if p_kind not in ('사라', '참아') then raise exception 'bad kind'; end if;
  if not exists (select 1 from tangjin_carts where id = p_id and scope = 'all' and not hidden) then raise exception 'not public'; end if;
  if exists (select 1 from tangjin_carts where id = p_id and author_uid = me) then raise exception 'own post'; end if;
  select kind into old from tangjin_public_votes where cart_id = p_id and voter_uid = me;
  if old = p_kind then delete from tangjin_public_votes where cart_id = p_id and voter_uid = me;
  else insert into tangjin_public_votes (cart_id, voter_uid, kind) values (p_id, me, p_kind)
       on conflict (cart_id, voter_uid) do update set kind = excluded.kind, created_at = now(); end if;
  return jsonb_build_object(
    'sara', (select count(*) from tangjin_public_votes where cart_id = p_id and kind = '사라'),
    'chama', (select count(*) from tangjin_public_votes where cart_id = p_id and kind = '참아'),
    'my', (select kind from tangjin_public_votes where cart_id = p_id and voter_uid = me));
end $$;

-- 신고: 한 사람 한 번, 3번이면 숨김. 내 글은 신고 대신 내리기.
create or replace function tangjin_public_report(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare me text := tangjin_me();
begin
  if not exists (select 1 from tangjin_carts where id = p_id and scope = 'all') then return; end if;
  insert into tangjin_public_reports (cart_id, reporter_uid) values (p_id, me) on conflict do nothing;
  if (select count(*) from tangjin_public_reports where cart_id = p_id) >= 3 then update tangjin_carts set hidden = true where id = p_id; end if;
end $$;

revoke all on function tangjin_set_cart_scope(text, uuid, text), tangjin_public_feed(timestamptz, int), tangjin_public_vote(uuid, text), tangjin_public_report(uuid) from public, anon, authenticated;
grant execute on function tangjin_set_cart_scope(text, uuid, text), tangjin_public_feed(timestamptz, int), tangjin_public_vote(uuid, text), tangjin_public_report(uuid) to authenticated;

-- 전국 글 사진 통로: 방 코드 폴더 말고 pub/ 폴더에도 올릴 수 있게(이름은 앱이 무작위로 정한다)
drop policy if exists tangjin_photos_insert on storage.objects;
create policy tangjin_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'tangjin-photos' and ((storage.foldername(name))[1] = 'pub' or tangjin_room_exists((storage.foldername(name))[1])));

-- 전국 사말까 예시 글(목데이터): 사람이 없는 예시 방 하나에 둔다. 표는 예시 투표자 번호(seed-)로 채운다.
do $$
declare v uuid; c uuid; base text := 'https://tangjin-yeongsujeung.pages.dev/img/mock/';
  rows text[][] := array[
    array['https://www.musinsa.com/', 'hoodie', '오버핏 기모 후드 (차콜)', '59000', '7', '19', '2'],
    array['https://www.coupang.com/', 'keyboard', '저소음 무선 키보드', '89000', '4', '22', '5'],
    array['https://ohou.se/', 'cushion', '거실 빈백 쿠션 대형', '129000', '3', '9', '27'],
    array['https://www.29cm.co.kr/', 'earcase', '실리콘 이어폰 케이스', '19000', '2', '31', '4'],
    array['https://www.coupang.com/', 'lamp', '침대 옆 무드등', '34000', '1', '12', '14'],
    array['https://www.musinsa.com/', 'sneakers', '흰색 로우탑 운동화 2켤레째', '79000', '0', '6', '33'],
    array['https://www.oliveyoung.co.kr/', 'shopbag', '올영 세일 장바구니 통째로', '146000', '0', '3', '41']];
  r text[]; i int := 0;
begin
  select id into v from tangjin_rooms where code = 'PUBEX1';
  if v is null then insert into tangjin_rooms (code, name, owner_uid) values ('PUBEX1', '전국 예시', 'seed-owner') returning id into v; end if;
  if exists (select 1 from tangjin_carts where room_id = v) then return; end if;
  foreach r slice 1 in array rows loop
    i := i + 1;
    insert into tangjin_carts (room_id, author_uid, nick, url, title, price, image, scope, created_at)
      values (v, 'seed-owner', '익명', r[1], r[3], r[4]::int, base || r[2] || '.jpg', 'all', now() - (r[5]::int || ' days')::interval - (i * 37 || ' minutes')::interval)
      returning id into c;
    insert into tangjin_public_votes (cart_id, voter_uid, kind) select c, 'seed-s' || g, '사라' from generate_series(1, r[6]::int) g;
    insert into tangjin_public_votes (cart_id, voter_uid, kind) select c, 'seed-c' || g, '참아' from generate_series(1, r[7]::int) g;
  end loop;
end $$;
