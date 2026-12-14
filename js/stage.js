// 시연 연출 데이터 한 번에 넣기(#/stage). 새 방 "[시험] 시연 연출"을 만들고 11건을 넣는다. 합계 442,000원.
// 발표자가 직접 찍는 3~5건(약 4만 원)이 더해지면 12월 누적이 약 482,000원이 된다. 서버 방 지우기는 docs/시연.md 참고.
import * as store from './store.js';
import { S, go, loading, fail, view } from './app.js';
import { $, esc, won, toast, fakePhoto } from './ui.js';

export const STAGE = [
  ['무신사 후드', 69000, '후', 270], ['쿠팡 케이스', 23900, '쿠', 200], ['올리브영', 38700, '올', 100], ['배민 족발', 34900, '족', 12],
  ['치킨', 21000, '치', 30], ['마라탕', 16900, '마', 8], ['하이볼', 27500, '하', 40], ['택시', 13800, '택', 210],
  ['친구 생일 선물', 54900, '선', 340], ['태블릿 키보드', 89000, '키', 230], ['자취방 조명 세트', 52400, '조', 50],
];
export const STAGE_SUM = STAGE.reduce((a, r) => a + r[1], 0);

export function stageRoute() {
  view().innerHTML = `<section class="screen"><h1>시연 연출 데이터</h1>
    <p class="sub">새 방 [시험] 시연 연출을 만들고 ${STAGE.length}건(합계 ${won(STAGE_SUM)}원)을 넣어요. 발표자가 직접 찍는 3~5건이 더해지면 12월 누적이 약 482,000원이 돼요.</p>
    <ul class="stage-list">${STAGE.map((r) => `<li>${esc(r[0])} · ${won(r[1])}원</li>`).join('')}</ul>
    <button class="big" id="go">이 방 만들고 채우기</button>
    <button class="link" id="back">돌아가기</button></section>`;
  $('#back').onclick = () => history.length > 1 ? history.back() : go('#/money');
  $('#go').onclick = async (e) => {
    loading();
    try {
      const code = await store.createRoom('[시험] 시연 연출', false);
      S.code = code; S.news = null;
      const remote = store.isRemote(code);
      for (const [name, amount, ch, hue] of STAGE) await store.addItem(code, { name, amount, photo: remote ? null : fakePhoto(ch, hue) });
      toast(`${STAGE.length}건 넣었어요. 이제 직접 찍어 보세요`); go('#/money');
    } catch (err) { fail(err); }
  };
}
