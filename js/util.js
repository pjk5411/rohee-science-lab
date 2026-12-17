// 사용자가 쓴 글은 항상 텍스트로만 넣습니다(HTML로 해석하지 않음).
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  if (tag === 'select' && props && props.value !== undefined) el.value = props.value;
  return el;
}

export function toast(msg, bad) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => (t.className = ''), bad ? 7000 : 3000);
}

export const uid4 = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
export const toLocalInput = d => d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` : '';
export const fmt = d => d ? d.toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '시각 미입력';

export function elapsed(start, at) {
  if (!start) return '담근 시각을 아직 안 적었어요';
  let m = Math.round((at - start) / 60000);
  if (m < 0) return '콜라에 담그기 전';
  const d = Math.floor(m / 1440); m %= 1440;
  const hr = Math.floor(m / 60); m %= 60;
  if (!d && !hr && !m) return '담근 직후';
  return [d && `${d}일`, hr && `${hr}시간`, m && `${m}분`].filter(Boolean).join(' ') + ' 지남';
}
