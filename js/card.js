// 월말 공동 영수증 9:16 카드. 화면용 캔버스와 저장용 이미지가 같은 그림이다(1080×1920).
import * as store from './store.js';
import { S, go, view, D } from './app.js';
import { $, won, inviteLink, shortLabel, toast, cut } from './ui.js';
import { topKinds, classify } from './classify.js';

const W = 1080, H = 1920, PX = 100, PW = 880, PT = 270, PB = 1580;   // 종이: 위 250·아래 340은 스토리 UI에 가려지므로 비운다
const INK = '#191F28', SUB = '#6B7280', RED = '#E53935', BG = '#F2F2EE', PAPER = '#FBFBF8';
const SANS = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

export function cardData(d) {
  const st = store.stats(d), hide = d.room.hide_amount;
  const top5 = [...st.items].sort((a, b) => b.amount - a.amount).slice(0, 5);
  const val = (n) => (hide ? `동전 ${n}개` : `${won(n)}원`);
  const tk = topKinds(st.items);
  return { st, hide, top5, val, tk, total: val(st.total), saved: val(st.saved), title: d.room.name, ym: `${st.y}.${String(st.m + 1).padStart(2, '0')}`,
    caption: `[${d.room.name} ${st.m + 1}월 탕진 영수증 · ${tk.first ? tk.first.kind + ' ' + tk.first.pct + '%' : '탕진 시작'} · 친구 덕분에 아낀 돈 ${val(st.saved)}]` };
}
async function loadFonts(texts) {
  if (!document.fonts) return;
  try { await Promise.all([`800 64px ${SANS}`, `600 36px ${SANS}`, `700 36px ${SANS}`, `400 72px "Black Han Sans"`, `700 96px ${MONO}`, `500 36px ${MONO}`].map((f) => document.fonts.load(f, texts))); await document.fonts.ready; } catch {}
}
function zig(g, x0, x1, y, color) {   // 지그재그 끝: 이빨 모양 세모를 아래로 붙인다
  g.fillStyle = color; g.beginPath();
  for (let x = x0; x < x1; x += 20) { g.moveTo(x, y - 1); g.lineTo(x + 20, y - 1); g.lineTo(x + 10, y + 14); g.closePath(); }
  g.fill();
}
const dash = (g, y, x0 = PX + 50, x1 = PX + PW - 50) => { g.strokeStyle = 'rgba(25,31,40,.35)'; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]); };

export async function drawCard(cv, d) {
  const c = cardData(d); const txt = '탕진영수증 0123456789,.%원동전개커피배달편의점쇼핑술기타탕진왕친구 덕분에 아낀 돈 완료합계' + d.room.name + c.top5.map((i) => i.name).join('') + c.st.king?.[0] + shortLabel();
  await loadFonts(txt);
  cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  // 종이(그림자 → 위 지그재그 → 몸통 → 아래 지그재그)
  g.save(); g.shadowColor = 'rgba(25,31,40,.18)'; g.shadowBlur = 24; g.shadowOffsetY = 6; g.fillStyle = PAPER; g.fillRect(PX, PT, PW, PB - PT); g.restore();
  g.fillStyle = PAPER; g.fillRect(PX, PT, PW, PB - PT);
  zig(g, PX, PX + PW, PT, BG); zig(g, PX, PX + PW, PB, PAPER);
  const C = W / 2; g.textBaseline = 'alphabetic';
  const T = (s, x, y, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
  T('탕진영수증', C, 370, `800 76px ${SANS}`, INK, 'center');
  T(c.title, C, 424, `600 34px ${SANS}`, SUB, 'center');
  T(c.ym, C, 470, `500 30px ${MONO}`, SUB, 'center');
  dash(g, 505);
  c.top5.forEach((it, i) => {
    const y = 570 + i * 64; const nm = Array.from(it.name).length > 9 ? cut(it.name, 9) + '…' : it.name; T(nm, PX + 50, y, `600 36px ${SANS}`, INK);
    const v = c.hide ? `${it.amount}개` : won(it.amount); g.font = `500 36px ${MONO}`; const w = g.measureText(v).width; T(v, PX + PW - 50, y, `500 36px ${MONO}`, INK, 'right');
    g.font = `600 36px ${SANS}`; const nw = g.measureText(nm).width; g.fillStyle = 'rgba(25,31,40,.3)'; for (let x = PX + 50 + nw + 18; x < PX + PW - 50 - w - 18; x += 14) g.fillRect(x, y - 6, 4, 4);
  });
  if (!c.top5.length) T('아직 영수증이 비었어요', C, 600, `600 36px ${SANS}`, SUB, 'center');
  dash(g, 915);
  T('합계', PX + 50, 975, `600 34px ${SANS}`, SUB);
  const tot = c.hide ? `${c.st.total}` : won(c.st.total), unit = c.hide ? '개' : '원';
  g.font = `700 96px ${MONO}`; const tw = g.measureText(tot).width; g.font = `700 52px ${SANS}`; const uw = g.measureText(unit).width;
  const sx = C - (tw + uw + 8) / 2;
  T(tot, sx, 1070, `700 96px ${MONO}`, INK); T(unit, sx + tw + 8, 1070, `700 52px ${SANS}`, INK);
  g.fillStyle = RED; g.fillRect(sx, 1086, tw + uw + 8, 8);
  if (c.tk.first) {
    T(`${c.tk.first.kind} ${c.tk.first.pct}%`, PX + 50, 1210, `800 72px ${SANS}`, INK);
    if (c.tk.rest.length) T(c.tk.rest.map((r) => `${r.kind} ${r.pct}%`).join(' · '), PX + 50, 1262, `500 32px ${SANS}`, SUB);
  }
  T(c.st.king ? `탕진왕 ${c.st.king[0]}` : '탕진왕 아직 없음', PX + 50, 1330, `700 40px ${SANS}`, INK);
  T(`친구 덕분에 아낀 돈 ${c.saved}`, PX + 50, 1384, `700 36px ${SANS}`, INK);
  // 도장: 글자와 테두리를 한 장에 그린 뒤 같은 잉크 빠짐 마스크로 한 번에 깎는다(합성 티 방지)
  const st = document.createElement('canvas'); st.width = 420; st.height = 200; const sg = st.getContext('2d');
  sg.translate(210, 100); sg.strokeStyle = RED; sg.fillStyle = RED; sg.lineWidth = 9; sg.beginPath(); sg.roundRect(-170, -70, 340, 140, 14); sg.stroke();
  sg.lineWidth = 3; sg.beginPath(); sg.roundRect(-154, -54, 308, 108, 8); sg.stroke();
  sg.font = `400 72px "Black Han Sans", ${SANS}`; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('탕진 확정', 0, 4);
  await new Promise((ok) => { const im = new Image(); im.onload = () => { const m = document.createElement('canvas'); m.width = 420; m.height = 200; const mg = m.getContext('2d'); mg.fillStyle = mg.createPattern(im, 'repeat'); mg.fillRect(0, 0, 420, 200); const md = mg.getImageData(0, 0, 420, 200).data, od = sg.getImageData(0, 0, 420, 200); for (let i = 3; i < od.data.length; i += 4) od.data[i] = od.data[i] * md[i] / 255; sg.setTransform(1, 0, 0, 1, 0, 0); sg.putImageData(od, 0, 0); ok(); }; im.onerror = ok; im.src = 'img/ink_mask.png'; });
  g.save(); g.translate(790, 1240); g.rotate(-0.2); g.globalCompositeOperation = 'multiply'; g.drawImage(st, -210, -100); g.restore();
  // 바코드 띠 + 앱 이름 + 주소 + QR
  let x = PX + 50; let sd = d.room.code.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7);
  g.fillStyle = INK; while (x < PX + PW - 50) { sd = (sd * 1103515245 + 12345) & 0x7fffffff; const w = 3 + (sd % 3) * 3; g.fillRect(x, 1420, w, 50); x += w + 3 + ((sd >> 3) % 3) * 3; }
  T('탕진영수증', PX + 50, 1520, `800 40px ${SANS}`, INK);
  const link = inviteLink(d.room.code); T(shortLabel(), PX + 50, 1562, `500 26px ${MONO}`, SUB);
  try { const q = qrcode(0, 'M'); q.addData(link); q.make(); const n = q.getModuleCount(), px = Math.floor(104 / n), off = PX + PW - 50 - px * n; g.fillStyle = INK; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(off + k * px, 1480 + r * px, px, px); } catch {}
  return c;
}

export async function cardRoute() {
  if (!S.code) return go('#/start');
  if (!store.data(S.code)) await store.load(S.code);
  const d = D();
  view().innerHTML = `<section class="screen cardscr"><div class="addtop"><h1>월말 공동 영수증</h1><button class="x" id="x" aria-label="닫기">×</button></div>
    <div class="cardwrap"><canvas id="cardcv"></canvas></div>
    <div class="foot"><button class="big alt" id="cap">문구 복사</button><button class="big" id="save">이미지로 저장</button></div></section>`;
  $('#x').onclick = () => go('#/');
  const cv = $('#cardcv'); const c = await drawCard(cv, d);
  $('#cap').onclick = async () => { const t = `${c.caption}\n${inviteLink(d.room.code)}`; try { await navigator.clipboard.writeText(t); toast('문구와 주소를 복사했어요'); } catch { prompt('복사해서 쓰세요', t); } };
  $('#save').onclick = async () => {
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); if (!blob) return toast('이미지를 만들지 못했어요');
    const file = new File([blob], `탕진영수증_${c.ym}.png`, { type: 'image/png' });
    try { await navigator.clipboard.writeText(inviteLink(d.room.code)); } catch {}
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: c.caption }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); toast('이미지를 저장했어요 · 링크도 복사했어요');
  };
}
