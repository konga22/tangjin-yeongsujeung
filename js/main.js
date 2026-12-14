import * as store from './store.js';
import { S, routes, render, go, D } from './app.js';
import { homeRoute, drawHome } from './home.js';
import { addStep1, addStep2, resetAdd } from './add.js';
import { cartRoute, publicRoute, timeRoute, timeNewRoute, drawCart, drawTime } from './cart.js';
import { startRoute, inviteRoute } from './invite.js';
import { cardRoute } from './card.js';
import { stageRoute } from './stage.js';

const need = (fn) => async (...a) => { if (!S.code) return go('#/start'); if (!store.data(S.code)) { try { await store.load(S.code); } catch { return go('#/'); } } return fn(...a); };
// 첫 화면은 사말까(사용자 지시 12/14: 사말까가 메인, 돈 탕진이 서브). 옛 주소 #/cart 는 첫 화면으로 보낸다.
routes.push([/^\/r\/([A-Za-z0-9]+)$/, inviteRoute], [/^\/start$/, startRoute], [/^\/add$/, need(addStep2)], [/^\/add\/2$/, need(addStep2)],
  [/^\/cart$/, () => go('#/')], [/^\/all$/, publicRoute], [/^\/money$/, homeRoute], [/^\/time$/, timeRoute], [/^\/time\/new$/, need(timeNewRoute)], [/^\/card$/, cardRoute], [/^\/stage$/, stageRoute], [/^\/$/, cartRoute]);

(async () => {
  await store.initStore();
  const q = new URLSearchParams(location.search);
  // 카드 문자 받기: 안드로이드 공유(share_target → ?text=) · 아이폰 단축어(?text= 또는 ?amt=&shop=)는 돈 탕진 입력 화면을 채워서 연다
  if (q.get('text') || q.get('amt')) {
    const p = new URLSearchParams(); ['text', 'amt', 'shop'].forEach((k) => q.get(k) && p.set(k, q.get(k)));
    ['text', 'amt', 'shop', 'title', 'url'].forEach((k) => q.delete(k));
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + '#/add?' + p);
  }
  const dq = q.get('demo'), dcode = dq ? (dq === '1' || dq === 'DEMO' ? 'DEMO' : 'DEMO' + String(dq).replace(/\D/g, '')) : null;
  if (dcode && store.isDemo(dcode)) { await store.load(dcode); store.setCurrent(dcode); }
  // 방이 하나도 없는 첫 방문자(초대 링크로 온 사람 제외)에게는 예시 방을 바로 보여 준다. 내 방은 설정의 '다른 방 만들기'로.
  else if (!store.rooms().length && !/^#\/(r\/|start)/.test(location.hash) && !q.get('local')) { await store.load('DEMO'); store.setCurrent('DEMO'); }
  S.code = store.current();
  if (S.code && !store.rooms().some((r) => r.code === S.code)) S.code = null;
  window.addEventListener('hashchange', render);
  render();
  // 서버 방은 8초마다 새로 읽는다(보는 중이고 입력 중이 아닐 때만)
  setInterval(async () => {
    if (!S.code || !store.isRemote(S.code) || document.hidden || document.querySelector('#sheet-root .sheet') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    const p = location.hash.replace(/^#/, '').split('?')[0] || '/'; if (!['/', '/money', '/time'].includes(p)) return;
    try { const before = JSON.stringify(D()); await store.load(S.code); if (JSON.stringify(D()) !== before) { p === '/money' ? drawHome() : p === '/' ? drawCart() : drawTime(); } } catch {}
  }, 8000);
  if ('serviceWorker' in navigator && false) navigator.serviceWorker.register('sw.js');
})();
