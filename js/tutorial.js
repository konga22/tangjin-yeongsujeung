// 첫 실행 안내: 4장, 옆으로 밀거나 다음 버튼, 건너뛰기 가능. 한 번 보면 다시 안 뜨고, 방 설정에서 다시 볼 수 있다.
import { $ } from './ui.js';
const KEY = 'tj:v1:tour2';   // 12/15 사말까가 메인이 되며 새 안내(옛 안내를 본 사람도 한 번 더 본다)
const SLIDES = [
  { t: '살까 말까, 친구한테 물어봐요', p: '사고 싶은 상품 주소를 올리면 친구들이 사라 · 참아 도장을 찍어요. 위로 밀면 다음 상품, 옆으로 밀면 바로 투표.',
    v: '<div class="tv tv-cart"><div class="ph" style="background:url(img/mock/sneakers.jpg) center/cover"></div><span class="stp" data-k="사라">사라</span><span class="stp" data-k="참아">참아</span></div>' },
  { t: '전국 사람들한테도 물어볼 수 있어요', p: '올릴 때 전국에도를 고르면 이름 없이 상품만 올라가요. 모르는 사람들의 사라 · 참아가 몇 대 몇인지 보여요.',
    v: '<div class="tv tv-pub"><div class="r"><span>사라 31</span><span>참아 4</span></div><div class="bar"><i style="width:88%"></i></div><small>익명 · 별명도 방 이름도 안 나가요</small></div>' },
  { t: '참으면 아낀 돈, 사면 영수증', p: '고민 끝에 참았어요를 누르면 아낀 돈에, 샀어요를 누르면 돈 탕진 영수증에 한 줄 찍혀요.',
    v: '<div class="tv tv-receipt"><div class="r"><span>흰색 로우탑 운동화</span><b>79,000</b></div><div class="r hl"><span>아낀 돈</span><b>+52,400</b></div></div>' },
  { t: '쓴 돈은 카드 문자로 바로', p: '돈 탕진에서 카드 결제 문자를 붙여 넣으면 금액과 가게가 채워져요. 설정에서 아이폰 단축어로 자동으로 열리게 할 수도 있어요.',
    v: '<div class="tv tv-sms"><p>[Web발신] 신한카드 승인 4,800원 12/14 13:22 메가커피</p><div class="r"><span>메가커피</span><b>4,800</b></div></div>' },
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
