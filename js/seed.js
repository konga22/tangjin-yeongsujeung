// 시연용 가짜 방(코드 DEMO). 이 기기에만 저장된다. 12월 누적이 482,000원, 아낀 돈이 64,000원이 되게 맞춘다.
import { fakePhoto } from './ui.js';
const T = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const F = { jisu: ['지수', 'u_jisu'], minjae: ['민재', 'u_minjae'], haeun: ['하은', 'u_haeun'] };
export function seedDemo(meId, meNick) {
  const who = (k) => (k === 'me' ? [meNick, meId] : F[k]);
  const rows = [
    // [품목, 금액, 일, 시, 누구, 글자, 색]
    ['아아', 4500, 1, 9, 'me', '아', 20], ['삼김', 1800, 1, 13, 'minjae', '삼', 140], ['마라탕', 14800, 2, 19, 'jisu', '마', 8],
    ['스벅 신메뉴', 6300, 3, 10, 'haeun', '스', 150], ['택시', 9200, 3, 23, 'minjae', '택', 210], ['올리브영', 38700, 4, 17, 'jisu', '올', 100],
    ['치킨', 21000, 5, 21, 'me', '치', 30], ['아아 두잔', 9000, 6, 11, 'me', '아', 20], ['편의점털이', 12400, 6, 22, 'minjae', '편', 160],
    ['맥주', 18500, 7, 21, 'haeun', '맥', 45], ['떡볶이', 11500, 7, 14, 'jisu', '떡', 5], ['무신사 후드', 59000, 8, 15, 'jisu', '후', 270],
    ['라떼', 5200, 8, 9, 'me', '라', 25], ['코인노래방', 8000, 9, 20, 'minjae', '노', 290], ['배민 족발', 34900, 9, 21, 'me', '족', 12],
    ['컴포즈', 2000, 10, 8, 'haeun', '컴', 150], ['인생네컷', 12000, 10, 16, 'haeun', '네', 330], ['하이볼', 27500, 10, 22, 'minjae', '하', 40],
    ['쿠팡 케이스', 23900, 11, 12, 'me', '쿠', 200], ['점심 학식', 5000, 11, 12, 'jisu', '학', 80], ['아아', 4500, 11, 15, 'me', '아', 20],
    ['택시', 13800, 12, 1, 'haeun', '택', 210], ['삼김', 2300, 12, 8, 'me', '삼', 140], ['스벅', 6800, 12, 14, 'jisu', '스', 150],
    ['PC방', 7000, 12, 20, 'minjae', 'P', 230], ['마라탕', 16900, 12, 19, 'me', '마', 8],
  ];
  const sum = rows.reduce((a, r) => a + r[1], 0);
  const pad = 482000 - sum;                  // 맞추기: 맨 앞 줄에 넣을 큰 한 건
  rows.unshift(['생일 케이크', pad, 1, 18, 'haeun', '케', 340]);
  const items = rows.map((r, i) => {
    const [nick, uid] = who(r[4]);
    return { id: 'i' + i, author_id: uid, nick, name: r[0], amount: r[1], kind: 'spend', photo: i % 5 === 4 ? null : fakePhoto(r[5], r[6]), created_at: T(r[2], r[3], i % 50) };
  });
  items.push({ id: 'i_z1', author_id: F.jisu[1], nick: '지수', name: '오늘 무지출', amount: 0, kind: 'none', photo: null, created_at: T(12, 22, 30) });
  items.sort((a, b) => a.created_at - b.created_at);
  const idx = (name, uid) => items.find((x) => x.name === name && x.author_id === uid)?.id;
  const S = (target_type, target_id, k, line, nickKey, t) => { const [nick, uid] = who(nickKey); return { target_type, target_id, author_id: uid, nick, kind: k, line, created_at: t }; };
  const stamps = [
    S('item', idx('아아 두잔', meId), '미쳤냐', '혼자 두 잔은 선 넘음', 'jisu', T(12, 9)),
    S('item', idx('아아 두잔', meId), 'ㅇㅈ', '', 'minjae', T(12, 10)),
    S('item', idx('치킨', meId), 'ㅇㅈ', '이건 사야지', 'haeun', T(12, 7)),
    S('item', idx('배민 족발', meId), '미쳤냐', '혼자 족발 실화?', 'minjae', T(12, 8)),
    S('item', idx('쿠팡 케이스', meId), '미쳤냐', '케이스만 세 번째', 'jisu', T(12, 13)),
    S('item', idx('무신사 후드', F.jisu[1]), '미쳤냐', '59,000 ㅋㅋ', 'minjae', T(8, 16)),
    S('item', idx('하이볼', F.minjae[1]), 'ㅇㅈ', '', 'haeun', T(10, 23)),
    S('item', idx('오늘 무지출', F.jisu[1]), 'ㅇㅈ', '대단해', 'minjae', T(12, 23)),
    S('item', idx('오늘 무지출', F.jisu[1]), 'ㅇㅈ', '', 'haeun', T(12, 23, 20)),
  ].filter((s) => s.target_id);
  const carts = [
    { id: 'c1', author_id: meId, nick: meNick, url: 'https://www.musinsa.com/', image: fakePhoto('후', 270), title: '오버핏 후드집업 (차콜)', price: 64000, status: 'think', created_at: T(12, 18) },
    { id: 'c2', author_id: F.haeun[1], nick: '하은', url: 'https://www.coupang.com/', image: fakePhoto('이', 200), title: '무선 이어폰 케이스 세트', price: 28000, status: 'saved', created_at: T(9, 12) },
    { id: 'c3', author_id: F.minjae[1], nick: '민재', url: 'https://www.oliveyoung.co.kr/', image: fakePhoto('쿠', 100), title: '쿠션 파운데이션 2개 세트', price: 36000, status: 'saved', created_at: T(6, 12) },
  ];
  // 아낀 돈 = 참음 상태 상품 가격 합 = 28,000 + 36,000 = 64,000
  carts.push(...[]);
  const cstamps = [
    S('cart', 'c1', '참아', '후드 이미 세 벌 있잖아', 'jisu', T(12, 19)),
    S('cart', 'c1', '사라', '', 'haeun', T(12, 19, 30)),
    S('cart', 'c2', '참아', '케이스 이미 넷', 'jisu', T(9, 14)),
  ];
  const times = [
    { id: 't1', author_id: F.minjae[1], nick: '민재', date: '2026-12-11', image: timeShot('민재', ['인스타그램 5시간 12분', '유튜브 3시간 40분', '카카오톡 1시간 55분', '넷플릭스 1시간 20분']), created_at: T(11, 22) },
    { id: 't2', author_id: F.haeun[1], nick: '하은', date: '2026-12-12', image: timeShot('하은', ['틱톡 4시간 05분', '인스타그램 2시간 30분', '카카오톡 2시간 10분', '지도 0시간 20분']), created_at: T(12, 22) },
  ];
  const tstamps = [S('time', 't1', '미쳤냐', '시험 전날 인스타 5시간 실화냐', 'jisu', T(11, 23)), S('time', 't2', '미쳤냐', '', 'minjae', T(12, 23))];
  return {
    room: { id: 'DEMO', code: 'DEMO', name: '우리 방', hide_amount: false, show_time: false, created_at: T(1, 9), owner_id: meId },
    items, carts, times, stamps: [...stamps, ...cstamps, ...tstamps],
  };
}
function timeShot(who, lines) {
  const rows = lines.map((l, i) => `<rect x="30" y="${150 + i * 90}" width="${540 - i * 70}" height="26" rx="6" fill="#d9dbe0"/><text x="30" y="${140 + i * 90}" font-size="26" font-family="sans-serif" fill="#222">${l}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1066"><rect width="600" height="1066" fill="#f4f5f7"/><text x="30" y="80" font-size="34" font-weight="700" font-family="sans-serif">스크린 타임 · ${who}</text>${rows}</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
