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

// 방 위쪽: 방 이름, 작은 도구, 탭. 시간 탕진은 밤 10시 이후(또는 시연 스위치)에만 작은 배지로 뜬다.
export function headHtml(tab) {
  const r = D().room;
  return `<div class="head"><div class="top"><button class="rname" id="h-name">${esc(r.name)}</button>
    <div class="tools">${store.isDemo(S.code) ? '<button id="h-mine" class="demotag">예시 방 · 내 방 만들기</button>' : ''}<button id="h-invite">초대 링크</button></div></div>
    <div class="tabs"><button data-t="" class="${tab === 'cart' ? 'on' : ''}">사말까</button><button data-t="money" class="${tab === 'money' ? 'on' : ''}">돈 탕진</button>
    ${timeOpen() ? `<button class="badge ${tab === 'time' ? 'on' : ''}" data-t="time">시간 탕진</button>` : ''}</div></div>`;
}
export function bindHead() {
  document.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => go('#/' + b.dataset.t); });
  $('#h-invite').onclick = () => copyInvite();
  const mine = $('#h-mine'); if (mine) mine.onclick = () => go('#/start?new=1');
  $('#h-name').onclick = () => import('./home.js').then((m) => m.settingsSheet());
}
export async function copyInvite(item) {
  const link = inviteLink(S.code, item);
  try { await navigator.clipboard.writeText(link); toast('초대 링크를 복사했어요'); }
  catch { if (navigator.share) { try { await navigator.share({ url: link, title: '탕진영수증' }); return; } catch {} } prompt('이 링크를 복사해 보내세요', link); }
}
