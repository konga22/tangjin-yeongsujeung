// 품목 이름의 단어로 종류를 자동으로 나눈다(사용자 결정 12-11). 앞쪽 종류가 먼저 걸린다. 사전은 여기서만 늘린다.
export const DICT = [
  ['커피', ['아아', '아메', '라떼', '커피', '스벅', '스타벅스', '메가', '컴포즈', '빽다방', '카페', '에스프레소', '더벤티', '이디야', '투썸', '할리스', '뜨아', '콜드브루', '프라푸치노', '디저트']],
  ['배달·야식', ['배민', '요기요', '쿠팡이츠', '치킨', '떡볶이', '마라', '피자', '족발', '보쌈', '야식', '배달', '햄버거', '맘스', '버거']],
  ['편의점', ['편의점', 'cu', 'gs', '씨유', '세븐', '삼김', '삼각김밥', '컵라면', '도시락', '핫바', '과자', '젤리', '이마트24']],
  ['쇼핑', ['무신사', '쿠팡', '올리브영', '옷', '신발', '가방', '다이소', '쇼핑', '택배', '자라', '지그재그', '에이블리', '패딩', '아우터', '후드', '화장품', '향초', '선물', '키보드', '이어폰', '케이스']],
  ['술', ['술', '소주', '맥주', '하이볼', '와인', '막걸리', '호프', '포차', '이자카야', '사케']],
  ['놀이', ['노래방', '코인노래', '영화', 'pc방', '피시방', '볼링', '방탈출', '게임', '넷플', '인형뽑기', '인생네컷', '네컷']],
  ['밥', ['점심', '저녁', '아침', '밥', '국밥', '라멘', '파스타', '학식', '김밥', '삼겹', '고기', '회식', '식당', '초밥', '순대', '냉면']],
  ['교통', ['택시', '버스', '지하철', '카카오t', '킥보드', '기름', '주유', '교통']],
];
export function classify(name) {
  const s = (name || '').toLowerCase().replace(/\s+/g, '');
  for (const [kind, words] of DICT) if (words.some((w) => s.includes(w))) return kind;
  return '기타';
}
// 종류별 합계(금액 공개 방은 금액, 동전 방은 동전 개수). 무지출은 뺀다. 큰 순서.
export function kindShares(items) {
  const sum = {}; let tot = 0;
  for (const it of items) { if (it.kind === 'none') continue; const k = classify(it.name); sum[k] = (sum[k] || 0) + it.amount; tot += it.amount; }
  const list = Object.entries(sum).map(([k, v]) => ({ kind: k, v, pct: tot ? Math.round((v / tot) * 100) : 0 })).sort((a, b) => b.v - a.v);
  return { list, tot };
}
// 1등은 크게, 2·3등은 작은 줄. 2·3등이 기타면 건너뛴다.
export function topKinds(items) {
  const { list } = kindShares(items);
  const first = list[0] || null;
  const rest = list.slice(1).filter((x) => x.kind !== '기타').slice(0, 2);
  return { first, rest };
}
