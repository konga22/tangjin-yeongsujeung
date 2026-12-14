// 공용 상태·주소 이동·방 위쪽 줄(방 이름 + 탭). 화면 파일들이 여기서 가져다 쓴다.
import * as store from './store.js';
import { $, esc, toast, closeSheet, inviteLink } from './ui.js';

export const S = { code: null, printItem: null, news: null, popIds: new Set(), nightOpen: false };
export const routes = [];                    // [정규식, 함수]
export const view = () => $('#view');
export const go = (h) => { if (location.hash === h) render(); else location.hash = h; };
export function parse() { const raw = location.hash.replace(/^#/, '') || '/'; const [path, q] = raw.split('?'); return { path, q: new URLSearchParams(q || '') }; }
export async function render() {
  closeSheet(); const { path, q } = parse();
  for (const [re, fn] of routes) { const m = path.match(re); if (m) { try { await fn(m, q); } catch (e) { fail(e); } return; } }
  go('#/');
}
export function fail(e) {
  console.error(e);
  view().innerHTML = `<section class="screen notfound"><h1>불러오지 못했어요</h1><p class="sub">네트워크를 확인하고 다시 해 주세요.</p><button class="big" id="retry" style="max-width:260px">다시 불러오기</button></section>`;
  $('#retry').onclick = () => render();
}
export const loading = () => { view().innerHTML = `<section class="screen" style="align-items:center;justify-content:center"><span class="spin"></span></section>`; };
export const D = () => store.data(S.code);
export const isNight = () => { const h = new Date().getHours(); return h >= 22 || h < 5; };
export const timeOpen = () => isNight() || !!D()?.room.show_time;

// 방 위쪽(86px 두 줄): 왼쪽 방 고르기 알약(멤버 얼굴 + 방 이름 + ▾) · 오른쪽 초대, 아래 탭 3개(사말까 · 돈 탕진 · 시간 탕진).
// 시간 탕진은 늘 보이고, 밤 10시~새벽 5시에는 탭에 빨간 점이 켜진다(낮에는 '22시'). Gemini 016 반영.
export const people = (d = D()) => {
  const m = new Map(); const add = (id, nick) => { if (id && nick && !m.has(id)) m.set(id, nick); };
  add(store.me.uid, store.me.nick || '나');
  [...(d?.items || []), ...(d?.carts || []), ...(d?.times || []), ...(d?.stamps || [])].forEach((x) => add(x.author_id, x.nick));
  return [...m].map(([id, nick]) => ({ id, nick }));
};
const initial = (n) => Array.from(String(n || '?').trim())[0] || '?';
export function headHtml(tab) {
  const d = D(), r = d.room, ppl = people(d).slice(0, 3);
  const night = timeOpen();   // 밤 10시~새벽 5시, 또는 시연 스위치
  return `<div class="head"><div class="top">
      <button class="rswitch" id="h-name" aria-label="${esc(r.name)} · 멤버 보기와 방 바꾸기"><span class="faces">${ppl.map((p) => `<i>${esc(initial(p.nick))}</i>`).join('')}</span><b>${esc(r.name)}</b>${store.isDemo(S.code) ? '<em>예시</em>' : ''}<span class="chev" aria-hidden="true">▾</span></button>
      <button class="invbtn" id="h-invite"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>초대</button></div>
    <div class="tabs"><button data-t="" class="${tab === 'cart' ? 'on' : ''}">사말까</button><button data-t="money" class="${tab === 'money' ? 'on' : ''}">돈 탕진</button><button data-t="time" class="${tab === 'time' ? 'on' : ''}">시간 탕진${night ? '<i class="led" aria-label="지금 열림"></i>' : '<small>22시</small>'}</button></div></div>`;
}
export function bindHead() {
  document.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => go('#/' + b.dataset.t); });
  $('#h-invite').onclick = () => copyInvite();
  $('#h-name').onclick = () => import('./home.js').then((m) => m.roomSheet());
}
export async function copyInvite(item) {
  const link = inviteLink(S.code, item);
  try { await navigator.clipboard.writeText(link); toast('초대 링크를 복사했어요'); }
  catch { if (navigator.share) { try { await navigator.share({ url: link, title: '탕진영수증' }); return; } catch {} } prompt('이 링크를 복사해 보내세요', link); }
}
