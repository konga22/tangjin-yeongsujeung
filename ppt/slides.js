// 탕진영수증 발표 자료(얍 발표 자료와 같은 틀). 평가지 문항은 제목으로 드러내지 않고 이야기 흐름에 녹였다.
// covers = 그 장이 답하는 기말 발표 평가지 문항(화면에는 안 보인다. 빠진 문항 점검용).
// 숫자 출처: 커밋 56개·버그 수정 12개는 git log(12/12~12/15), 시험 숫자는 docs/작업일지.md(12/13~12/15).
export const DEMO = { reset: [] };
export const SLIDES = [
  { cls: 'cover', html: `<div>
    <h1>탕진영수증</h1>
    <p class="sub">살까 말까는 친구한테 묻고, 쓴 돈은 영수증으로</p>
    <p class="lead">친구 방에 사고 싶은 물건을 올려 ‘사라·참아’ 도장을 받고, 결국 쓴 돈은 한 달 영수증 한 장으로 뽑는 웹앱</p>
    <p class="by">김민상 · 2026년 12월</p></div>
    <div class="motif" aria-hidden="true">
      <div class="poster"><em>12</em><div class="paper"><b>탕진영수증</b><small>자취 4인방 · 2026.12</small><p><span>자취방 무드등</span><span>52,400</span></p><p><span>마라탕</span><span>14,000</span></p><p><span>택시</span><span>11,200</span></p><p class="t">482,000<u>원</u></p><p class="s">친구 덕분에 아낀 돈 64,000원</p><span class="seal">탕진 확정</span></div></div>
      <div class="ccard"><div class="img"><span class="no">1 / 3</span><svg class="xmark" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M10 12 C32 28 58 60 90 86 C93 88 94 92 91 93"/><path d="M88 6 C66 32 36 62 12 90 C9 93 6 91 7 88"/></svg><span class="pile"><span class="stp">참아</span><span class="stp">참아</span><span class="stp">사라</span><span class="stp">참아</span></span></div><div class="ti">자취방 무드등 (우드)</div><div class="pr">52,400원</div><div class="who">하은 · 새벽 2:14</div><div class="two"><span>사라</span><span class="on">참아</span></div></div>
    </div>` },

  { covers: ['사용자의 불편'], html: `
    <h2>충동구매는 혼자 결정하고,<br>후회도 혼자 한다</h2>
    <p class="lead">새벽 2시, 장바구니에 39,000원짜리 무드등을 담는다. 말려 줄 사람은 없고, 한 달 뒤 카드값을 보고서야 어디에 썼는지 놀란다. 가계부는 사흘이면 그만둔다.</p>
    <div class="rows">
      <div><span class="k">가계부 앱</span><span class="v">혼자 적는 숙제. 적어도 아무도 안 봐서 금방 멈춘다</span></div>
      <div><span class="k">단톡방에 “이거 살까?”</span><span class="v">링크가 대화에 묻히고, 산 건지 참은 건지 아무도 기억 못 한다</span></div>
      <div><span class="k">카드사 앱</span><span class="v">숫자만 있다. 웃을 거리도, 같이 볼 친구도 없다</span></div>
    </div>` },

  { covers: ['기존 방식 대비 효용'], cls: 'cmp cmp1', html: `
    <div class="cm-l"><h2>같은 무드등 하나,<br>친구 도장과 영수증 한 줄로 남는다</h2><div class="cm-t"><div class="side"><h3>단톡방에서는</h3><p>링크를 던지고 “ㅋㅋ 사” 몇 개. 결국 샀는지는 아무도 모르고 기록도 없다.</p></div><div class="side on"><h3>탕진영수증에서는</h3><p>사말까에 주소를 붙이면 상품 카드가 되고, 친구들이 카드를 옆으로 밀어 사라·참아 도장을 찍는다.</p><p>참았어요를 누르면 그 값이 라임색 ‘아낀 돈’으로 쌓이고, 샀어요를 누르면 탕진 영수증에 한 줄이 찍힌다.</p></div></div><p class="note">다시 열 이유도 여기서 생긴다. 밤 10시 결산, 친구가 내 영수증 줄에 찍는 ‘미쳤냐’·‘ㅇㅈ’ 도장, 월말 영수증 이미지 한 장.</p></div>
    <div class="cm-r"><figure class="on"><img src="img/rev-tang-cart.jpg" alt=""><figcaption>탕진영수증에서는</figcaption></figure></div>` },

  { covers: ['핵심 작업 완료', '예외 상황 대응'], cls: 'demo', html: `<div>
    <h2>지금 이 앱으로<br>해 보겠습니다</h2>
    <p class="lead">처음 열면 사용법 다섯 장을 넘긴 뒤 예시 방 ‘자취 4인방’이 열린다.</p>
    <div class="rows">
      <div><span class="k">도장 찍기</span><span class="v">사말까 카드를 옆으로 민다. 기울며 색이 번지다가 문턱을 넘기면 사라·참아 도장이 쾅</span></div>
      <div><span class="k">쿠팡 주소 붙이기</span><span class="v">큰 쇼핑몰은 상품을 안 읽힌다. 엉뚱한 제목 대신 “캡처 올리기”와 “가격만 적어 주세요”로 넘어간다</span></div>
      <div><span class="k">금액을 마구 넣기</span><span class="v">숫자를 끝없이 눌러도 9,999,999원에서 막힌다</span></div>
    </div>
    <div class="qr"><span id="qr"></span><div><p class="url" data-url></p><p>설치 없이 바로</p></div></div>
    <p class="newtab"><a href="/" target="_blank" rel="noopener">새 탭에서 열기</a> · 사진 고르기가 슬라이드 안에서 막히면</p></div>
    <div class="live" id="live"><iframe title="탕진영수증 실제 앱" data-src="/"></iframe></div>` },

  { covers: ['조건 변경'], cls: 'cmp cmp2', html: `
    <div class="cm-l"><h2>같은 사말까 글이,<br>올리는 곳 하나로 완전히 달라진다</h2><p class="lead">올릴 때 기본은 ‘친구끼리만’이다. ‘전국에도 올리기’를 고르면 같은 상품이 모르는 사람들 사이에 익명으로 올라간다.</p><div class="cm-t"><div class="side on"><h3>친구끼리만</h3><p>내 별명과 한마디가 보이고, 친구들은 사라·참아에 ‘미쳤냐’ 같은 한마디를 단다. 샀는지 참았는지가 우리 방 영수증에 남는다.</p></div><div class="side"><h3>전국에도 · 익명</h3><p>별명, 방 이름, 방 코드가 나가지 않고 사라·참아 투표만 받는다. 한마디는 없다.</p><p>신고가 3번 쌓이면 숨긴다. 내가 신고한 글은 바로 내 목록에서 빠진다.</p></div></div></div>
    <div class="cm-r"><figure class="on"><img src="img/rev-tang-cart.jpg" alt=""><figcaption>친구끼리만</figcaption></figure><figure><img src="img/cmp-tang-all.jpg" alt=""><figcaption>전국에도 · 익명</figcaption></figure></div>` },

  { covers: ['예외 상황 대응'], html: `
    <h2>이상한 주소를 넣거나 연타해도<br>영수증은 꼬이지 않는다</h2>
    <div class="rows">
      <div><span class="k">이상한 상품 주소 10종</span><span class="v">ftp 주소는 “http나 https 주소만 올릴 수 있어요”, 띄어쓰기는 “주소 안에 띄어쓰기가 있어요”, 너무 길면 짧은 공유 주소를 쓰라고</span></div>
      <div><span class="k">없는 방 코드</span><span class="v">“이 방을 찾을 수 없어요”</span></div>
      <div><span class="k">영수증에 찍기 연타</span><span class="v">세 번 연달아 눌러도 한 줄만 들어간다</span></div>
      <div><span class="k">가게 이름에 이모지</span><span class="v">반쪽으로 잘리던 것을 고쳐, 영수증에 온전히 찍힌다</span></div>
    </div>` },

  { covers: ['팀의 설계 결정'], html: `
    <h2>쓴 돈 적기보다<br>‘살까 말까’를 먼저 열게 했다</h2>
    <div class="rows">
      <div><span class="k">사말까가 첫 화면</span><span class="v">쓴 돈 적기보다 ‘살까 말까’ 묻기가 더 자주, 더 재미있게 열린다. 돈 탕진은 두 번째 탭으로</span></div>
      <div><span class="k">가입 대신 익명 로그인</span><span class="v">링크를 열면 바로 방에 들어간다. 사용자 번호는 서버가 정하고, 화면이 보낸 번호는 믿지 않는다</span></div>
      <div><span class="k">상품 읽기는 서버에서</span><span class="v">사설 주소·계정 정보가 든 주소를 거르고, 6초·1MB까지만, 제목·사진·가격 세 가지만 돌려준다</span></div>
      <div><span class="k">결제 연동 대신 붙여넣기</span><span class="v">카드사 연동은 시제품이 할 일이 아니라, 문자 붙여넣기로 입력 칸만 채운다. 문자 8종을 넣어 8번 모두 맞게 읽었다</span></div>
      <div><span class="k">AI가 좋아져도</span><span class="v">가계부는 AI가 자동으로 채워 줄 수 있다. 하지만 새벽 장바구니 앞에서 ‘참아’를 찍어 주는 건 친구다</span></div>
    </div>` },

  { covers: ['AI 제안에 대한 판단'], html: `
    <h2>AI가 고른 화면 색을<br>직접 재 보고 한 단계 고쳤다</h2>
    <div class="rows">
      <div><span class="k">AI의 제안</span><span class="v">Gemini가 낸 ‘미드나잇 POS’ 화면. 무광 블랙에 버밀리온 한 가지, 아낀 돈만 라임. 그대로 넣었다</span></div>
      <div><span class="k">재 본 것</span><span class="v">주홍 바탕 위 흰 글씨의 대비가 3.56:1. 읽기 쉬운 글자의 기준(4.5:1)에 못 미쳤다</span></div>
      <div><span class="k">고친 것</span><span class="v">흰 글씨가 얹히는 면만 한 단계 어둡게 해 4.74:1로. 글자·테두리에 쓰는 주홍은 그대로 둬 인상은 지켰다</span></div>
    </div>
    <p class="note">기능 제안은 더 조심했다. Gemini가 더 낸 월 목표 게이지, 아낀 돈을 커피·국밥으로 바꿔 보기, 새벽 충동구매 자동 표시는 앱이 하는 일이 바뀌어서 넣지 않고 사용자 결정으로 남겼다.</p>` },

  { covers: ['Git으로 확인한 개선'], cls: 'prf', html: `
    <div class="pf-l">
    <h2>실제 쇼핑몰 주소 15개를 붙여 보니,<br>제대로 읽힌 건 2개뿐이었다</h2>
    <div class="rows">
      <div><span class="k">본 것</span><span class="v">쿠팡, 29CM, 네이버 스마트스토어, 무신사 상품 주소를 붙이면 상품 대신 “모든 취향 곁에, 29CM” 같은 첫 화면 제목이 카드에 붙었다. 15개 중 제대로 읽힌 것은 오늘의집 2개뿐</span></div>
      <div><span class="k">원인</span><span class="v">큰 쇼핑몰은 로봇에게 상품 정보를 안 준다. 앱은 무엇이 오든 제목으로 믿었다</span></div>
      <div><span class="k">해결</span><span class="v">상품이 아닌 제목은 버리고, 못 읽은 쇼핑몰은 캡처 올리기 안내로 바로 넘기게 했다</span></div>
    </div>
    <p class="note">커밋 fd3a54d(js/cart.js 8줄 추가·4줄 삭제). 방금 시연에서 쿠팡 주소가 캡처 안내로 넘어간 것이 이 커밋이다. 12월 12일부터 나흘 동안 커밋 56개, 그중 버그 수정이 12개다. 서버가 화면이 보낸 사용자 번호를 믿어 남의 도장을 덮어쓸 수 있던 보안 문제도 익명 로그인으로 막았다.</p></div>
    <figure class="pf-r"><img src="img/proof-git.png" alt="고친 커밋과 그날 시험 기록을 12월 17일 다시 실행한 화면"></figure>` },

  { covers: ['실제 사용 사례'], cls: 'prf', html: `
    <div class="pf-l">
    <h2>자취 친구들에게 건네기 전에,<br>배포한 주소에서 한 바퀴를 다 돌았다</h2>
    <div class="rows">
      <div><span class="k">한 바퀴</span><span class="v">방 만들기, 방금 쓴 것 찍기, 사말까 올리기, 초대 링크로 새 사람 들어오기, ‘미쳤냐’ 도장, 참아와 한마디, 이달 영수증 뽑기(1080×1920)까지 걸린 오류 0</span></div>
      <div><span class="k">이상한 입력</span><span class="v">이상한 주소 8개와 상품 주소 10종을 직접 넣어 3건을 고쳤다</span></div>
      <div><span class="k">자동 분류</span><span class="v">품목 이름 42개를 넣어 42개 모두 맞는 칸(식비·쇼핑 등)으로 갔다. 사전을 아는 사람이 쓴 예시라 낙관적인 숫자다</span></div>
      <div><span class="k">들은 말로 고친 것</span><span class="v">“도장이 AI 느낌”이라는 말에 그림 도장을 빼고 글자 딱지로, “사말까가 메인이어야” 한다는 말에 첫 화면을 바꿨다</span></div>
    </div>
    <p class="note">예시 방 3개(자취 4인방 등)는 이 기기에만 있는 연출 데이터이고, 서버의 시험 방은 시험 뒤 지웠다. 바깥 사용자는 아직 없다.</p></div>
    <figure class="pf-r"><img src="img/proof-use.png" alt="시험 기록과 다시 돌린 시험을 12월 17일 실행한 화면"></figure>` },

  { covers: ['수익 모델'], cls: 'rev', html: `
    <div class="rv-l"><h2>‘참았어요’를 누른 순간이<br>광고 자리가 된다</h2><div class="nums"><div><b>한 회사만</b><span>광고주는 한 곳(금소법)</span></div><div><b>211조 원</b><span>모바일쇼핑(2025)</span></div><div><b>제휴 안 함</b><span>사라 부추김 없음</span></div></div></div>
    <div class="rv-r"><figure><img src="img/rev-tang-cart.jpg" alt=""><figcaption>사말까</figcaption></figure><figure><img src="img/rev-tang-saved.jpg" alt=""><figcaption>참았어요 직후</figcaption></figure></div>` },

  { covers: ['외부 공개 판단'], html: `
    <h2>링크만 받은 친구도<br>여기까지는 혼자 쓸 수 있다</h2>
    <div class="two">
      <div class="side on"><h3>링크만으로 되는 것</h3><p>방 만들기와 초대, 사말까(친구끼리·전국 익명), 도장과 한마디, 돈 탕진 영수증, 시간 탕진 캡처, 월말 영수증 이미지</p></div>
      <div class="side"><h3>아직 안 되는 것</h3><p>큰 쇼핑몰 상품 자동 읽기(지금은 캡처로 대신), 카드 결제 자동 입력, 아이폰 실기에서 밀기 손맛과 카드 저장 확인, 전국 사말까의 신고 처리 운영</p></div>
    </div>
    <p class="note">다음 한 달: 자취하는 친구 넷에게 한 달 써 보게 하고, 사말까 글 중 ‘참았어요’로 끝난 비율과 아낀 돈을 잰다.</p>` },

  { cls: 'cover end', html: `
    <h2>살까 말까 할 땐,<br>친구가 <span class="hl">참아</span>라고 찍어 준다</h2>
    <p class="lead" data-url></p>
    <p class="by">감사합니다</p>` },
];
