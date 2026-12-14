import { maybeTour } from './tutorial.js';
import * as store from './store.js';
import { S, go, view, loading } from './app.js';
import { $, esc, won, toast, haptic } from './ui.js';
import { amountText } from './home.js';

export async function startRoute(m, q) {
  const has = store.rooms().length > 0; setTimeout(maybeTour, 0);
  view().innerHTML = `<section class="screen start"><h1>${has && q.get('new') ? '새 방 만들기' : '탕진영수증'}</h1>
    <button class="big" id="mk">방 만들기</button>
    <div class="setrow coinopt"><span>금액 숨기고 동전으로 쓰기<small>친구끼리 금액 부담 없이</small></span><button class="switch" id="coin" aria-label="동전 단계 방으로 만들기"></button></div>
    ${has ? `<button class="link" id="back">돌아가기</button>` : `<button class="link" id="demo">시연 방 구경하기</button>`}</section>`;
  const coin = $('#coin'); coin.onclick = () => coin.classList.toggle('on');
  $('#mk').onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { S.code = await store.createRoom('우리 방', coin.classList.contains('on')); S.news = null; go('#/'); } catch { b.disabled = false; toast('방을 만들지 못했어요. 다시 해 주세요'); }
  };
  const dm = $('#demo'); if (dm) dm.onclick = async () => { await store.load('DEMO'); store.setCurrent('DEMO'); S.code = 'DEMO'; S.news = null; go('#/'); };
  const bk = $('#back'); if (bk) bk.onclick = () => go('#/');
}

// 초대 링크 첫 화면: 가입 없이 최신 항목 + 도장 두 개
export async function inviteRoute(m, q) {
  const code = m[1].toUpperCase(); loading();
  let d; try { d = await store.load(code); } catch { d = null; }
  if (!d) return notFound();
  const itemId = q.get('item');
  const sorted = [...d.items].filter((i) => i.kind !== 'none').sort((a, b) => b.created_at - a.created_at);
  const cart = itemId ? d.carts.find((c) => c.id === itemId) : null;
  // 항목을 안 찍은 초대 링크는 사말까(메인)의 가장 최근 '고민 중' 상품부터, 없으면 최근 영수증 한 줄
  const latestCart = !itemId ? [...d.carts].filter((c) => c.status === 'think').sort((a, b) => b.created_at - a.created_at)[0] : null;
  const item = cart || latestCart ? null : (itemId && d.items.find((i) => i.id === itemId)) || sorted[0];
  const cartT = cart || latestCart, target = cartT || item;
  const type = cartT ? 'cart' : 'item', kinds = cartT ? ['사라', '참아'] : ['ㅇㅈ', '미쳤냐'];
  const hide = d.room.hide_amount;
  if (!target) {   // 방이 비어 있으면 바로 들어와서 첫 줄을 찍게 한다
    view().innerHTML = `<section class="screen notfound"><h1>${esc(d.room.name)}</h1><p class="sub">아직 영수증이 비었어요</p><button class="big" id="join" style="max-width:300px">내 것 먼저 찍기</button></section>`;
    $('#join').onclick = async () => { await store.joinRoom(code); S.code = code; S.news = null; go('#/add'); }; return;
  }
  const img = (cartT ? cartT.image : item.photo) || '';
  const title = cartT ? cartT.title : item.name;
  const price = cartT ? (cartT.price ? won(cartT.price) + '원' : '') : amountText(item, hide) + (item.kind === 'none' || hide ? '' : '원');
  view().innerHTML = `<section class="screen invite"><div class="hero"><div class="photo" style="${img ? `background-image:url('${img.replace(/'/g, '%27')}')` : ''}"></div>
    <div class="info"><b>${esc(title)}</b><span class="mono">${price}</span></div><div class="by">${esc(target.nick)}님이 올렸어요</div></div>
    <div class="ask">${esc(target.nick)}님이 도장을 기다려요</div>
    <div class="two">${kinds.map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div></section>`;
  document.querySelectorAll('.two button').forEach((b) => { b.onclick = async () => {
    document.querySelectorAll('.two button').forEach((x) => (x.disabled = true)); haptic([10, 22, 26]);
    const kind = b.dataset.k; await store.joinRoom(code); S.code = code; S.news = null;
    try { await store.putStamp(code, type, target.id, kind, ''); } catch { toast('도장을 찍지 못했어요'); }
    joined(code, type, target, kind);
  }; });
}
function joined(code, type, target, kind) {
  view().innerHTML = `<section class="screen joined"><div class="bigstamp" data-k="${esc(kind)}">${esc(kind)}</div><h1>방에 들어왔어요</h1>
    <input class="inp" id="nn" maxlength="10" value="${esc(store.me.nick)}" aria-label="내 별명">
    <button class="big" id="mine">${type === 'cart' ? '나도 살까 말까 올리기' : '내 것도 하나 찍기'}</button><button class="link" id="home">방 구경하기</button></section>`;
  const save = async () => { const v = $('#nn').value.trim(); if (v && v !== store.me.nick) { store.setNick(v); try { await store.putStamp(code, type, target.id, kind, ''); } catch {} } };
  $('#mine').onclick = async () => { await save(); go(type === 'cart' ? '#/?up=1' : '#/add'); };
  $('#home').onclick = async () => { await save(); go(type === 'cart' ? '#/' : '#/money'); };
}
function notFound() {
  view().innerHTML = `<section class="screen notfound"><h1>이 방을 찾을 수 없어요.</h1><button class="big" id="mk" style="max-width:260px">방 만들기</button></section>`;
  $('#mk').onclick = () => go('#/start?new=1');
}
