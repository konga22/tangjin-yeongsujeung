// Gemini가 만든 예시 데이터(JSON)를 서버 방에 그대로 넣는다. 사람마다 익명 로그인을 따로 해서 도장·작성자가 실제로 다른 사람이 된다.
// 사용: node tools/seed_gemini.mjs <데이터.json> <방코드> [--dry]
// 방은 앱에서 먼저 만든다(이름은 [시험]으로 시작할 것). 넣은 뒤 같은 폴더에 날짜 맞추기 SQL(<데이터>.backdate.sql)도 만든다.
import fs from 'node:fs';
const [, , file, code, flag] = process.argv;
if (!file || !code) { console.error('사용: node tools/seed_gemini.mjs <데이터.json> <방코드> [--dry]'); process.exit(1); }
const cfg = fs.readFileSync(new URL('../js/config.js', import.meta.url), 'utf8');
const URL_ = cfg.match(/supabaseUrl:\s*'([^']+)'/)[1], KEY = cfg.match(/supabasePublishableKey:\s*'([^']+)'/)[1];
const D = JSON.parse(fs.readFileSync(file, 'utf8'));
const sum = D.items.reduce((a, i) => a + (i.amount || 0), 0);
console.log(`사람 ${D.people.length}명, 줄 ${D.items.length}건(합계 ${sum}원), 도장 ${D.stamps.length}개, 사말까 ${D.carts.length}건`);
if (flag === '--dry') process.exit(0);
const H = (tok) => ({ apikey: KEY, Authorization: 'Bearer ' + (tok || KEY), 'Content-Type': 'application/json' });
const login = async () => { const r = await fetch(URL_ + '/auth/v1/signup', { method: 'POST', headers: H(), body: '{}' }); if (!r.ok) throw new Error('signup ' + r.status + ' ' + await r.text()); return (await r.json()).access_token; };
const rpc = async (tok, fn, args) => { const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(tok), body: JSON.stringify(args) }); if (!r.ok) throw new Error(fn + ' ' + r.status + ' ' + await r.text()); const t = await r.text(); return t ? JSON.parse(t) : null; };
const tok = {};
for (const n of D.people) { tok[n] = await login(); await rpc(tok[n], 'tangjin_join', { p_code: code, p_nick: n }); }
const sql = ['-- 날짜 맞추기(시간은 한국 시간). 방 코드 ' + code, 'begin;'];
const when = (day, hour = 12) => `'2026-12-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(Math.floor(Math.random() * 50)).padStart(2, '0')}:00+09'`;
const itemIds = [];
for (const it of D.items) {
  const r = await rpc(tok[it.nick], 'tangjin_add_item', { p_code: code, p_nick: it.nick, p_name: it.name, p_amount: it.amount, p_kind: it.kind, p_photo: null });
  itemIds.push(r.id); sql.push(`update tangjin_items set created_at = ${when(it.day, it.hour)} where id = '${r.id}';`);
}
for (const s of D.stamps) await rpc(tok[s.nick], 'tangjin_stamp', { p_code: code, p_nick: s.nick, p_type: 'item', p_target: itemIds[s.item], p_kind: s.kind, p_line: s.line || '' });
for (const c of D.carts) {
  const r = await rpc(tok[c.nick], 'tangjin_add_cart', { p_code: code, p_nick: c.nick, p_url: 'https://example.com/' + encodeURIComponent(c.title), p_title: c.title, p_price: c.price, p_image: null });
  if (c.status !== 'think') await rpc(tok[c.nick], 'tangjin_set_cart_status', { p_code: code, p_id: r.id, p_status: c.status });
  for (const v of c.votes || []) await rpc(tok[v.nick], 'tangjin_stamp', { p_code: code, p_nick: v.nick, p_type: 'cart', p_target: r.id, p_kind: v.kind, p_line: v.line || '' });
  sql.push(`update tangjin_carts set created_at = ${when(c.day, 18)} where id = '${r.id}';`);
}
sql.push('commit;');
fs.writeFileSync(file.replace(/\.json$/, '') + '.backdate.sql', sql.join('\n') + '\n');
console.log('넣었어요. 날짜 맞추기 SQL:', file.replace(/\.json$/, '') + '.backdate.sql');
