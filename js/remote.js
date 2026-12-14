// Supabase 연결(라이브러리 없이 fetch만). 표는 직접 못 읽고 tangjin_ 함수(RPC)로만 쓴다. 공개(publishable) 키만 쓴다.
import { config } from './config.js';
const URL_ = (config.supabaseUrl || '').replace(/\/$/, '');
const KEY = config.supabasePublishableKey;
export const configured = !!(URL_ && KEY) && !new URLSearchParams(location.search).get('local');
const SK = 'tj:v1:session';
let session = null;
const H = (extra = {}) => ({ apikey: KEY, Authorization: `Bearer ${session?.access_token || KEY}`, 'Content-Type': 'application/json', ...extra });
const to = (ms) => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
const jj = async (resp) => { if (!resp.ok) { const t = await resp.text().catch(() => ''); const e = new Error(`HTTP ${resp.status}`); e.body = t; throw e; } const t = await resp.text(); return t ? JSON.parse(t) : null; };

// 익명 로그인: 가입 없이 쓴다. 서버가 사용자 번호(auth.uid)를 정하므로 남의 이름으로 쓸 수 없다. 대시보드에서 Anonymous sign-ins 가 켜져 있어야 한다.
async function auth() {
  try { session = JSON.parse(localStorage.getItem(SK) || 'null'); } catch { session = null; }
  const now = Date.now() / 1000;
  if (session && session.expires_at > now + 60) return;
  if (session?.refresh_token) {
    try { session = await jj(await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: H(), body: JSON.stringify({ refresh_token: session.refresh_token }), signal: to(8000) })); localStorage.setItem(SK, JSON.stringify(session)); return; } catch { session = null; }
  }
  session = await jj(await fetch(`${URL_}/auth/v1/signup`, { method: 'POST', headers: H(), body: JSON.stringify({ data: {} }), signal: to(8000) }));
  localStorage.setItem(SK, JSON.stringify(session));
}
export const userId = () => session?.user?.id || null;

export async function rpc(fn, args = {}, ms = 10000, anon = false) {
  if (!anon) await auth();
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: JSON.stringify(args), signal: to(ms) });
  if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error(`HTTP ${r.status}`); e.body = t; throw e; }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
// 서버가 켜져 있고 이 앱의 함수가 적용됐고 익명 로그인이 되는지 한 번 본다
export async function probe() { if (!configured) return false; try { if ((await rpc('tangjin_ping', {}, 4000, true)) !== true) return false; await auth(); return !!userId(); } catch { return false; } }

// folder: 방 코드(방 안 사진) 또는 'pub'(전국 사말까 사진: 경로에 방 코드가 남지 않게)
export async function uploadPhoto(folder, dataUrl) {
  await auth();
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const r = await fetch(`${URL_}/storage/v1/object/tangjin-photos/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${session?.access_token || KEY}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: blob, signal: to(30000) });
  if (!r.ok) throw new Error('사진 올리기 실패 ' + r.status);
  return `${URL_}/storage/v1/object/public/tangjin-photos/${path}`;
}
// 상품 주소 읽기(Edge Function). 실패하면 던진다 → 화면이 캡처 올리기 칸을 띄운다.
export async function fetchOg(link) {
  await auth();
  const r = await fetch(`${URL_}/functions/v1/${config.ogFunction}`, { method: 'POST', headers: H(), body: JSON.stringify({ url: link }), signal: to(9000) });
  if (!r.ok) throw new Error('og ' + r.status);
  const o = await r.json(); if (!o || (!o.title && !o.image)) throw new Error('og empty'); return o;
}
export const ogAvailable = () => configured;
