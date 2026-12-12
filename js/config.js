// 바꾸기 쉬운 값 모음. 키는 js/config.local.js(저장소에 안 올림)에서 덮어쓴다. 공개(publishable) 키만 둔다.
export const config = {
  APP_URL: 'https://tangjin-yeongsujeung.pages.dev',          // 배포 주소(없으면 지금 열린 주소). 9:16 카드·초대 링크에 쓴다
  APP_LABEL: 'tangjin-yeongsujeung.pages.dev',          // 카드에 찍는 짧은 주소 글자
  // 공개 주소와 publishable(공개) 키라 저장소에 둬도 된다. 비밀(secret·service_role) 키는 어디에도 넣지 않는다.
  supabaseUrl: 'https://hhjdqzytkleifbippjno.supabase.co',
  supabasePublishableKey: 'sb_publishable_ld4dC3EzAvQEzY_TVEnXGw_gkfLjIly',
  ogFunction: 'tangjin-og', // 상품 주소 읽는 Edge Function 이름
};
try { const m = await import('./config.local.js'); Object.assign(config, m.default || {}); } catch { /* 없으면 기본값 */ }
