// 카드 결제 문자(알림) 한 통에서 금액과 가게 이름을 꺼낸다. 웹은 문자를 직접 못 읽으니,
// 붙여넣기 · 안드로이드 공유(share_target) · 아이폰 단축어(?text= 또는 ?amt=&shop=)로 들어온 글을 여기서 읽는다.
// 못 읽으면 null. 취소 문자면 { cancel: true }.
import { cut } from './ui.js';
const NOISE = /(\[?web발신\]?|카드|체크|신용|승인|일시불|할부|\d+개월|누적|잔액|사용|결제|님|본인|해외|국내|금액|원\b)/gi;
const DATE_TIME = /\d{1,2}[/.-]\d{1,2}(?:\s*\(?[월화수목금토일]\)?)?\s+\d{1,2}:\d{2}(?::\d{2})?/;

export function parseCardSms(raw) {
  const text = String(raw || '').replace(/\r/g, '').trim();
  if (!text) return null;
  if (/취소/.test(text) && !/취소\s*가능/.test(text)) return { cancel: true };
  // 금액: '누적·잔액·한도' 바로 뒤의 금액은 건너뛴다
  let amount = 0;
  for (const m of text.matchAll(/([\d,]{1,12})\s*원/g)) {
    const before = text.slice(Math.max(0, m.index - 5), m.index);
    if (/누적|잔액|한도|포인트/.test(before)) continue;
    const n = +m[1].replace(/,/g, '');
    if (n > 0) { amount = n; break; }
  }
  if (!amount) return null;
  // 가게: 날짜·시각 바로 뒤 글자(같은 줄) → 없으면 금액·날짜·카드 말을 걷어 낸 나머지 줄 중 가장 그럴듯한 것
  let shop = '';
  const dt = text.match(DATE_TIME);
  if (dt) shop = text.slice(dt.index + dt[0].length).split('\n')[0];
  if (!clean(shop)) {
    const lines = text.split('\n').map((l) => clean(l.replace(DATE_TIME, '').replace(/[\d,]+\s*원/g, '')));
    shop = lines.filter((l) => l && !/\*/.test(l)).sort((a, b) => b.length - a.length)[0] || '';
  }
  shop = clean(shop);
  return { amount, shop: cut(shop, 15) };
}

function clean(s) {
  return String(s || '')
    .replace(/(누적|잔액).*$/, '')                // '스타벅스 누적1,234원' 꼬리
    .replace(/(KB\s*)?(신한|삼성|현대|국민|하나|우리|롯데|BC|비씨|NH\s*농협|NH|농협|씨티|카카오뱅크|카카오|토스|IBK\s*기업|기업|SC제일|수협|광주|전북|제주)\s*(카드|체크)/gi, ' ')   // 카드사 이름(가게 이름 '롯데리아'는 안 건드린다)
    .replace(/\(주\)|㈜|주식회사/g, '')
    .replace(NOISE, ' ')
    .replace(/[A-Z가-힣]\*[A-Z가-힣]/g, ' ')       // 홍*동 같은 가린 이름
    .replace(/\(\d{3,4}\)|\d{4}\*|\*{2,}/g, ' ')   // (1234) 카드 끝자리
    .replace(/[[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
