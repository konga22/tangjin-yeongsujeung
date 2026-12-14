// 목데이터(시연 방 3개). 이 기기에만 저장된다. 처음 연 사람(방이 하나도 없는 사람)에게 DEMO 방을 바로 보여 준다.
// 사진은 img/mock/<이름>.jpg (docs/그림요청.md 목록). 파일이 아직 없으면 글자 그림(fakePhoto)으로 대신한다. 있는 파일은 img/mock/index.json 에 적는다.
// 설계와 지우는 법: docs/목데이터.md. 방 코드가 DEMO 로 시작하면 모두 이 기기 방이다(서버에 안 올라간다).
import { fakePhoto } from './ui.js';
export const SEED_V = 3;                       // 올리면 이 기기에 저장된 옛 시연 방이 새로 만들어진다
export const DEMO_ROOMS = { DEMO: '자취 4인방', DEMO2: '동아리 동전방', DEMO3: '우리 둘만' };
const T = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();

export function seedDemo(code, meId, meNick, ready = new Set()) {
  const spec = { DEMO: room1, DEMO2: room2, DEMO3: room3 }[code] || room1;
  const ph = (key, ch, hue) => (key ? (ready.has(key) ? `img/mock/${key}.jpg` : fakePhoto(ch, hue)) : null);
  return { v: SEED_V, ...build(code, meId, meNick, spec(), ph) };
}

function build(code, meId, meNick, S, ph) {
  const F = S.people, who = (k) => (k === 'me' ? [meNick, meId] : F[k]);
  const sum = S.rows.reduce((a, r) => a + r[1], 0);
  if (S.total) S.rows.push(['__pad', S.total - sum, ...S.pad]);      // 합계를 정해진 값에 맞추는 한 건
  const items = S.rows.map((r, i) => {
    const [nick, uid] = who(r[4]); const name = r[0] === '__pad' ? S.padName : r[0];
    return { id: 'i' + i, author_id: uid, nick, name, amount: r[1], kind: 'spend', photo: ph(r[5], r[6] || name[0], r[7] ?? 30), created_at: T(r[2], r[3], (i * 7) % 50) };
  });
  (S.zero || []).forEach(([k, d, h, m], i) => { const [nick, uid] = who(k); items.push({ id: 'i_z' + i, author_id: uid, nick, name: '오늘 무지출', amount: 0, kind: 'none', photo: null, created_at: T(d, h, m) }); });
  items.sort((a, b) => a.created_at - b.created_at);
  const idx = (name, k) => items.find((x) => x.name === name && x.author_id === who(k)[1])?.id;
  const stamp = (type, id, kind, line, k, t) => { const [nick, uid] = who(k); return { target_type: type, target_id: id, author_id: uid, nick, kind, line, created_at: t }; };
  const stamps = (S.stamps || []).map(([name, owner, kind, line, k, d, h, m]) => stamp('item', idx(name, owner), kind, line, k, T(d, h, m || 0))).filter((s) => s.target_id);
  const carts = (S.carts || []).map((c, i) => { const [nick, uid] = who(c[0]); return { id: 'c' + (i + 1), author_id: uid, nick, url: c[1], image: ph(c[2], c[3], c[4]), title: c[5], price: c[6], status: c[7], created_at: T(c[8], c[9]) }; });
  const cstamps = (S.cvotes || []).map(([n, kind, line, k, d, h, m]) => stamp('cart', 'c' + n, kind, line, k, T(d, h, m || 0)));
  const times = (S.times || []).map((t, i) => { const [nick, uid] = who(t[0]); return { id: 't' + (i + 1), author_id: uid, nick, date: t[1], image: timeShot(nick, t[2]), created_at: T(...t[3]) }; });
  const tstamps = (S.tvotes || []).map(([n, kind, line, k, d, h, m]) => stamp('time', 't' + n, kind, line, k, T(d, h, m || 0)));
  return {
    room: { id: code, code, name: DEMO_ROOMS[code], hide_amount: !!S.coin, show_time: false, created_at: T(1, 9), owner_id: meId },
    items, carts, times, stamps: [...stamps, ...cstamps, ...tstamps],
  };
}

// ───────── 방 1: 자취 4인방. 12월 1~13일, 42건, 12월 누적 482,000원, 아낀 돈 64,000원 ─────────
function room1() {
  const jisu = ['지수', 'u_jisu'], minjae = ['민재', 'u_minjae'], haeun = ['하은', 'u_haeun'];
  return {
    people: { jisu, minjae, haeun }, padName: '크리스마스 교환선물', pad: [13, 20, 'me', 'shopbag', '선', 340], total: 482000,
    // [품목, 금액, 일, 시, 누구, 사진, 글자, 색]  (글자·색은 사진 파일이 없을 때만 쓴다)
    rows: [
      ['아아', 4500, 1, 9, 'me', null], ['삼김 두 개', 2800, 1, 13, 'minjae', null], ['마라탕', 14800, 2, 19, 'jisu', null],
      ['스벅 신메뉴', 6300, 3, 10, 'haeun', null], ['택시', 9200, 3, 23, 'minjae', null], ['올리브영', 28700, 4, 17, 'jisu', null],
      ['치킨', 21000, 5, 21, 'me', null], ['아아 두 잔', 9000, 6, 11, 'me', null], ['편의점 털이', 12400, 6, 22, 'minjae', null],
      ['맥주', 18500, 7, 21, 'haeun', null], ['떡볶이', 11500, 7, 14, 'jisu', null], ['무신사 후드', 39000, 8, 15, 'jisu', null],
      ['라떼', 5200, 8, 9, 'me', null], ['코인노래방', 8000, 9, 20, 'minjae', null], ['배민 족발', 29900, 9, 21, 'me', null],
      ['컴포즈', 2000, 10, 8, 'haeun', null], ['인생네컷', 12000, 10, 16, 'haeun', null], ['하이볼', 17500, 10, 22, 'minjae', null],
      ['쿠팡 케이스', 23900, 11, 12, 'me', null], ['점심 학식', 5000, 11, 12, 'jisu', null], ['아아', 4500, 11, 15, 'me', null],
      ['새벽 택시', 13800, 12, 1, 'haeun', 'taxi', '택', 210], ['삼김', 2300, 12, 8, 'me', null], ['스벅', 6800, 12, 14, 'jisu', 'latte', '스', 150],
      ['PC방', 7000, 12, 20, 'minjae', 'pcbang', 'P', 230], ['마라탕', 16900, 12, 19, 'me', 'mala', '마', 8],
      ['붕어빵', 3000, 13, 18, 'jisu', 'bungeo', '붕', 30], ['생일 케이크', 31000, 13, 19, 'haeun', 'cake', '케', 340], ['편의점 털이', 9800, 13, 22, 'minjae', 'haul', '편', 160],
      ['야식 치킨', 22000, 13, 23, 'me', 'chicken', '치', 30], ['배민 족발', 24500, 10, 20, 'minjae', 'jokbal', '족', 12], ['떡볶이', 12500, 11, 19, 'haeun', 'tteok', '떡', 5],
      ['캔맥주', 9900, 12, 21, 'me', 'beer', '맥', 45], ['삼김', 1800, 5, 8, 'minjae', 'kimbap', '삼', 140], ['아아', 4500, 13, 9, 'me', 'ame', '아', 20],
    ],
    zero: [['jisu', 12, 22, 30], ['haeun', 13, 21, 40]],
    stamps: [
      ['아아 두 잔', 'me', '미쳤냐', '혼자 두 잔은 선 넘음', 'jisu', 6, 12], ['아아 두 잔', 'me', 'ㅇㅈ', '', 'minjae', 6, 13],
      ['치킨', 'me', 'ㅇㅈ', '이건 사야지', 'haeun', 5, 22], ['배민 족발', 'me', '미쳤냐', '혼자 족발 실화?', 'minjae', 9, 22], ['배민 족발', 'me', '미쳤냐', '', 'haeun', 9, 23],
      ['쿠팡 케이스', 'me', '미쳤냐', '케이스만 세 번째', 'jisu', 11, 13], ['무신사 후드', 'jisu', '미쳤냐', '39,000 ㅋㅋ', 'minjae', 8, 16], ['무신사 후드', 'jisu', '미쳤냐', '이번 달 몇 번째냐', 'haeun', 8, 17],
      ['하이볼', 'minjae', 'ㅇㅈ', '', 'haeun', 10, 23], ['오늘 무지출', 'jisu', 'ㅇㅈ', '대단해', 'minjae', 12, 23], ['오늘 무지출', 'jisu', 'ㅇㅈ', '', 'haeun', 12, 23, 20],
      ['새벽 택시', 'haeun', '미쳤냐', '새벽 한 시에 택시는 못 참지', 'jisu', 12, 7], ['새벽 택시', 'haeun', 'ㅇㅈ', '막차 놓친 건 인정', 'minjae', 12, 8],
      ['생일 케이크', 'haeun', 'ㅇㅈ', '이건 쓰는 게 맞다', 'me', 13, 20], ['생일 케이크', 'haeun', 'ㅇㅈ', '', 'jisu', 13, 20, 30],
      ['야식 치킨', 'me', '미쳤냐', '어제도 치킨이었잖아', 'jisu', 13, 23, 40], ['PC방', 'minjae', '미쳤냐', '시험 기간인데', 'haeun', 12, 21],
      ['붕어빵', 'jisu', 'ㅇㅈ', '붕어빵은 건강식', 'me', 13, 19], ['마라탕', 'me', 'ㅇㅈ', '', 'minjae', 12, 20], ['마라탕', 'me', '미쳤냐', '일주일에 두 번째', 'jisu', 12, 20, 30],
      ['캔맥주', 'me', '미쳤냐', '평일에 혼술?', 'haeun', 12, 22],
    ],
    carts: [   // [누구, 주소, 사진, 글자, 색, 제목, 가격, 상태, 일, 시]
      ['me', 'https://www.musinsa.com/', 'hoodie', '후', 270, '오버핏 후드집업 (차콜)', 64000, 'think', 12, 18],
      ['haeun', 'https://www.coupang.com/', 'earcase', '이', 200, '무선 이어폰 케이스 세트', 28000, 'saved', 9, 12],
      ['minjae', 'https://www.oliveyoung.co.kr/', 'cushion', '쿠', 100, '쿠션 파운데이션 2개 세트', 36000, 'saved', 6, 12],
      ['minjae', 'https://www.coupang.com/', 'keyboard', '키', 230, '태블릿 블루투스 키보드', 89000, 'think', 13, 12],
      ['haeun', 'https://ohou.se/', 'lamp', '조', 50, '자취방 무드등 (우드)', 52400, 'think', 13, 15],
      ['jisu', 'https://www.musinsa.com/', 'sneakers', '운', 150, '흰색 로우탑 운동화', 79000, 'bought', 7, 20],
    ],
    cvotes: [   // [상품번호, 도장, 한마디, 누구, 일, 시]
      [1, '참아', '후드 이미 세 벌 있잖아', 'jisu', 12, 19], [1, '사라', '', 'haeun', 12, 19, 30], [1, '참아', '', 'minjae', 12, 20],
      [2, '참아', '케이스 이미 넷', 'jisu', 9, 14], [3, '참아', '쿠션 이미 있잖아', 'me', 6, 13],
      [4, '사라', '노트북 쓰는데 이건 필요함', 'jisu', 13, 13], [4, '참아', '근데 89,000은 좀', 'me', 13, 14], [4, '사라', '', 'haeun', 13, 14, 20],
      [5, '사라', '방 분위기 확 바뀜', 'jisu', 13, 16], [5, '참아', '', 'me', 13, 17],
      [6, '사라', '', 'haeun', 7, 21], [6, '사라', '이건 인정', 'me', 7, 21, 30],
    ],
    times: [
      ['minjae', '2026-12-11', ['인스타그램 5시간 12분', '유튜브 3시간 40분', '카카오톡 1시간 55분', '넷플릭스 1시간 20분'], [11, 22]],
      ['haeun', '2026-12-12', ['틱톡 4시간 05분', '인스타그램 2시간 30분', '카카오톡 2시간 10분', '지도 0시간 20분'], [12, 22]],
    ],
    tvotes: [[1, '미쳤냐', '시험 전날 인스타 5시간 실화냐', 'jisu', 11, 23], [2, '미쳤냐', '', 'minjae', 12, 23]],
  };
}

// ───────── 방 2: 동아리 동전방(금액을 동전으로만 보여 주는 방). 3명, 14건 ─────────
function room2() {
  const seoyun = ['서윤', 'u_seoyun'], dohyun = ['도현', 'u_dohyun'];
  return {
    people: { seoyun, dohyun }, coin: true, padName: '', pad: [], total: 0,
    rows: [
      ['아아', 1, 2, 9, 'seoyun', null], ['학식', 1, 2, 12, 'dohyun', null], ['동아리 뒤풀이', 5, 4, 21, 'me', 'beer', '뒤', 45], ['라떼', 1, 5, 10, 'seoyun', null],
      ['떡볶이', 2, 6, 17, 'dohyun', 'tteok', '떡', 5], ['마라탕', 3, 7, 19, 'me', 'mala', '마', 8], ['택시', 2, 8, 23, 'seoyun', null], ['붕어빵', 1, 9, 18, 'me', null],
      ['스벅', 2, 10, 14, 'dohyun', 'latte', '스', 150], ['야식 치킨', 4, 11, 22, 'seoyun', 'chicken', '치', 30], ['아아', 1, 12, 9, 'me', 'ame', '아', 20], ['삼김', 1, 12, 13, 'dohyun', 'kimbap', '삼', 140],
      ['커피 두 잔', 2, 13, 15, 'seoyun', null], ['PC방', 3, 13, 20, 'dohyun', 'pcbang', 'P', 230],
    ],
    zero: [['me', 13, 21, 0]],
    stamps: [
      ['동아리 뒤풀이', 'me', '미쳤냐', '', 'seoyun', 4, 23], ['동아리 뒤풀이', 'me', 'ㅇㅈ', '다 같이 쓴 거라 인정', 'dohyun', 4, 23, 30], ['야식 치킨', 'seoyun', '미쳤냐', '혼자 닭 한 마리?', 'dohyun', 11, 23],
      ['마라탕', 'me', 'ㅇㅈ', '', 'seoyun', 7, 20], ['PC방', 'dohyun', '미쳤냐', '과제는?', 'me', 13, 21], ['오늘 무지출', 'me', 'ㅇㅈ', '오 대단', 'seoyun', 13, 22],
    ],
    carts: [['seoyun', 'https://www.coupang.com/', 'sneakers', '운', 150, '흰색 로우탑 운동화', 79000, 'think', 12, 18], ['dohyun', 'https://ohou.se/', 'lamp', '조', 50, '자취방 무드등 (우드)', 52400, 'saved', 8, 12]],
    cvotes: [[1, '참아', '동아리 회비 먼저 내', 'dohyun', 12, 19], [1, '사라', '', 'me', 12, 20], [2, '참아', '', 'seoyun', 8, 13], [2, '참아', '충동구매 각', 'me', 8, 14]],
  };
}

// ───────── 방 3: 우리 둘만(두 명). 9건 ─────────
function room3() {
  const jian = ['지안', 'u_jian'];
  return {
    people: { jian }, padName: '', pad: [], total: 0,
    rows: [
      ['브런치', 28000, 6, 12, 'jian', 'latte', '브', 150], ['영화 팝콘', 11000, 7, 15, 'me', null], ['택시', 9500, 8, 23, 'me', 'taxi', '택', 210], ['마라탕', 31600, 10, 19, 'jian', 'mala', '마', 8],
      ['꽃 한 다발', 18000, 12, 17, 'me', null], ['붕어빵', 4000, 12, 19, 'jian', null], ['생일 케이크', 29000, 13, 19, 'me', 'cake', '케', 340], ['아아 두 잔', 9000, 13, 14, 'jian', 'ame', '아', 20], ['야식 치킨', 24000, 13, 22, 'jian', 'chicken', '치', 30],
    ],
    stamps: [['생일 케이크', 'me', 'ㅇㅈ', '이건 사야지', 'jian', 13, 20], ['꽃 한 다발', 'me', 'ㅇㅈ', '꽃은 인정', 'jian', 12, 18], ['야식 치킨', 'jian', '미쳤냐', '어제도 먹었잖아', 'me', 13, 23], ['마라탕', 'jian', '미쳤냐', '', 'me', 10, 20]],
    carts: [['jian', 'https://www.musinsa.com/', 'sneakers', '운', 150, '흰색 로우탑 운동화', 79000, 'think', 13, 12]],
    cvotes: [[1, '참아', '지난달에도 샀잖아', 'me', 13, 13], [1, '사라', '', 'jian', 13, 12, 30]],
  };
}

function timeShot(who, lines) {
  const rows = lines.map((l, i) => `<rect x="30" y="${150 + i * 90}" width="${540 - i * 70}" height="26" rx="6" fill="#d9dbe0"/><text x="30" y="${140 + i * 90}" font-size="26" font-family="sans-serif" fill="#222">${l}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1066"><rect width="600" height="1066" fill="#f4f5f7"/><text x="30" y="80" font-size="34" font-weight="700" font-family="sans-serif">스크린 타임 · ${who}</text>${rows}</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// 전국 사말까 예시(이 기기 시연용). 서버 예시는 supabase/migrations/20261215010000_tangjin_public_cart.sql 에 같은 글이 있다.
export const PUB_V = 1;
export function seedPublic(ready = new Set()) {
  const now = Date.now(), H = 3600000;
  const ph = (k, ch, hue) => (ready.has(k) ? `img/mock/${k}.jpg` : fakePhoto(ch, hue));
  return [
    ['https://www.musinsa.com/', 'hoodie', '후', 20, '오버핏 기모 후드 (차콜)', 59000, 7 * 24 + 1, 19, 2],
    ['https://www.coupang.com/', 'keyboard', '키', 210, '저소음 무선 키보드', 89000, 4 * 24 + 2, 22, 5],
    ['https://ohou.se/', 'cushion', '빈', 40, '거실 빈백 쿠션 대형', 129000, 3 * 24 + 3, 9, 27],
    ['https://www.29cm.co.kr/', 'earcase', '케', 330, '실리콘 이어폰 케이스', 19000, 2 * 24 + 4, 31, 4],
    ['https://www.coupang.com/', 'lamp', '등', 50, '침대 옆 무드등', 34000, 24 + 5, 12, 14],
    ['https://www.musinsa.com/', 'sneakers', '운', 150, '흰색 로우탑 운동화 2켤레째', 79000, 6, 6, 33],
    ['https://www.oliveyoung.co.kr/', 'shopbag', '올', 120, '올영 세일 장바구니 통째로', 146000, 2, 3, 41],
  ].map(([url, k, ch, hue, title, price, ago, sara, chama], i) => ({ id: 'pub' + (i + 1), url, image: ph(k, ch, hue), title, price, status: 'think', created_at: now - ago * H, sara, chama, mine: false }));
}
