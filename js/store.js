// 저장소: 방마다 이 기기(localStorage) 또는 Supabase 중 한 곳에 둔다. 화면은 같은 함수만 부른다.
import { config } from './config.js';
import * as R from './remote.js';
import { seedDemo, SEED_V, seedPublic, PUB_V } from './seed.js';
import { autoNick } from './ui.js';

const K = { uid: 'tj:v1:uid', nick: 'tj:v1:nick', rooms: 'tj:v1:rooms', cur: 'tj:v1:cur', seen: 'tj:v1:seen:' };
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const mkcode = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };

let localUid = ls.get(K.uid, null); if (!localUid) { localUid = 'u_' + rid().slice(0, 12); ls.set(K.uid, localUid); }
let active = null;   // 지금 보고 있는 방 코드. 서버 방이면 내 번호는 서버가 정한 값(auth.uid), 이 기기 방이면 이 기기 번호
export const me = { get uid() { return active && isRemote(active) && R.userId() ? R.userId() : localUid; }, nick: ls.get(K.nick, null) };
if (!me.nick) { me.nick = autoNick(); ls.set(K.nick, me.nick); }
export const setNick = (n) => { me.nick = n.trim().slice(0, 12) || me.nick; ls.set(K.nick, me.nick); };

export let remoteOn = false;           // 서버 쓸 수 있는지(시작할 때 한 번 본다)
export const initStore = async () => { remoteOn = await R.probe(); return remoteOn; };

/* ---------- 방 목록(기억) ---------- */
export const rooms = () => ls.get(K.rooms, []);
const rememberRoom = (code, remote) => { const l = rooms().filter((r) => r.code !== code); l.push({ code, remote }); ls.set(K.rooms, l); };
export const isDemo = (code) => /^DEMO\d?$/.test(code || '');
export const current = () => ls.get(K.cur, null);
export const setCurrent = (code) => { active = code; ls.set(K.cur, code); };
export const isRemote = (code) => { const r = rooms().find((x) => x.code === code); return r ? r.remote : (!isDemo(code) && remoteOn); };

/* ---------- 이 기기 저장 ---------- */
const lkey = (code) => 'tj:v1:room:' + code;
const lget = (code) => ls.get(lkey(code), null);
const lput = (code, d) => { if (!ls.set(lkey(code), d)) throw new Error('이 기기 저장 공간이 가득 찼어요'); };

/* ---------- 읽기(캐시) ---------- */
// 목데이터 사진: img/mock/index.json 에 적힌 파일만 쓴다(없으면 글자 그림). 못 읽으면 빈 목록.
async function mockPhotos() { try { const r = await fetch('img/mock/index.json', { cache: 'no-cache' }); return r.ok ? new Set(await r.json()) : new Set(); } catch { return new Set(); } }
const cache = {};
export const data = (code) => cache[code] || null;
export async function load(code) {
  active = code;
  if (!isRemote(code)) {
    let d = lget(code);
    if (isDemo(code) && (!d || d.v !== SEED_V)) { d = seedDemo(code, me.uid, me.nick, await mockPhotos()); lput(code, d); rememberRoom(code, false); }
    if (!d) return null;
    return (cache[code] = d);
  }
  const d = await R.rpc('tangjin_get_room', { p_code: code });
  if (!d) return null;
  return (cache[code] = norm(d));
}
const norm = (d) => ({ room: d.room, items: (d.items || []).map(t), carts: (d.carts || []).map(t), times: (d.times || []).map(t), stamps: (d.stamps || []).map(t) });
const t = (x) => ({ ...x, created_at: new Date(x.created_at).getTime() });

/* ---------- 쓰기 ---------- */
export async function createRoom(name, hide) {
  if (remoteOn) {
    const d = await R.rpc('tangjin_create_room', { p_name: name, p_hide: hide, p_nick: me.nick });
    rememberRoom(d.room.code, true); setCurrent(d.room.code); cache[d.room.code] = norm(d); return d.room.code;
  }
  const code = mkcode();
  lput(code, { room: { id: code, code, name, hide_amount: hide, show_time: false, created_at: Date.now(), owner_id: localUid }, items: [], carts: [], times: [], stamps: [] });
  rememberRoom(code, false); setCurrent(code); return code;
}
export async function joinRoom(code) {   // 초대 링크로 들어온 사람을 방에 기억(서버 방은 멤버로 기록)
  const remote = isRemote(code); rememberRoom(code, remote); setCurrent(code);
  if (remote) { try { await R.rpc('tangjin_join', { p_code: code, p_nick: me.nick }); } catch {} }
}
async function photoUrl(code, p, folder = code) { return p && p.startsWith('data:') && isRemote(code) ? await R.uploadPhoto(folder, p) : p; }

export async function addItem(code, { name, amount, kind = 'spend', photo = null }) {
  const it = { id: 'tmp_' + rid(), author_id: me.uid, nick: me.nick, name, amount, kind, photo, created_at: Date.now() };
  const d = cache[code] || (cache[code] = await load(code));
  d.items.push(it);                                    // 먼저 화면에 올린다
  try {
    if (isRemote(code)) {
      const url = await photoUrl(code, photo);
      const real = await R.rpc('tangjin_add_item', { p_code: code, p_nick: me.nick, p_name: name, p_amount: amount, p_kind: kind, p_photo: url });
      Object.assign(it, t(real));
    } else { it.id = 'i_' + rid().slice(0, 8); lput(code, d); }
  } catch (e) { d.items = d.items.filter((x) => x !== it); throw e; }
  return it;
}
// scope: 'room'(친구끼리만) | 'all'(전국에도, 익명). 전국 글 사진은 pub/ 폴더에 올린다(경로에 방 코드가 안 남게)
export async function addCart(code, { url, title, price, image, scope = 'room' }) {
  const c = { id: 'tmp_' + rid(), author_id: me.uid, nick: me.nick, url, title, price, image, status: 'think', scope: 'room', pub_sara: 0, pub_chama: 0, created_at: Date.now() };
  const d = cache[code] || (cache[code] = await load(code)); d.carts.push(c);
  try {
    if (isRemote(code)) { const u = await photoUrl(code, image, scope === 'all' ? 'pub' : code); Object.assign(c, t(await R.rpc('tangjin_add_cart', { p_code: code, p_nick: me.nick, p_url: url, p_title: title, p_price: price, p_image: u }))); }
    else { c.id = 'c_' + rid().slice(0, 8); lput(code, d); }
  } catch (e) { d.carts = d.carts.filter((x) => x !== c); throw e; }
  if (scope === 'all') { try { await setCartScope(code, c.id, 'all'); } catch { c.pubFail = true; } }   // 전국 올리기가 실패해도 친구끼리 글은 남는다
  return c;
}
export async function setCartScope(code, id, scope) {
  const d = cache[code]; const c = d.carts.find((x) => x.id === id); if (!c) return; const old = c.scope; c.scope = scope;
  try { if (isRemote(code)) await R.rpc('tangjin_set_cart_scope', { p_code: code, p_id: id, p_scope: scope }); else lput(code, d); } catch (e) { c.scope = old; throw e; }
}

/* ---------- 전국 사말까(익명) ---------- */
// 서버 방을 보고 있으면 서버 전국 목록, 시연(이 기기) 방이면 이 기기 예시 목록 + 이 기기 방에서 전국으로 올린 글
const pubRemote = () => remoteOn && !!active && isRemote(active);
const PK = 'tj:v1:pub';
async function localPub() {
  let p = ls.get(PK, null);
  if (!p || p.v !== PUB_V) { p = { v: PUB_V, posts: seedPublic(await mockPhotos()), votes: {}, reports: {} }; ls.set(PK, p); }
  return p;
}
export async function publicFeed(before) {
  if (pubRemote()) return (await R.rpc('tangjin_public_feed', { p_before: before ? new Date(before).toISOString() : null, p_limit: 30 }) || []).map(t);
  const p = await localPub();
  const mine = rooms().filter((r) => !r.remote).flatMap((r) => (lget(r.code)?.carts || []).filter((c) => c.scope === 'all' && c.author_id === localUid))
    .map((c) => ({ id: c.id, title: c.title, price: c.price, url: c.url, image: c.image, status: c.status, created_at: c.created_at, sara: 0, chama: 0, mine: true }));
  return [...p.posts.filter((x) => !p.reports[x.id]), ...mine].map((x) => {
    const my = p.votes[x.id] || null;
    return { ...x, my, sara: x.sara + (my === '사라' ? 1 : 0), chama: x.chama + (my === '참아' ? 1 : 0) };
  }).sort((a, b) => b.created_at - a.created_at);
}
export async function publicVote(id, kind) {
  if (pubRemote()) return R.rpc('tangjin_public_vote', { p_id: id, p_kind: kind });
  const p = await localPub(); p.votes[id] = p.votes[id] === kind ? null : kind; ls.set(PK, p); return null;
}
export async function publicReport(id) {
  if (pubRemote()) return R.rpc('tangjin_public_report', { p_id: id });
  const p = await localPub(); p.reports[id] = true; ls.set(PK, p);
}
export async function setCartStatus(code, id, status) {
  const d = cache[code]; const c = d.carts.find((x) => x.id === id); if (!c) return; const old = c.status; c.status = status;
  try { if (isRemote(code)) await R.rpc('tangjin_set_cart_status', { p_code: code, p_id: id, p_status: status }); else lput(code, d); } catch (e) { c.status = old; throw e; }
}
export async function addTime(code, { image, date }) {
  const x = { id: 'tmp_' + rid(), author_id: me.uid, nick: me.nick, date, image, created_at: Date.now() };
  const d = cache[code] || (cache[code] = await load(code)); d.times.push(x);
  try {
    if (isRemote(code)) { const u = await photoUrl(code, image); Object.assign(x, t(await R.rpc('tangjin_add_time', { p_code: code, p_nick: me.nick, p_date: date, p_image: u }))); }
    else { x.id = 't_' + rid().slice(0, 8); lput(code, d); }
  } catch (e) { d.times = d.times.filter((y) => y !== x); throw e; }
  return x;
}
// 한 사람이 한 대상에 도장 하나(바꾸기 가능). line은 한 줄 댓글.
export async function putStamp(code, target_type, target_id, kind, line = '') {
  const d = cache[code]; const old = d.stamps.find((s) => s.target_id === target_id && s.author_id === me.uid);
  const s = { target_type, target_id, author_id: me.uid, nick: me.nick, kind, line: line.slice(0, 60), created_at: Date.now() };
  d.stamps = d.stamps.filter((x) => x !== old); d.stamps.push(s);
  try { if (isRemote(code)) await R.rpc('tangjin_stamp', { p_code: code, p_nick: me.nick, p_type: target_type, p_target: target_id, p_kind: kind, p_line: s.line }); else lput(code, d); }
  catch (e) { d.stamps = d.stamps.filter((x) => x !== s); if (old) d.stamps.push(old); throw e; }
  return s;
}
export async function updateRoom(code, patch) {
  const d = cache[code]; const r = d.room; const old = { ...r }; Object.assign(r, patch);
  try { if (isRemote(code)) await R.rpc('tangjin_update_room', { p_code: code, p_name: r.name, p_show_time: !!r.show_time }); else lput(code, d); } catch (e) { Object.assign(r, old); throw e; }
}
export function resetLocal(code) { localStorage.removeItem(lkey(code)); delete cache[code]; }

/* ---------- 파생 값 ---------- */
export const monthOf = (d) => { const last = d.items.length ? new Date(Math.max(...d.items.map((i) => i.created_at))) : new Date(); return { y: last.getFullYear(), m: last.getMonth() }; };
export function stats(d) {
  const { y, m } = monthOf(d); const inM = (t_) => { const x = new Date(t_); return x.getFullYear() === y && x.getMonth() === m; };
  const items = d.items.filter((i) => inM(i.created_at) && i.kind !== 'none');
  const total = items.reduce((a, i) => a + i.amount, 0);
  const saved = d.carts.filter((c) => c.status === 'saved').reduce((a, c) => a + (c.price || 0), 0);
  const byWho = {}; items.forEach((i) => { byWho[i.nick] = (byWho[i.nick] || 0) + i.amount; });
  const king = Object.entries(byWho).sort((a, b) => b[1] - a[1])[0] || null;
  return { y, m, items, total, saved, king };
}
export const stampsOf = (d, id) => d.stamps.filter((s) => s.target_id === id);
export const lastSeen = (code) => ls.get(K.seen + code, 0);
export const markSeen = (code) => ls.set(K.seen + code, Date.now());
// 내가 자주 찍은 것 최대 3개(이름+금액이 같은 것끼리 센다)
export function frequent(d) {
  const c = {}; d.items.filter((i) => i.author_id === me.uid && i.kind !== 'none').forEach((i) => { const k = i.name + '|' + i.amount; c[k] = c[k] || { name: i.name, amount: i.amount, n: 0 }; c[k].n++; });
  return Object.values(c).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3);
}
