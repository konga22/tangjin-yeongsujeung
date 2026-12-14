-- 전국 사말까: 내가 신고한 글은 (3번이 안 쌓였어도) 내 목록에서는 바로 빠지게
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
      and not exists (select 1 from tangjin_public_reports r where r.cart_id = c.id and r.reporter_uid = me)
    order by c.created_at desc
    limit least(greatest(coalesce(p_limit, 30), 1), 50)) q), '[]');
end $$;
revoke all on function tangjin_public_feed(timestamptz, int) from public, anon, authenticated;
grant execute on function tangjin_public_feed(timestamptz, int) to authenticated;
