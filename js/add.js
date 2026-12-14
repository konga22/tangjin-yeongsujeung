import * as store from './store.js';
import { S, go, render, view, D } from './app.js';
import { $, esc, won, pickFile, shrink, toast } from './ui.js';
import { parseCardSms } from './cardsms.js';

const A = { photo: null, amount: '', coins: 0, name: '' };
export const resetAdd = () => { A.photo = null; A.amount = ''; A.coins = 0; A.name = ''; };

export function addStep1() {
  view().innerHTML = `<section class="screen add"><div class="addtop"><h1>사진 한 장</h1><button class="x" id="x" aria-label="닫기">×</button></div>
    <button class="photobox" id="pb" style="${A.photo ? `background-image:url('${A.photo}')` : ''}">${A.photo ? '' : '<div class="hint"><div class="camglyph"></div>눌러서 찍기</div>'}</button>
    <div class="addspace"><button class="link" id="skip">사진 없이 넘어가기</button></div>
    <div class="foot"><button class="big" id="shoot">${A.photo ? '다음' : '사진 찍기'}</button></div></section>`;
  $('#x').onclick = () => { resetAdd(); go('#/money'); };
  const pick = async () => {
    const f = await pickFile('image/*', 'environment'); if (!f) return;
    const remote = store.isRemote(S.code);
    try { A.photo = await shrink(f, remote ? 1080 : 640, remote ? 0.8 : 0.7); go('#/add/2'); } catch { toast('사진을 열 수 없어요'); }
  };
  $('#pb').onclick = pick;
  $('#shoot').onclick = () => (A.photo ? go('#/add/2') : pick());
  $('#skip').onclick = () => go('#/add/2');
}

// 한 화면에서 끝: 금액 + 무엇을 + (사진은 고르면 붙는 칸 하나). 사진 먼저 찍던 단계를 없앴다(사용자: "방금 쓴 것 찍기가 불편").
// 주소로 미리 채우기: ?text=카드 문자(안드로이드 공유·아이폰 단축어) 또는 ?amt=12500&shop=스타벅스
export function addStep2(m, q) {
  const d = D(), hide = d.room.hide_amount, freq = store.frequent(d);
  if (q && (q.get('text') || q.get('amt'))) {
    const r = q.get('text') ? parseCardSms(q.get('text')) : { amount: +String(q.get('amt')).replace(/\D/g, ''), shop: (q.get('shop') || '').slice(0, 15) };
    if (r?.cancel) toast('취소 문자예요. 영수증에 안 찍었어요');
    else if (r && r.amount > 0) { A.amount = String(Math.min(r.amount, 9999999)); if (r.shop) A.name = r.shop; }
    else toast('문자에서 금액을 못 찾았어요. 직접 눌러 주세요');
    history.replaceState(null, '', location.pathname + location.search + '#/add');   // 새로고침해도 두 번 채우지 않게
  }
  const amtHtml = () => `${A.amount ? won(A.amount) : '0'}<small>원</small>`;
  const miniCoins = (n) => '<i class="coin" style="width:14px;height:14px;margin-left:6px;vertical-align:-2px"></i>'.repeat(Math.min(n, 3));
  view().innerHTML = `<section class="screen add"><div class="addtop"><h1>${hide ? '동전 몇 개?' : '얼마 썼어요?'}</h1><button class="x" id="x" aria-label="닫기">×</button></div>
    ${hide ? '' : `<div class="amt ${A.amount ? '' : 'empty'}" id="amt">${amtHtml()}</div>`}
    <div class="namerow"><button class="phototile ${A.photo ? 'has' : ''}" id="ph" aria-label="${A.photo ? '사진 바꾸기' : '사진 붙이기(선택)'}" style="${A.photo ? `background-image:url('${A.photo}')` : ''}">${A.photo ? '' : '<i class="camglyph"></i><span>사진</span>'}</button><input class="inp" id="nm" maxlength="15" placeholder="무엇을? (한 단어)" value="${esc(A.name)}" enterkeyhint="done"></div>
    <div class="chips" id="chips">${hide ? '' : '<button class="smsbtn" id="sms">카드 문자 붙여넣기</button>'}${freq.map((f, i) => `<button data-i="${i}">${esc(f.name)}${hide ? miniCoins(f.amount) : `<span class="mono">${won(f.amount)}</span>`}</button>`).join('')}</div>
    ${hide ? `<div class="coins">${[1, 2, 3].map((n) => `<button data-n="${n}" class="${A.coins === n ? 'on' : ''}"><span>${Array.from({ length: n }, () => '<i class="coin"></i>').join('')}</span>${n}개</button>`).join('')}</div>` : `<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div>`}
    <div class="foot"><button class="big" id="go" disabled>영수증에 찍기</button></div></section>`;
  const ok = () => { const n = $('#nm').value.trim(), has = hide ? A.coins : +A.amount > 0, g = $('#go'); g.disabled = !(n && has); g.textContent = !n ? '무엇을 썼는지 적어 주세요' : !has ? (hide ? '동전 개수를 골라 주세요' : '금액을 눌러 주세요') : '영수증에 찍기'; };
  const showAmt = () => { const a = $('#amt'); if (!a) return; a.innerHTML = amtHtml(); a.classList.toggle('empty', !A.amount); };
  const markCoins = () => document.querySelectorAll('.coins button').forEach((x) => x.classList.toggle('on', +x.dataset.n === A.coins));
  $('#x').onclick = () => { resetAdd(); go('#/money'); };
  $('#ph').onclick = async () => {
    const f = await pickFile('image/*', 'environment'); if (!f) return;
    const remote = store.isRemote(S.code); A.name = $('#nm').value;
    try { A.photo = await shrink(f, remote ? 1080 : 640, remote ? 0.8 : 0.7); addStep2(); } catch { toast('사진을 열 수 없어요'); }
  };
  const fillFrom = (txt) => {
    const r = parseCardSms(txt);
    if (r?.cancel) return toast('취소 문자예요. 영수증에 안 찍어요');
    if (!r) return toast('문자에서 금액을 못 찾았어요');
    A.amount = String(Math.min(r.amount, 9999999)); if (r.shop) { A.name = r.shop; $('#nm').value = r.shop; } showAmt(); ok();
    toast(r.shop ? `${r.shop} · ${won(r.amount)}원을 채웠어요` : `${won(r.amount)}원을 채웠어요. 무엇을 샀는지 적어 주세요`);
  };
  $('#sms')?.addEventListener('click', async () => {
    let txt = '';
    try { txt = await navigator.clipboard.readText(); } catch {}
    if (!txt || !/원/.test(txt)) txt = prompt('카드 결제 문자를 길게 눌러 복사한 뒤 여기에 붙여 넣어 주세요') || '';
    if (txt) fillFrom(txt);
  });
  $('#nm').oninput = (e) => { A.name = e.target.value; ok(); };
  document.querySelectorAll('.keys button').forEach((b) => { b.onclick = () => { const k = b.dataset.k; if (k === '⌫') A.amount = A.amount.slice(0, -1); else if ((A.amount + k).length <= 7) A.amount = (A.amount + k).replace(/^0+/, ''); showAmt(); ok(); }; });
  document.querySelectorAll('.coins button').forEach((b) => { b.onclick = () => { A.coins = +b.dataset.n; markCoins(); ok(); }; });
  document.querySelectorAll('#chips button').forEach((b) => { b.onclick = () => { const f = freq[+b.dataset.i]; A.name = f.name; $('#nm').value = f.name; if (hide) A.coins = Math.min(3, f.amount); else A.amount = String(f.amount); showAmt(); markCoins(); ok(); }; });
  ok();
  $('#go').onclick = (e) => {
    if (e.currentTarget.disabled) return; e.currentTarget.disabled = true;   // 두 번 눌러도 한 줄만
    const name = $('#nm').value.trim(), amount = hide ? A.coins : +A.amount, photo = A.photo; resetAdd();
    const dd = D();
    store.addItem(S.code, { name, amount, kind: 'spend', photo }).catch(() => { S.printItem = null; toast('올리지 못했어요. 다시 해 주세요'); render(); });
    S.printItem = dd.items[dd.items.length - 1]; go('#/money');
  };
}
