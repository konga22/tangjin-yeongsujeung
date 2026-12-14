import { maybeTour, showTour } from './tutorial.js';
import * as store from './store.js';
import { S, go, render, view, D, headHtml, bindHead, copyInvite, loading, people } from './app.js';
import { $, esc, won, dlabel, dkey, todayKey, ago, sheet, toast, banner, haptic, reduceMotion, closeSheet } from './ui.js';

const coinHtml = (n) => Array.from({ length: Math.min(n, 3) }, () => '<i class="coin"></i>').join('') + (n > 3 ? n : '');
export const amountText = (it, hide) => (it.kind === 'none' ? '0원' : hide ? coinHtml(it.amount) : won(it.amount));
function amountSpans(it, hide, print) {
  if (it.kind === 'none') return '0원';
  if (hide) return coinHtml(it.amount);
  const s = won(it.amount); if (!print) return s;
  const n = s.length; return [...s].map((c, i) => `<span class="ch" style="animation-delay:${(n - 1 - i) * 0.03}s">${esc(c)}</span>`).join('');
}
function stampChips(list, mineId, pop) {
  const g = {}; list.forEach((s) => { (g[s.kind] = g[s.kind] || { n: 0, mine: false }).n++; if (s.author_id === mineId) g[s.kind].mine = true; });
  return Object.entries(g).map(([k, v]) => `<span class="stp ${v.mine ? 'mine' : ''} ${pop ? 'pop' : ''}" data-k="${esc(k)}">${esc(k)}${v.n > 1 ? `<i>${v.n}</i>` : ''}</span>`).join('');
}
export function rowHtml(it, d, print) {
  const hide = d.room.hide_amount, st = store.stampsOf(d, it.id), withLine = st.filter((s) => s.line).sort((a, b) => b.created_at - a.created_at)[0];
  const pop = S.popIds.has(it.id);
  const th = it.kind === 'none' ? '<div class="th">0</div>' : `<div class="th" style="${it.photo ? `background-image:url('${it.photo.replace(/'/g, '%27')}')` : ''}"></div>`;
  const cm = withLine ? `<span class="cm">${esc(withLine.nick)} · ${esc(withLine.line)}</span>` : `<span class="cm">${esc(it.nick)} · ${ago(it.created_at)}</span>`;
  return `<button class="row ${it.kind === 'none' ? 'zero' : ''} ${print ? 'printing' : ''}" data-id="${esc(it.id)}">${th}<div class="nm">${esc(it.name)}</div><div class="am">${amountSpans(it, hide, print)}</div><div class="meta">${stampChips(st, store.me.uid, pop)}${cm}</div></button>`;
}
const ratio = (st, hide) => { const sv = hide ? Math.round(st.saved / 4500) : st.saved; return st.total + sv > 0 ? st.total / (st.total + sv) : 0; };   // 동전 방은 아낀 돈도 동전 개수(4,500원=1개)로 맞춘다   // 탕진 비중: 쓴 돈 ÷ (쓴 돈 + 아낀 돈)
function bigNumber(d, st) {
  const hide = d.room.hide_amount;
  return hide ? `<u>${st.total}</u><small>개</small>` : `<u>${won(st.total)}</u><small>원</small>`;
}
function newsLine() {
  const n = S.news; if (!n || !n.length) return '';
  const f = n[0]; return `${esc(f.nick)}가 ${esc(f.itemName)}에 ${esc(f.kind)} 도장${n.length > 1 ? ` · ${n.length - 1}개 더` : ''}`;
}
function computeNews(d) {
  const seen = store.lastSeen(S.code);
  const mine = new Set(d.items.filter((i) => i.author_id === store.me.uid).map((i) => i.id));
  const news = d.stamps.filter((s) => s.target_type === 'item' && mine.has(s.target_id) && s.author_id !== store.me.uid && s.created_at > seen).sort((a, b) => b.created_at - a.created_at)
    .map((s) => ({ ...s, itemName: d.items.find((i) => i.id === s.target_id)?.name || '' }));
  S.news = news; S.popIds = new Set(news.map((s) => s.target_id)); store.markSeen(S.code);
}

export async function homeRoute() {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) { loading(); const d = await store.load(S.code); if (!d) { store.setCurrent(null); S.code = null; return go('#/start'); } }
  if (S.news === null) computeNews(D());
  drawHome(); maybeTour();
}
export function drawHome() {
  const d = D(), st = store.stats(d), hide = d.room.hide_amount, today = todayKey();
  const items = [...d.items].sort((a, b) => b.created_at - a.created_at);   // 최신이 위
  let html = '', lastDay = '';
  for (const it of items) { const k = dkey(it.created_at); if (k !== lastDay) { html += `<div class="daymark">${dlabel(it.created_at)}</div>`; lastDay = k; } html += rowHtml(it, d, S.printItem === it); }
  const doneToday = items.some((i) => i.kind === 'none' && i.author_id === store.me.uid && dkey(i.created_at) === today) || items.some((i) => i.author_id === store.me.uid && i.kind !== 'none' && dkey(i.created_at) === today);
  const zero = doneToday ? '' : `<button class="zero-line" id="zero">오늘 무지출</button>`;
  view().innerHTML = `<section class="screen">${headHtml('money')}
    <div class="total">${S.news?.length ? `<div class="news">${newsLine()}</div>` : ''}<div class="big-n">${bigNumber(d, st)}</div>
    <div class="lcd"><i class="led ${ratio(st, hide) >= .8 ? 'hot' : ''}"></i><span>${st.m + 1}월 집계 · ${d.items.filter((i) => i.kind !== 'none').length}건${hide ? ' · 동전' : ''}</span><b>아낀 돈 +${hide ? Math.round(st.saved / 4500) + '개' : won(st.saved) + '원'}</b></div>
    <div class="seg" role="img" aria-label="탕진 비중 ${Math.round(ratio(st, hide) * 100)}%">${Array.from({ length: 20 }, (_, i) => `<i class="${i < Math.round(ratio(st, hide) * 20) ? (ratio(st, hide) >= .8 ? 'hot' : 'on') : ''}"></i>`).join('')}</div></div>
    <div class="paperwrap"><div class="paper" id="paper"><div class="tear"></div>${zero}${html || '<div class="empty-msg"><div class="zerotxt">₩0</div><p>오늘 첫 커피부터 찍어 볼까요?</p></div>'}<div class="end"></div></div><button class="cutbar" id="cut"><span>이달 영수증 뽑기</span></button></div>
    <div class="bottom"><button class="big" id="add">+ 방금 쓴 것 찍기</button></div></section>`;
  bindHead(); countUp(st, hide);
  const paper = $('#paper'); paper.scrollTop = 0;
  $('#add').onclick = () => go('#/add');
  $('#cut').onclick = () => go('#/card');
  const z = $('#zero'); if (z) z.onclick = () => zeroSpend();
  paper.querySelectorAll('.row').forEach((r) => { r.onclick = () => detailSheet(r.dataset.id); });
  if (S.printItem) printFeel(S.printItem, hide);
}
function printFeel(it, hide) {
  S.printItem = null;
  haptic([12, 60, 12]);
  setTimeout(() => banner(it.kind === 'none' ? '영수증에 찍혔어요 · 무지출 0원' : `영수증에 찍혔어요 · ${hide ? it.amount + '개' : won(it.amount) + '원'}`), reduceMotion() ? 0 : 280);
}
async function zeroSpend() {
  try {
    const d = D(); const it = await store.addItem(S.code, { name: '오늘 무지출', amount: 0, kind: 'none' });
    S.printItem = d.items[d.items.length - 1]; drawHome();
  } catch (e) { toast('찍지 못했어요. 다시 해 주세요'); drawHome(); }
}

const KINDS = { item: ['ㅇㅈ', '미쳤냐'], cart: ['사라', '참아'], time: ['미쳤냐'] };
export function stampSheet(type, target, head, photo) {
  const d = D(); const kinds = target.kind === 'none' ? ['ㅇㅈ'] : KINDS[type];
  const redraw = (box, close) => {
    const mine = d.stamps.find((s) => s.target_id === target.id && s.author_id === store.me.uid);
    const all = store.stampsOf(d, target.id).filter((s) => s.line).sort((a, b) => b.created_at - a.created_at);
    box.innerHTML = `<div class="grab"></div>${photo ? `<div class="photo" style="background-image:url('${photo.replace(/'/g, '%27')}')"></div>` : ''}<h2>${head}</h2>
      <div class="stampbtns">${kinds.map((k) => `<button data-k="${k}" class="${mine?.kind === k ? 'on' : ''}">${k}</button>`).join('')}</div>
      <div class="field"><input id="sline" maxlength="40" placeholder="한마디" value="${esc(mine?.line || '')}"><button class="send" id="ssend">남기기</button></div>
      <div class="cmts">${all.map((s) => `<p><b>${esc(s.nick)}</b><span>${esc(s.line)}</span></p>`).join('')}</div>`;
    box.querySelectorAll('.stampbtns button').forEach((b) => { b.onclick = async () => { haptic([10, 22, 26]); try { await store.putStamp(S.code, type, target.id, b.dataset.k, $('#sline', box).value); } catch { toast('도장을 찍지 못했어요'); } S.popIds.add(target.id); redraw(box, close); }; });
    $('#ssend', box).onclick = async () => {
      const line = $('#sline', box).value.trim(); const k = mine?.kind || kinds[kinds.length - 1];
      try { await store.putStamp(S.code, type, target.id, k, line); } catch { toast('남기지 못했어요'); } redraw(box, close);
    };
  };
  sheet('', (box, close) => { redraw(box, close); box.addEventListener('click', () => {}); });
  const root = $('#sheet-root'); const scrim = $('.scrim', root); const old = scrim.onclick; scrim.onclick = () => { old(); render(); };
}
function detailSheet(id) {
  const d = D(); const it = d.items.find((i) => i.id === id); if (!it) return;
  const head = `<span>${esc(it.name)}</span><span class="mono">${amountText(it, d.room.hide_amount)}${it.kind === 'none' || d.room.hide_amount ? '' : '원'}</span>`;
  stampSheet('item', it, head, it.photo);
}

// 방 고르기 시트(위 방 이름 알약을 누르면): 이 방 멤버 · 내 방 목록(눌러 바꾸기) · 새 방 만들기 · 방 이름·설정.
export function roomSheet() {
  const d = D(), r = d.room, ppl = people(d), demo = store.isDemo(S.code);
  const mine = store.rooms().map((x) => x.code).filter((c) => !store.isDemo(c));
  const list = (demo ? ['DEMO', 'DEMO2', 'DEMO3'] : []).concat(mine.filter((c) => c !== S.code)).concat(!demo && S.code ? [S.code] : []);
  const uniq = [...new Set(list)];
  const nameOf = (c) => store.data(c)?.room.name || ({ DEMO: '자취 4인방', DEMO2: '동전방', DEMO3: '둘만' }[c]) || `방 ${c}`;
  const sumOf = (c) => { const x = store.data(c); if (!x) return ''; const n = people(x).length; return `${n}명`; };
  sheet(`<h2>${esc(r.name)}</h2>
    <p class="rs-t">이 방 멤버 ${ppl.length}명</p>
    <div class="rs-ppl">${ppl.map((p) => `<span><i>${esc(Array.from(p.nick)[0] || '?')}</i>${esc(p.nick)}${p.id === store.me.uid ? ' (나)' : ''}</span>`).join('')}<button class="rs-inv" id="rs-inv">+ 초대</button></div>
    <p class="rs-t">${demo ? '예시 방' : '내 방'}</p>
    <div class="rs-rooms">${uniq.map((c) => `<button data-room="${esc(c)}" class="${c === S.code ? 'on' : ''}"><b>${esc(nameOf(c))}</b><small>${c === S.code ? '지금 방' : sumOf(c)}</small>${c === S.code ? '<span class="ck" aria-hidden="true">✓</span>' : ''}</button>`).join('')}</div>
    <button class="big" id="rs-new" style="margin-top:14px">+ ${demo ? '내 방 만들기' : '새 방 만들기'}</button>
    <button class="link rs-set" id="rs-set">방 이름 · 별명 · 설정</button>`, (box, close) => {
    $('#rs-inv', box).onclick = () => { close(); copyInvite(); };
    $('#rs-new', box).onclick = () => { close(); go('#/start?new=1'); };
    $('#rs-set', box).onclick = () => { close(); setTimeout(settingsSheet, 220); };
    box.querySelectorAll('[data-room]').forEach((b) => { b.onclick = async () => { const c = b.dataset.room; close(); if (c === S.code) return; loading(); try { await store.load(c); } catch { toast('방을 열지 못했어요'); return render(); } store.setCurrent(c); S.code = c; S.news = null; S.shownTotal = undefined; go('#/'); }; });
  });
}

export function settingsSheet() {
  const d = D(), r = d.room, owner = r.owner_id === store.me.uid;   // 방 이름·스위치는 방장만
  sheet(`<h2>${esc(r.name)}</h2>
    ${owner ? `<div class="field"><input id="rn" maxlength="14" value="${esc(r.name)}" aria-label="방 이름"><button class="send" id="rns">바꾸기</button></div>` : ''}
    <div class="field"><input id="nn" maxlength="10" value="${esc(store.me.nick)}" aria-label="내 별명"><button class="send" id="nns">내 별명</button></div>
    ${owner ? `<div class="setrow"><span>시연용: 시간 탕진을 밤 상태로 보기</span><button class="switch ${r.show_time ? 'on' : ''}" id="sw" aria-label="시간 탕진 열기"></button></div>` : ''}
    <div class="setrow"><span>초대 링크 복사</span><button class="link" id="inv">복사</button></div>
    ${store.isDemo(S.code) ? '<div class="setrow"><span>예시 방 바꿔 보기</span><span class="demos">' + [['DEMO', '4인방'], ['DEMO2', '동전방'], ['DEMO3', '둘만']].map(([c, n]) => `<button class="link ${c === S.code ? 'on' : ''}" data-demo="${c}">${n}</button>`).join('') + '</span></div><div class="setrow"><span>예시 방 처음으로 되돌리기</span><button class="link" id="rst">되돌리기</button></div>' : ''}
    <div class="setrow"><span>카드 쓰면 바로 찍기<small>결제 문자로 금액·가게 채우기</small></span><button class="link" id="auto">설정법</button></div>
    <div class="setrow"><span>사용법 다시 보기</span><button class="link" id="howto">보기</button></div>
    <div class="setrow"><span>다른 방 만들기</span><button class="link" id="newroom">만들기</button></div>`, (box, close) => {
    if (owner) $('#rns', box).onclick = async () => { const v = $('#rn', box).value.trim(); if (!v) return; try { await store.updateRoom(S.code, { name: v }); } catch { toast('바꾸지 못했어요'); } close(); render(); };
    $('#nns', box).onclick = () => { store.setNick($('#nn', box).value); toast('별명을 바꿨어요'); };
    if (owner) $('#sw', box).onclick = async () => { try { await store.updateRoom(S.code, { show_time: !r.show_time }); } catch { toast('바꾸지 못했어요'); } close(); render(); };
    $('#inv', box).onclick = () => { close(); copyInvite(); };
    $('#howto', box).onclick = () => { close(); showTour(); };
    $('#auto', box).onclick = () => { close(); setTimeout(autoSheet, 220); };
    $('#newroom', box).onclick = () => { close(); go('#/start?new=1'); };
    box.querySelectorAll('[data-demo]').forEach((b) => { b.onclick = async () => { const c = b.dataset.demo; close(); loading(); await store.load(c); store.setCurrent(c); S.code = c; S.news = null; S.shownTotal = undefined; go('#/'); }; });
    const rst = $('#rst', box); if (rst) rst.onclick = () => { store.resetLocal(S.code); S.news = null; close(); go('#/'); location.reload(); };
  });
}

// 합계 숫자가 바뀌면 0.38초 동안 굴러 올라간다(금액 체감). 같은 값이면 안 굴린다.
function countUp(st, hide) {
  const u = document.querySelector('.big-n u'); if (!u) return;
  const to = st.total, from = S.shownTotal ?? 0; S.shownTotal = to;
  if (reduceMotion() || from === to) return;
  const t0 = performance.now(), dur = 380, fmt = (n) => (hide ? String(n) : won(n));
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); u.textContent = fmt(Math.round(from + (to - from) * e)); if (k < 1 && u.isConnected) requestAnimationFrame(step); else if (u.isConnected) u.textContent = fmt(to); };
  requestAnimationFrame(step);
}

// 카드 결제 → 영수증: 웹은 문자를 몰래 읽을 수 없어서, 폰이 문자를 앱에 넘겨주게 한 번 설정한다
export function autoSheet() {
  const base = location.origin + location.pathname;
  sheet(`<h2>카드 쓰면 바로 찍기</h2>
    <p class="sub" style="margin:0 0 10px">결제 문자가 오면 금액과 가게 이름이 채워진 입력 화면이 열려요. 확인하고 한 번만 누르면 돼요.</p>
    <div class="howto"><b>아이폰 (단축어 앱)</b>
      <ol><li>단축어 앱 → 자동화 → 새로운 자동화 → <b>메시지</b></li>
      <li>'메시지에 다음 포함'에 <b>승인</b> → <b>즉시 실행</b></li>
      <li>동작 <b>URL 인코딩</b> (입력: 단축어 입력의 메시지)</li>
      <li>동작 <b>URL 열기</b>: 아래 주소 뒤에 인코딩된 텍스트</li></ol>
      <div class="field"><input id="aurl" readonly value="${esc(base)}?text="><button class="send" id="acp">복사</button></div></div>
    <div class="howto"><b>안드로이드</b>
      <ol><li>크롬 메뉴 → <b>홈 화면에 추가</b>(앱 설치)</li>
      <li>카드 문자를 길게 눌러 <b>공유</b> → <b>탕진영수증</b></li></ol></div>
    <div class="howto"><b>바로 지금</b>
      <ol><li>문자를 길게 눌러 복사 → 입력 화면의 <b>카드 문자 붙여넣기</b></li></ol></div>
    <p class="sub" style="margin-top:10px">문자는 이 폰 안에서만 읽고, 금액·가게 이름만 영수증에 올라가요. 앱으로 나오면 안드로이드는 결제 알림을 바로 읽을 수 있어요.</p>`, (box) => {
    $('#acp', box).onclick = async () => { try { await navigator.clipboard.writeText($('#aurl', box).value); toast('주소를 복사했어요'); } catch { $('#aurl', box).select(); } };
  });
}
