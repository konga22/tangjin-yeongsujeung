import * as store from './store.js';
import * as R from './remote.js';
import { S, go, view, D, headHtml, bindHead } from './app.js';
import { $, esc, won, ago, toast, pickFile, shrink, haptic, todayKey, reduceMotion } from './ui.js';
import { stampSheet } from './home.js';

const statusTag = { bought: '샀어요', saved: '참았어요' };
const JUNK = /존재하지 않|찾을 수 없|삭제된|access denied|not found|^모든 취향|^네이버\+? ?스토어$|^쿠팡!?$|^무신사$/i;
const hostOf = (u) => { try { const h = new URL(u).hostname.replace(/^(www|m)\./, ''); return /xn--/.test(h) ? '이 쇼핑몰' : h; } catch { return '이 쇼핑몰'; } };
let pending = null;   // 주소 읽기 실패 때 띄우는 캡처 올리기 칸 {url, title, price, image}
let loadingUrl = false;

export async function cartRoute() {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) await store.load(S.code);
  drawCart();
}
export function drawCart() {
  const d = D(), carts = [...d.carts].sort((a, b) => b.created_at - a.created_at);
  const keep = $('#cl')?.scrollTop || 0, n = carts.length;
  const hint = n > 1 && !localStorage.getItem('tj:v1:swiped');
  const uploadSlide = `<section class="ccard upload" id="up">
    ${n ? '' : '<div class="viewfinder"><i></i><i></i><i></i><i></i>결제 직전 링크 붙여넣기</div><p class="sub">살까 말까 고민인 것을 올려 보세요</p>'}
    ${pending ? fallbackHtml() : ''}
    <form class="paste" id="pf"><input class="inp" id="pu" inputmode="url" autocomplete="off" placeholder="사고 싶은 상품 주소 붙여넣기"><button class="go" id="pg" type="submit">${loadingUrl ? '<span class="spin" style="border-color:rgba(255,255,255,.4);border-top-color:#fff"></span>' : '올리기'}</button></form></section>`;
  view().innerHTML = `<section class="screen">${headHtml('cart')}
    <div class="cartlist" id="cl">${carts.map((c, i) => cardHtml(c, d, i + 1, n, hint && i === 0)).join('')}${uploadSlide}</div></section>`;
  bindHead(); bindCart();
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
    <div class="ti">${esc(c.title || c.url)}</div><div class="pr">${c.price ? won(c.price) + '원' : '가격 모름'}</div><div class="who">${esc(c.nick)} · ${ago(c.created_at)}</div>
    ${localStorage.getItem('tj:v1:vsw') ? '' : '<div class="hsw">카드를 옆으로 밀어도 돼요 · 왼쪽 참아 · 오른쪽 사라</div>'}
    <div class="two"><button data-k="사라" class="${mine?.kind === '사라' ? 'on' : ''}">사라${cnt('사라') ? ' ' + cnt('사라') : ''}</button><button data-k="참아" class="${mine?.kind === '참아' ? 'on' : ''}">참아${cnt('참아') ? ' ' + cnt('참아') : ''}</button></div>
    <div class="cm2">${cm.map((s) => `<span><b>${esc(s.nick)}</b> ${esc(s.line)}</span>`).join('')}</div>
    <div class="fieldline"><input maxlength="40" placeholder="한마디" data-line><button data-send>남기기</button></div>
    ${c.status === 'think' && c.author_id === store.me.uid ? '<div class="decide"><button data-d="bought">샀어요, 영수증으로</button><button data-d="saved">참았어요, 아낀 돈으로</button></div>' : ''}</article>`;
}
function bindCart() {
  const d = D();
  $('#pf').onsubmit = async (e) => { e.preventDefault(); const u = $('#pu').value.trim(); if (!u) return; await addByUrl(u); };
  if (pending) {
    $('#fbimg').onclick = async () => { const f = await pickFile(); if (!f) return; try { pending.image = await shrink(f, 1080, 0.8); pending.title = $('#fbt').value; pending.price = $('#fbp').value; drawCart(); } catch { toast('사진을 열 수 없어요'); } };
    $('#fbok').onclick = async () => { const title = $('#fbt').value.trim(); if (!title) return toast('상품 이름을 적어 주세요'); const p = pending; pending = null; await saveCart({ url: p.url, title, price: +($('#fbp')?.value || p.price || 0) || 0, image: p.image }); };
  }
  document.querySelectorAll('.ccard[data-id]').forEach((el) => {
    const id = el.dataset.id, c = d.carts.find((x) => x.id === id);
    el.querySelectorAll('.two button').forEach((b) => { b.onclick = async () => { haptic([10, 22, 26]); const line = $('[data-line]', el).value; try { await store.putStamp(S.code, 'cart', id, b.dataset.k, line); } catch { toast('도장을 찍지 못했어요'); } S.popIds.add(id); drawCart(); }; });
    $('[data-send]', el).onclick = async () => { const line = $('[data-line]', el).value.trim(); if (!line) return; const mine = d.stamps.find((s) => s.target_id === id && s.author_id === store.me.uid); if (!mine) return toast('먼저 사라·참아 도장을 찍어 주세요'); try { await store.putStamp(S.code, 'cart', id, mine.kind, line); } catch { toast('남기지 못했어요'); } drawCart(); };
    el.querySelectorAll('[data-d]').forEach((b) => { b.onclick = async () => decide(c, b.dataset.d); });
    bindSwipeVote(el);
  });
}
async function decide(c, status) {
  if (!c || c.status !== 'think') return;   // 두 번 눌러 영수증에 두 줄 올라가는 것 방지
  try {
    await store.setCartStatus(S.code, c.id, status);
    if (status === 'bought') {
      const dd = D(); store.addItem(S.code, { name: (c.title || '상품').slice(0, 15), amount: c.price || 0, kind: 'spend', photo: c.image }).catch(() => toast('영수증에 못 올렸어요'));
      S.printItem = dd.items[dd.items.length - 1]; go('#/');
    } else { toast(`아낀 돈 +${won(c.price || 0)}원`); haptic([20]); drawCart(); }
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
    await saveCart({ url: u, title: o.title, price: +o.price, image: o.image || null });
  } catch (e) { loadingUrl = false; pending = { url: u, title: '', price: '', image: null, msg: e.message === 'no og' ? '이 방에서는 주소로 상품을 못 읽어요. 캡처로 올려 주세요.' : `${hostOf(u)} 쪽은 상품 읽기가 막혀 있어요. 상품 화면을 캡처해 올려 주세요.` }; drawCart(); }
}
async function saveCart(c) {
  try { await store.addCart(S.code, c); haptic([12]); } catch { toast('올리지 못했어요. 다시 해 주세요'); }
  drawCart(); const cl = $('#cl'); cl && (cl.scrollTop = 0);
}

/* ---------- 시간 탕진 ---------- */
export async function timeRoute() {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) await store.load(S.code);
  drawTime();
}
export function drawTime() {
  const d = D(), list = [...d.times].sort((a, b) => b.created_at - a.created_at);
  view().innerHTML = `<section class="screen">${headHtml('time')}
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
