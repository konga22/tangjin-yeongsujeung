import * as store from './store.js';
import * as R from './remote.js';
import { S, go, view, D, headHtml, bindHead, timeOpen  } from './app.js';
import { $, esc, won, ago, toast, pickFile, shrink, haptic, todayKey, reduceMotion, cut, sheet } from './ui.js';
import { stampSheet } from './home.js';
import { maybeTour } from './tutorial.js';

const statusTag = { bought: '샀어요', saved: '참았어요' };
const JUNK = /존재하지 않|찾을 수 없|삭제된|access denied|not found|^모든 취향|^네이버\+? ?스토어$|^쿠팡!?$|^무신사$/i;
const hostOf = (u) => { try { const h = new URL(u).hostname.replace(/^(www|m)\./, ''); return /xn--/.test(h) ? '이 쇼핑몰' : h; } catch { return '이 쇼핑몰'; } };
let pending = null;   // 주소 읽기 실패 때 띄우는 캡처 올리기 칸 {url, title, price, image}
let loadingUrl = false;
let upScope = 'room';   // 올릴 곳: 친구끼리만(기본) / 전국에도(익명)

// 사말까 안에서 친구끼리 ↔ 전국
const subHtml = (on) => `<div class="sub2" role="tablist"><button role="tab" data-g="#/" aria-selected="${on === 'room'}">친구끼리</button><button role="tab" data-g="#/all" aria-selected="${on === 'all'}">전국 · 익명</button></div>`;
const bindSub = () => document.querySelectorAll('.sub2 button').forEach((b) => { b.onclick = () => go(b.dataset.g); });

export async function cartRoute(m, q) {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) await store.load(S.code);
  drawCart();
  if (q?.get('up')) toUpload();
  maybeTour();
}
function toUpload() {
  const up = $('#up'); if (!up) return;
  if (/up=1/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/');   // 새로고침해도 다시 끌려가지 않게
  up.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
  setTimeout(() => { up.scrollIntoView({ block: 'start' }); $('#pu')?.focus({ preventScroll: true }); }, 450);   // 끝까지 안 갔으면 마저
}
export function drawCart() {
  const d = D(), carts = [...d.carts].sort((a, b) => b.created_at - a.created_at);
  const keep = $('#cl')?.scrollTop || 0, n = carts.length;
  const hint = n > 1 && !localStorage.getItem('tj:v1:swiped');
  const uploadSlide = `<section class="ccard upload" id="up">
    ${n ? '' : '<div class="viewfinder"><i></i><i></i><i></i><i></i>결제 직전 링크 붙여넣기</div><p class="sub">살까 말까 고민인 것을 올려 보세요</p>'}
    ${pending ? fallbackHtml() : ''}
    <div class="scope" role="radiogroup" aria-label="올릴 곳"><button role="radio" data-s="room" aria-checked="${upScope === 'room'}">친구끼리만</button><button role="radio" data-s="all" aria-checked="${upScope === 'all'}">전국에도 올리기</button></div>
    <p class="scope-note">${upScope === 'all' ? '전국에는 별명·방 이름 없이 상품만 올라가요. 모르는 사람들이 사라 · 참아만 눌러요.' : '우리 방 친구들만 봐요.'}</p>
    <form class="paste" id="pf"><input class="inp" id="pu" inputmode="url" autocomplete="off" placeholder="사고 싶은 상품 주소 붙여넣기"><button class="go" id="pg" type="submit">${loadingUrl ? '<span class="spin" style="border-color:rgba(255,255,255,.4);border-top-color:#fff"></span>' : '올리기'}</button></form></section>`;
  view().innerHTML = `<section class="screen">${headHtml('cart')}<div class="cwrap">${subHtml('room')}
    <div class="cartlist" id="cl">${carts.map((c, i) => cardHtml(c, d, i + 1, n, hint && i === 0)).join('')}${uploadSlide}</div></div>
    ${n ? '<div class="bottom slim"><button class="big" id="toup">+ 살까 말까 올리기</button></div>' : ''}</section>`;
  bindHead(); bindSub(); bindCart();
  $('#toup')?.addEventListener('click', toUpload);
  document.querySelectorAll('.scope button').forEach((b) => { b.onclick = () => { upScope = b.dataset.s; const v = $('#pu').value; drawCart(); $('#pu').value = v; toUpload(); }; });
  S.popIds = new Set();
  const cl = $('#cl');
  cl.style.scrollBehavior = 'auto';
  cl.scrollTop = (pending || loadingUrl) ? cl.scrollHeight : n ? keep : 0;   // 올리는 중이면 올리기 장으로, 아니면 보던 장 그대로
  if (hint) cl.addEventListener('scroll', () => { if (cl.scrollTop > 40) localStorage.setItem('tj:v1:swiped', '1'); }, { once: true });
}
function fallbackHtml() {
  return `<div class="fallback"><p class="sub">${pending.msg || '상품 정보를 못 읽었어요. 캡처로 올려 주세요.'}</p>
    <button class="up" id="fbimg" style="${pending.image ? `background-image:url('${pending.image}')` : ''}">${pending.image ? '' : '캡처 올리기'}</button>
    <div class="fieldline"><input id="fbt" placeholder="상품 이름" maxlength="40" value="${esc(pending.title || '')}"></div>
    <div class="fieldline"><input id="fbp" inputmode="numeric" placeholder="가격" value="${pending.price || ''}"><button id="fbok">올리기</button></div></div>`;
}
function cardHtml(c, d, no, total, hint) {
  const st = store.stampsOf(d, c.id), mine = st.find((s) => s.author_id === store.me.uid);
  const cm = st.filter((s) => s.line).sort((a, b) => b.created_at - a.created_at).slice(0, 2);
  const cnt = (k) => st.filter((s) => s.kind === k).length;
  return `<article class="ccard" data-id="${esc(c.id)}"><a class="img" href="${esc(c.url || '#')}" target="_blank" rel="noopener" style="${c.image ? `background-image:url('${c.image.replace(/'/g, '%27')}')` : ''}">${statusTag[c.status] ? `<span class="tag" data-k="${statusTag[c.status]}">${statusTag[c.status]}</span>` : ''}${cnt('참아') > cnt('사라') ? `<svg class="xmark ${S.popIds.has(c.id) ? 'draw' : ''}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M10 12 C32 28 58 60 90 86 C93 88 94 92 91 93"/><path pathLength="1" d="M88 6 C66 32 36 62 12 90 C9 93 6 91 7 88"/></svg>` : ''}<span class="no">${no} / ${total}</span><span class="pile">${st.map((x) => `<span class="stp lg ${S.popIds.has(c.id) && x.author_id === store.me.uid ? 'pop' : ''}" data-k="${esc(x.kind)}">${esc(x.kind)}</span>`).join('')}</span>${hint ? '<span class="swipe">위로 밀어서 다음 상품</span>' : ''}</a>
    <div class="ti">${esc(c.title || c.url)}</div><div class="pr">${c.price ? won(c.price) + '원' : '가격 모름'}</div><div class="who">${esc(c.nick)} · ${ago(c.created_at)}${c.scope === 'all' ? ` · <span class="pubtag">전국 사라 ${c.pub_sara || 0} · 참아 ${c.pub_chama || 0}</span>` : ''}</div>
    ${localStorage.getItem('tj:v1:vsw') ? '' : '<div class="hsw">카드를 옆으로 밀어도 돼요 · 왼쪽 참아 · 오른쪽 사라</div>'}
    <div class="two"><button data-k="사라" class="${mine?.kind === '사라' ? 'on' : ''}">사라${cnt('사라') ? ' ' + cnt('사라') : ''}</button><button data-k="참아" class="${mine?.kind === '참아' ? 'on' : ''}">참아${cnt('참아') ? ' ' + cnt('참아') : ''}</button></div>
    <div class="cm2">${cm.map((s) => `<span><b>${esc(s.nick)}</b> ${esc(s.line)}</span>`).join('')}</div>
    <div class="fieldline"><input maxlength="40" placeholder="한마디" data-line><button data-send>남기기</button></div>
    ${c.status === 'think' && c.author_id === store.me.uid ? `<div class="decide"><button data-d="bought">샀어요, 영수증으로</button><button data-d="saved">참았어요, 아낀 돈으로</button></div><button class="link pubtoggle" data-pub="${c.scope === 'all' ? 'room' : 'all'}">${c.scope === 'all' ? '전국에서 내리기' : '전국에도 올리기 (익명)'}</button>` : ''}</article>`;
}
function bindCart() {
  const d = D();
  $('#pf').onsubmit = async (e) => { e.preventDefault(); const u = $('#pu').value.trim(); if (!u) return; await addByUrl(u); };
  if (pending) {
    $('#fbimg').onclick = async () => { const f = await pickFile(); if (!f) return; try { pending.image = await shrink(f, 1080, 0.8); pending.title = $('#fbt').value; pending.price = $('#fbp').value; drawCart(); } catch { toast('사진을 열 수 없어요'); } };
    $('#fbok').onclick = async () => { const title = $('#fbt').value.trim(); if (!title) return toast('상품 이름을 적어 주세요'); const p = pending; pending = null; await saveCart({ url: p.url, title, price: +($('#fbp')?.value || p.price || 0) || 0, image: p.image, scope: upScope }); };
  }
  document.querySelectorAll('.ccard[data-id]').forEach((el) => {
    const id = el.dataset.id, c = d.carts.find((x) => x.id === id);
    el.querySelectorAll('.two button').forEach((b) => { b.onclick = async () => { haptic([10, 22, 26]); const line = $('[data-line]', el).value; try { await store.putStamp(S.code, 'cart', id, b.dataset.k, line); } catch { toast('도장을 찍지 못했어요'); } S.popIds.add(id); drawCart(); }; });
    $('[data-send]', el).onclick = async () => { const line = $('[data-line]', el).value.trim(); if (!line) return; const mine = d.stamps.find((s) => s.target_id === id && s.author_id === store.me.uid); if (!mine) return toast('먼저 사라·참아 도장을 찍어 주세요'); try { await store.putStamp(S.code, 'cart', id, mine.kind, line); } catch { toast('남기지 못했어요'); } drawCart(); };
    el.querySelectorAll('[data-d]').forEach((b) => { b.onclick = async () => decide(c, b.dataset.d); });
    const pt = el.querySelector('[data-pub]');
    if (pt) pt.onclick = async () => {
      pt.disabled = true;
      try { await store.setCartScope(S.code, id, pt.dataset.pub); toast(pt.dataset.pub === 'all' ? '전국 사말까에 이름 없이 올렸어요' : '전국에서 내렸어요'); }
      catch (e) { toast(/room photo/.test(e.body || '') ? '이 사진은 방 사진이라 전국에 못 올려요. 새로 올릴 때 전국을 골라 주세요' : '바꾸지 못했어요'); }
      drawCart();
    };
    bindSwipeVote(el);
  });
}
async function decide(c, status) {
  if (!c || c.status !== 'think') return;   // 두 번 눌러 영수증에 두 줄 올라가는 것 방지
  try {
    await store.setCartStatus(S.code, c.id, status);
    if (status === 'bought') {
      const dd = D(); store.addItem(S.code, { name: cut(c.title || '상품', 15), amount: c.price || 0, kind: 'spend', photo: c.image }).catch(() => toast('영수증에 못 올렸어요'));
      S.printItem = dd.items[dd.items.length - 1]; go('#/money');
    } else { haptic([20]); drawCart(); savedSheet(c); }
  } catch { toast('바꾸지 못했어요'); drawCart(); }
}
async function addByUrl(raw) {
  if (loadingUrl) return;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) return toast('http나 https 주소만 올릴 수 있어요');   // ftp:// 같은 것이 https://ftp://…로 바뀌던 것 막기
  if (/\s/.test(raw)) return toast('주소 안에 띄어쓰기가 있어요');
  let u = raw; if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); if (x.href.length >= 1000) { x.search = ''; x.hash = ''; }   // 서버는 1000자 미만만 받는다: 추적 꼬리(?…)를 떼고 본 주소만 쓴다
    u = x.href.length >= 1000 ? '' : x.href; } catch { return toast('주소 모양이 아니에요'); }
  if (!u) return toast('주소가 너무 길어요. 짧은 공유 주소를 써 주세요');
  loadingUrl = true; drawCart();
  try {
    if (!(R.ogAvailable() && store.isRemote(S.code))) throw new Error('no og');
    const o = await R.fetchOg(u);
    loadingUrl = false;
    if (JUNK.test(o.title || '')) o.title = o.image = null;   // 상품이 아니라 첫 화면·오류 문구가 온 경우
    if (!o.title) { pending = { url: u, title: '', price: '', image: null, msg: `${hostOf(u)} 쪽은 상품 정보를 못 읽었어요. 상품 화면을 캡처해 올려 주세요.` }; return drawCart(); }
    if (!(+o.price > 0)) { pending = { url: u, title: o.title, price: '', image: o.image || null, msg: '가격은 못 읽었어요. 가격만 적어 주세요.' }; return drawCart(); }   // 가격이 비면 손으로 입력
    await saveCart({ url: u, title: o.title, price: +o.price, image: o.image || null, scope: upScope });
  } catch (e) { loadingUrl = false; pending = { url: u, title: '', price: '', image: null, msg: e.message === 'no og' ? '이 방에서는 주소로 상품을 못 읽어요. 캡처로 올려 주세요.' : `${hostOf(u)} 쪽은 상품 읽기가 막혀 있어요. 상품 화면을 캡처해 올려 주세요.` }; drawCart(); }
}
async function saveCart(c) {
  try { const r = await store.addCart(S.code, c); haptic([12]); if (r.pubFail) toast('친구끼리는 올렸는데 전국에는 못 올렸어요. 카드 아래에서 다시 올려 주세요'); else if (c.scope === 'all') toast('친구끼리 + 전국(익명)에 올렸어요'); }
  catch { toast('올리지 못했어요. 다시 해 주세요'); }
  upScope = 'room';   // 다음 글은 다시 친구끼리가 기본
  drawCart(); const cl = $('#cl'); cl && (cl.scrollTop = 0);
}

/* ---------- 전국 사말까(익명) ---------- */
// 모르는 사람들 글: 별명·방 없이 상품·가격·시간만. 투표는 사라/참아 한 표(다시 누르면 취소), 신고 3번이면 숨김
let pubList = null, pubBusy = false;
export async function publicRoute() {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) await store.load(S.code);
  pubList = null; drawPublic();
  try { pubList = await store.publicFeed(); } catch { pubList = 'err'; }
  if (location.hash === '#/all') drawPublic();
}
function pcardHtml(p) {
  const tot = p.sara + p.chama, sp = tot ? Math.round((p.sara / tot) * 100) : 50;
  return `<article class="ccard pcard" data-id="${esc(p.id)}"><a class="img" href="${esc(p.url || '#')}" target="_blank" rel="noopener noreferrer" style="${p.image ? `background-image:url('${String(p.image).replace(/'/g, '%27')}')` : ''}">${p.image ? '' : '<span class="noimg">사진 없음</span>'}<span class="no">${esc(hostOf(p.url))}</span></a>
    <div class="ti">${esc(p.title)}</div><div class="pr">${p.price ? won(p.price) + '원' : '가격 모름'}</div><div class="who">익명 · ${ago(p.created_at)}${p.mine ? ' · <b>내 글</b>' : ''}</div>
    <div class="ratio" aria-label="사라 ${p.sara}표, 참아 ${p.chama}표"><i style="width:${sp}%"></i></div><div class="ratio-l"><span>사라 ${p.sara}</span><span>참아 ${p.chama}</span></div>
    ${p.mine ? '<p class="sub mine-note">내 글에는 투표할 수 없어요. 친구끼리 탭에서 내릴 수 있어요.</p>' : `<div class="two"><button data-k="사라" class="${p.my === '사라' ? 'on' : ''}">사라</button><button data-k="참아" class="${p.my === '참아' ? 'on' : ''}">참아</button></div>
    <button class="link report" data-r>이상한 글 신고</button>`}</article>`;
}
function drawPublic() {
  const list = Array.isArray(pubList) ? pubList : [];
  const body = pubList === null ? '<div class="pubwait"><span class="spin"></span></div>'
    : pubList === 'err' ? '<div class="empty-msg"><p>전국 사말까를 못 불러왔어요</p><button class="link" id="pre">다시 불러오기</button></div>'
    : list.length ? list.map(pcardHtml).join('') : '<div class="empty-msg"><p>아직 전국에 올라온 게 없어요</p></div>';
  view().innerHTML = `<section class="screen">${headHtml('cart')}<div class="cwrap">${subHtml('all')}<div class="cartlist" id="cl">${body}</div></div>
    <div class="bottom slim"><button class="big" id="toup">+ 나도 전국에 물어보기</button></div></section>`;
  bindHead(); bindSub();
  $('#toup').onclick = () => { upScope = 'all'; go('#/?up=1'); };
  $('#pre')?.addEventListener('click', () => publicRoute());
  document.querySelectorAll('.pcard').forEach((el) => {
    const p = list.find((x) => x.id === el.dataset.id); if (!p) return;
    el.querySelectorAll('.two [data-k]').forEach((b) => { b.onclick = async () => {
      if (pubBusy) return; pubBusy = true; haptic([10, 22, 26]);
      const k = b.dataset.k, prev = { my: p.my, sara: p.sara, chama: p.chama };
      if (p.my) p[p.my === '사라' ? 'sara' : 'chama']--;          // 먼저 화면에 반영
      p.my = p.my === k ? null : k; if (p.my) p[k === '사라' ? 'sara' : 'chama']++;
      const keep = $('#cl').scrollTop; drawPublic(); $('#cl').scrollTop = keep;
      try { const r = await store.publicVote(p.id, k); if (r) Object.assign(p, { sara: +r.sara, chama: +r.chama, my: r.my }); }
      catch { Object.assign(p, prev); toast('투표하지 못했어요'); }
      pubBusy = false; const k2 = $('#cl')?.scrollTop; if (location.hash === '#/all') { drawPublic(); $('#cl').scrollTop = k2; }
    }; });
    const rp = el.querySelector('[data-r]');
    if (rp) rp.onclick = async () => {
      if (!confirm('이 글을 신고할까요? 신고가 3번 쌓이면 전국 목록에서 사라져요.')) return;
      try { await store.publicReport(p.id); toast('신고했어요. 이 글은 이제 안 보여요'); } catch { toast('신고하지 못했어요'); return; }
      pubList = pubList.filter((x) => x.id !== p.id); drawPublic();
    };
  });
}

/* ---------- 시간 탕진 ---------- */
export async function timeRoute() {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) await store.load(S.code);
  drawTime();
}
export function drawTime() {
  const d = D(), list = [...d.times].sort((a, b) => b.created_at - a.created_at);
  const left = () => { const n = new Date(), t = new Date(n); t.setHours(22, 0, 0, 0); const m = Math.max(0, Math.round((t - n) / 60000)); return `${Math.floor(m / 60)}시간 ${m % 60}분`; };
  const note = timeOpen() ? '<p class="tnote on"><i class="led"></i>지금 열렸어요 · 오늘 하루 스크린타임을 올리고 서로 도장을 찍어요</p>' : `<p class="tnote">오늘 밤 10시 결산까지 ${left()} · 미리 올려도 돼요</p>`;
  view().innerHTML = `<section class="screen">${headHtml('time')}${note}
    <div class="paste"><button class="big" id="tup" style="height:48px;font-size:15px">스크린타임 캡처 올리기</button></div>
    <div class="cartlist">${list.map((t) => { const st = store.stampsOf(d, t.id), cm = st.filter((s) => s.line).sort((a, b) => b.created_at - a.created_at)[0]; return `<article class="tcard" data-id="${esc(t.id)}"><div class="shot" style="background-image:url('${t.image.replace(/'/g, '%27')}')"></div><div class="who">${esc(t.date)} · ${esc(t.nick)}</div><div class="who" style="color:var(--ink)">${st.length ? `<span class="stp" data-k="미쳤냐">미쳤냐${st.length > 1 ? `<i>${st.length}</i>` : ''}</span> ` : ''}${cm ? esc(cm.nick) + ' · ' + esc(cm.line) : ''}</div></article>`; }).join('') || '<div class="empty-msg">오늘 밤 스크린타임을 올려 보세요</div>'}</div></section>`;
  bindHead();
  $('#tup').onclick = () => go('#/time/new');
  document.querySelectorAll('.tcard').forEach((el) => { el.onclick = () => { const t = D().times.find((x) => x.id === el.dataset.id); stampSheet('time', t, `<span>${esc(t.nick)}의 하루</span><span class="sub">${esc(t.date)}</span>`, null); }; });
}
export async function timeNewRoute() {
  if (navigator.userActivation && !navigator.userActivation.isActive) return go('#/time');   // 주소로 직접 열면 파일 선택창이 안 떠서 멈추므로 돌려보낸다
  const f = await pickFile('image/*'); if (!f) return go('#/time');
  let src; try { src = await shrink(f, 1080, 0.85); } catch { toast('사진을 열 수 없어요'); return go('#/time'); }
  const bands = [];
  view().innerHTML = `<section class="screen"><div class="addtop"><h1>가릴 줄을 눌러요</h1><button class="x" id="x" aria-label="닫기">×</button></div>
    <div style="flex:1;min-height:0;overflow-y:auto;padding:0 20px"><div class="maskbox" id="mb"><img src="${src}" alt=""></div></div>
    <div class="foot" style="padding-top:12px"><button class="big" id="ok">올리기</button><button class="link" id="nomask" hidden></button></div></section>`;
  const mb = $('#mb'); $('#x').onclick = () => go('#/time');
  const redraw = () => { mb.querySelectorAll('.band').forEach((b) => b.remove()); bands.forEach((y, i) => { const b = document.createElement('div'); b.className = 'band'; b.style.top = y * 100 + '%'; b.onclick = (e) => { e.stopPropagation(); bands.splice(i, 1); redraw(); }; mb.appendChild(b); }); };
  mb.onclick = (e) => { const r = mb.getBoundingClientRect(); const y = Math.max(0, Math.min(0.93, (e.clientY - r.top) / r.height - 0.035)); bands.push(y); redraw(); };
  $('#ok').onclick = async () => {
    const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    g.fillStyle = '#000'; bands.forEach((y) => g.fillRect(0, y * c.height, c.width, 0.07 * c.height));
    const out = c.toDataURL('image/jpeg', 0.85);
    try { await store.addTime(S.code, { image: out, date: todayKey() }); haptic([12]); } catch { toast('올리지 못했어요. 다시 해 주세요'); return; }
    go('#/time');
  };
}

// 사라/참아 밀어서 도장: 오른쪽으로 밀면 사라, 왼쪽으로 밀면 참아. 손가락을 따라 카드가 기울고 가장자리에 색이 번진다.
// 문턱(92px)을 넘겨 놓으면 날아가며 도장이 찍히고, 못 넘기면 튕겨 돌아온다. 위아래 넘기기와 버튼은 그대로 쓸 수 있다.
function bindSwipeVote(el) {
  const THRESH = 92, calm = reduceMotion();
  let x0 = 0, y0 = 0, dx = 0, on = false, dead = false, t0 = 0, id = null;
  const set = (v) => { el.style.setProperty('--sw', String(v)); };
  const reset = (anim) => {
    el.classList.remove('swiping'); el.style.transition = anim && !calm ? 'transform .26s cubic-bezier(.3,1.5,.5,1)' : 'none';
    el.style.transform = ''; el.dataset.sw = ''; set(0);
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input,button,textarea') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; on = false; dead = false; t0 = performance.now(); id = e.pointerId;
  });
  el.addEventListener('pointermove', (e) => {
    if (id !== e.pointerId || dead) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!on) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { dead = true; return; }   // 세로 넘기기는 그대로 둔다
      if (Math.abs(mx) < 12) return;
      on = true; el.classList.add('swiping'); el.style.transition = 'none'; try { el.setPointerCapture(id); } catch {}
    }
    dx = mx; const k = Math.min(1, Math.abs(dx) / THRESH), side = dx > 0 ? '사라' : '참아';
    el.dataset.sw = side; set(k.toFixed(3));
    if (!calm) el.style.transform = `translateX(${dx * 0.55}px) rotate(${Math.max(-6, Math.min(6, dx * 0.035))}deg)`;
  });
  const end = (e) => {
    if (id !== e.pointerId) return; id = null;
    if (!on) return; on = false;
    const fast = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.6, side = dx > 0 ? '사라' : '참아';
    const stop = (ev) => ev.stopPropagation(); el.addEventListener('click', stop, true); setTimeout(() => el.removeEventListener('click', stop, true), 0);   // 밀다 손 뗀 자리의 링크 열림만 막고, 곧 풀어 도장 버튼 클릭은 통과
    if (e.type === 'pointercancel' || (Math.abs(dx) < THRESH && !(fast && Math.abs(dx) > 40))) return reset(true);
    localStorage.setItem('tj:v1:vsw', '1');
    const btn = el.querySelector(`.two button[data-k="${side}"]`);
    if (calm) { reset(false); btn?.click(); return; }
    el.style.transition = 'transform .16s ease-in, opacity .16s ease-in'; el.style.transform = `translateX(${dx > 0 ? 120 : -120}%) rotate(${dx > 0 ? 12 : -12}deg)`; el.style.opacity = '0';
    setTimeout(() => { btn?.click(); }, 150);   // 도장이 찍히며 화면이 다시 그려진다(새 카드는 제자리에서 시작)
    setTimeout(() => {   // 다시 그려지지 않았거나(같은 도장 또 찍음·실패) 카드가 남아 있으면 반대쪽에서 돌아온다
      if (!el.isConnected) return;
      el.style.transition = 'none'; el.style.transform = `translateX(${dx > 0 ? -25 : 25}%)`; void el.offsetWidth;
      el.style.transition = 'transform .24s cubic-bezier(.2,.9,.3,1), opacity .24s ease-out'; el.style.transform = ''; el.style.opacity = ''; el.classList.remove('swiping'); el.dataset.sw = ''; set(0);
    }, 420);
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

/* ---------- 참았어요 직후: 아낀 돈 쪽지 + 광고 한 칸 (수익 모델, 2026-12-16) ----------
   발표 수익 모델: '참았어요'를 누른 순간 은행·증권사 한 곳의 광고 한 칸. 여러 상품을 비교·추천하면 금소법상 판매중개라
   한 회사 광고만, 늘 '광고' 표시. 시제품이라 광고주는 가상의 '예시 은행'이고 누르면 안내만 한다. */
function savedSheet(c) {
  const d = D(), now = new Date(), inM = (ts) => { const x = new Date(ts); return x.getFullYear() === now.getFullYear() && x.getMonth() === now.getMonth(); };
  const mine = (x) => x.author_id === store.me.uid;
  const saved = d.carts.filter((x) => mine(x) && (x.status === 'saved' || x.id === c.id) && inM(x.created_at)).reduce((n, x) => n + (+x.price || 0), 0);
  const spent = d.items.filter((x) => mine(x) && x.kind === 'spend' && inM(x.created_at)).reduce((n, x) => n + (+x.amount || 0), 0);
  const max = Math.max(1, saved, spent), amt = +c.price || 0;
  const rate = 2.0, month = Math.round(amt * rate / 100 / 12);
  sheet(`<div class="savedslip">
      <div class="ss-paper mono">
        <div class="ss-row"><span>${esc(cut(c.title || '상품', 18))}</span><span>${won(amt)}</span></div>
        <div class="ss-dash"></div>
        <div class="ss-big"><span>아낀 돈</span><b>+${won(amt)}원</b></div>
        <i class="ss-stamp">참았어요</i>
      </div>
      <h3>${now.getMonth() + 1}월, 나는</h3>
      <div class="ss-bars">
        <div><span>쓴 돈</span><i style="width:${(spent / max * 100).toFixed(1)}%"></i><b class="mono">${won(spent)}</b></div>
        <div class="sv"><span>아낀 돈</span><i style="width:${(saved / max * 100).toFixed(1)}%"></i><b class="mono">${won(saved)}</b></div>
      </div>
      <div class="ss-ad">
        <em>광고</em>
        <b>방금 아낀 ${won(amt)}원, 파킹통장에 옮겨 둘까요?</b>
        <span>예시 은행 파킹통장 · 연 ${rate.toFixed(1)}%면 한 달에 약 ${won(month)}원(예시)</span>
        <button data-ad>예시 은행에서 보기</button>
      </div>
      <p class="ss-note">광고는 한 회사만 보여요. 여러 상품을 비교·추천하지 않아요.</p>
      <button class="big" data-close>닫기</button>
    </div>`, (box, close) => {
    $('[data-close]', box).onclick = close;
    $('[data-ad]', box).onclick = () => toast('시제품: 여기서 광고주 화면으로 넘어가요');
  });
}
