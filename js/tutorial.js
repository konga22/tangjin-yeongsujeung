// 첫 실행 안내: 4장, 옆으로 밀거나 다음 버튼, 건너뛰기 가능. 한 번 보면 다시 안 뜨고, 방 설정에서 다시 볼 수 있다.
import { $ } from './ui.js';
const KEY = 'tj:v1:tour';
const SLIDES = [
  { t: '쓴 돈은 영수증에 찍어요', p: '산 것과 금액을 한 줄로 쓰면 감열지 영수증에 인쇄돼요. 안 쓴 날은 오늘 무지출 한 번.',
    v: '<div class="tv tv-receipt"><div class="r"><span>새벽 배달 치킨</span><b>24,000</b></div><div class="r"><span>크리스마스 향초</span><b>52,000</b></div><div class="r hl"><span>합계</span><b>76,000</b></div></div>' },
  { t: '친구가 도장을 쾅', p: '초대 링크를 받은 친구는 설치도 가입도 없이 ㅇㅈ이나 미쳤냐 도장만 찍으면 끝이에요.',
    v: '<div class="tv tv-stamps"><span class="stp lg" data-k="ㅇㅈ">ㅇㅈ</span><span class="stp lg" data-k="미쳤냐">미쳤냐</span></div>' },
  { t: '사기 전에 사말까', p: '살까 말까 고민되는 상품 주소를 올리면 친구들이 사라 · 참아로 투표해요. 위로 밀면 다음 상품이에요.',
    v: '<div class="tv tv-cart"><div class="ph"></div><span class="stp" data-k="사라">사라</span><span class="stp" data-k="참아">참아</span></div>' },
  { t: '월말에 한 장으로 뽑아요', p: '이달 영수증 뽑기를 누르면 인스타 스토리 크기 카드가 나와요. 친구 덕분에 아낀 돈도 같이 찍혀요.',
    v: '<div class="tv tv-card"><div class="r"><span>이달 탕진</span><b>442,000</b></div><div class="r"><span>아낀 돈</span><b>64,000</b></div><span class="stp lg" data-k="샀어요" style="--r:-8deg">탕진 확정</span></div>' },
];
export const tourSeen = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } };
export function maybeTour() { if (!tourSeen()) showTour(); }
export function showTour() {
  const phone = $('#phone'); if (!phone || $('#tour')) return;
  const el = document.createElement('div'); el.id = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '사용법');
  el.innerHTML = `<button class="skip" id="tskip">건너뛰기</button>
    <div class="slides" id="tsl">${SLIDES.map((s) => `<section><div class="vis">${s.v}</div><h2>${s.t}</h2><p>${s.p}</p></section>`).join('')}</div>
    <div class="dots">${SLIDES.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <button class="big" id="tnext">다음</button>`;
  phone.appendChild(el);
  const sl = $('#tsl', el), dots = [...el.querySelectorAll('.dots i')], nx = $('#tnext', el);
  let cur = 0, lock = 0;
  const idx = () => Math.round(sl.scrollLeft / sl.clientWidth);
  const sync = () => { if (Date.now() < lock) return; const i = idx(); cur = i; dots.forEach((d, k) => d.classList.toggle('on', k === i)); nx.textContent = i === SLIDES.length - 1 ? '시작하기' : '다음'; };
  const done = () => { try { localStorage.setItem(KEY, '1'); } catch {} el.remove(); };
  sl.addEventListener('scroll', sync, { passive: true });
  nx.onclick = () => { if (cur >= SLIDES.length - 1) return done(); cur++; lock = Date.now() + 500; dots.forEach((d, k) => d.classList.toggle('on', k === cur)); nx.textContent = cur === SLIDES.length - 1 ? '시작하기' : '다음'; sl.scrollTo({ left: cur * sl.clientWidth, behavior: 'smooth' }); };
  $('#tskip', el).onclick = done;
}
