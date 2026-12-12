// 상품 주소를 받아 쇼핑몰 페이지의 OG 정보(제목·이미지·가격)를 읽어 돌려준다. 막히는 쇼핑몰은 오류를 돌려주고, 화면은 캡처 올리기 칸을 띄운다.
// 배포: supabase functions deploy tangjin-og --no-verify-jwt   (publishable 키로 부르므로 JWT 검사를 끈다)
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
// 사설·내부 주소 거부(주소 글자 기준). 숫자 주소(2130706433 등)는 URL이 127.0.0.1 꼴로 바꿔 주므로 여기서 걸린다.
const PRIVATE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|0\.|\[?(::1?\]?$|::ffff:|f[cd][0-9a-f]{2}:|fe80:)|.*\.internal$|.*\.local$|.*\.localhost$)/i;
const MAX_BYTES = 1_000_000, MAX_HOPS = 3;
async function safeUrl(u: URL): Promise<boolean> {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || PRIVATE.test(u.hostname)) return false;
  // 이름이 사설 주소로 풀리는지도 본다(DNS 확인이 이 환경에서 안 되면 글자 검사만 믿는다)
  try { for (const t of ['A', 'AAAA'] as const) { const r = await Deno.resolveDns(u.hostname, t); if (r.some((ip) => PRIVATE.test(String(ip)))) return false; } } catch { /* 풀이 실패·미지원 */ }
  return true;
}
// 응답을 MAX_BYTES까지만 읽는다
async function readLimited(r: Response): Promise<string> {
  const rd = r.body?.getReader(); if (!rd) return '';
  const parts: Uint8Array[] = []; let n = 0;
  while (n < MAX_BYTES) { const { done, value } = await rd.read(); if (done || !value) break; parts.push(value); n += value.length; }
  try { await rd.cancel(); } catch { /* 이미 끝남 */ }
  const all = new Uint8Array(Math.min(n, MAX_BYTES)); let o = 0; for (const p of parts) { const take = Math.min(p.length, all.length - o); all.set(p.subarray(0, take), o); o += take; }
  return new TextDecoder('utf-8', { fatal: false }).decode(all);
}

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
function meta(html: string, keys: string[]): string | null {
  for (const k of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*content=["']([^"']*)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name|itemprop)=["']${k}["']`, 'i');
    const m = html.match(re1) || html.match(re2); if (m && m[1]) return decode(m[1]);
  }
  return null;
}
function ldPrice(html: string): number | null {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const walk = (o: any): number | null => { if (!o || typeof o !== 'object') return null; if (o.price != null && !isNaN(+String(o.price).replace(/,/g, ''))) return +String(o.price).replace(/,/g, ''); if (o.lowPrice != null) return +o.lowPrice; for (const v of Object.values(o)) { const r = walk(v); if (r != null) return r; } return null; }; const p = walk(JSON.parse(m[1])); if (p != null) return p; } catch { /* 다음 */ }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const { url } = await req.json(); let u = new URL(url);
    if (!(await safeUrl(u))) return json({ error: 'bad url' }, 400);
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);   // 전체 6초
    let r: Response | null = null;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {   // 리다이렉트는 직접 따라가며 매번 주소를 검사한다
      r = await fetch(u, { signal: ctl.signal, redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', 'Accept-Language': 'ko-KR,ko;q=0.9', Accept: 'text/html' } });
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location')!, u); if (!(await safeUrl(u))) { clearTimeout(to); return json({ error: 'bad redirect' }, 400); } continue; }
      break;
    }
    if (!r || (r.status >= 300 && r.status < 400)) { clearTimeout(to); return json({ error: 'too many redirects' }, 422); }
    if (!r.ok) { clearTimeout(to); return json({ error: 'blocked ' + r.status }, 422); }
    if (!/html/i.test(r.headers.get('content-type') || '')) { clearTimeout(to); return json({ error: 'not html' }, 422); }
    const html = await readLimited(r); clearTimeout(to);
    const title = meta(html, ['og:title', 'twitter:title']) || (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ? decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)![1]) : null);
    let image = meta(html, ['og:image', 'og:image:url', 'twitter:image']);
    if (image) { try { const iu = new URL(image, u); image = /^https?:$/.test(iu.protocol) ? iu.toString() : null; } catch { image = null; } }
    const pm = meta(html, ['product:price:amount', 'og:price:amount', 'price']);
    const price = pm ? +pm.replace(/[^\d.]/g, '') : ldPrice(html);
    if (!title && !image) return json({ error: 'empty' }, 422);
    return json({ title: title ? title.slice(0, 120) : null, image, price: price && price > 0 ? Math.round(price) : null });
  } catch (e) { return json({ error: String(e) }, 422); }
});
