import { config } from './config.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const won = (n) => Number(n).toLocaleString('ko-KR');
export const appBase = () => (config.APP_URL || (location.origin + location.pathname)).replace(/\/$/, '') + '/';
export const inviteLink = (code, item) => `${appBase()}#/r/${code}${item ? '?item=' + item : ''}`;
export const shortLabel = () => config.APP_LABEL || location.host || '탕진영수증';
const NICKS = ['라떼', '아아', '붕어빵', '마라탕', '삼김', '떡볶이', '핫도그', '크루아상', '츄러스', '와플'];
export const autoNick = () => '익명 ' + NICKS[Math.floor(Math.random() * NICKS.length)];
export const pad = (n) => String(n).padStart(2, '0');
export const dkey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const todayKey = () => dkey(Date.now());
export const dlabel = (t) => { const d = new Date(t); return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${'일월화수목금토'[d.getDay()]}`; };
export const ago = (t) => { const m = Math.round((Date.now() - new Date(t)) / 60000); if (m < 1) return '방금'; if (m < 60) return m + '분 전'; const h = Math.round(m / 60); if (h < 24) return h + '시간 전'; return Math.round(h / 24) + '일 전'; };

let tt; export function toast(msg, ms = 2000) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }
let bt; export function banner(msg) { const b = $('#banner'); b.textContent = msg; b.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('on'), 1500); }

// 손맛: 안드로이드는 짧은 진동, 아이폰은 Safari의 스위치 입력 햅틱 꼼수를 시도한다(되는지는 실제 폰에서 확인 전).
export function haptic(pattern = [12, 40, 12]) {
  try { if (navigator.vibrate) { navigator.vibrate(pattern); return; } } catch {}
  try { const l = $('#haptic'); l && l.click(); } catch {}
}
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function sheet(html, onMount) {
  const root = $('#sheet-root'); root.innerHTML = `<div class="scrim"></div><div class="sheet"><div class="grab"></div>${html}</div>`;
  const close = () => { root.innerHTML = ''; };
  $('.scrim', root).onclick = close;
  onMount && onMount($('.sheet', root), close);
  return close;
}
export const closeSheet = () => { $('#sheet-root').innerHTML = ''; };

// 사진을 폰 안에서 줄인다(긴 변 max, JPEG q). 파일 → dataURL
export function shrink(file, max = 1080, q = 0.8) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('사진을 열 수 없어요')); };
    im.src = url;
  });
}
export function pickFile(accept = 'image/*', capture) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.setAttribute('capture', capture);
    i.onchange = () => res(i.files[0] || null); i.click();
  });
}
// 감열지 느낌의 가짜 사진(시연용): 색 바탕 + 큰 글자 한 자
export function fakePhoto(label, hue) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="hsl(${hue} 32% 80%)"/><circle cx="118" cy="40" r="46" fill="hsl(${hue} 36% 70%)"/><text x="80" y="104" font-size="64" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="hsl(${hue} 30% 28%)">${esc(label)}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// 글자 n개로 자르기. slice는 이모지를 반쪽으로 잘라(\ud83d) 화면에 ?가 뜨고 저장이 거절될 수 있어 글자 단위로 자른다.
export const cut = (s, n) => Array.from(String(s ?? '')).slice(0, n).join('');
