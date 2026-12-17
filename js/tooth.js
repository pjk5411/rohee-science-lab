// 유치 송곳니 단면 그림(SVG). 색과 상태 변화는 css/style.css 의 .tooth 규칙이 정합니다.
// 화면(#/science)과 전람회 포스터(#/poster)가 같은 그림을 함께 씁니다.
const NS = 'http://www.w3.org/2000/svg';

function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

// 같은 유치의 맨 바깥 윤곽입니다. 치관(머리)은 뾰족하고, 치근(뿌리)은 아래로 가늘어집니다.
const OUTLINE = {
  crown: 'M66,128 C62,84 76,52 104,42 C132,52 146,84 142,128 Z',
  crownInner: 'M76,126 C73,88 85,62 104,54 C123,62 135,88 132,126 Z',
  root: 'M66,128 C68,184 88,228 104,258 C120,228 140,184 142,128 Z',
  rootInner: 'M76,128 C78,180 94,222 104,248 C114,222 130,180 132,128 Z',
  pulp: 'M104,96 C111,102 111,118 108,136 C104.5,164 103.5,196 104,238 C102.5,196 101.5,164 98,136 C95,118 95,102 104,96 Z'
};

// 상아질 세관(작은 구멍)이 많은 뿌리 부분을 점으로 보여 줍니다.
const PORES = [
  [73, 146], [82, 158], [91, 174], [99, 196], [110, 164], [119, 184], [128, 156],
  [112, 212], [96, 222], [124, 214], [86, 204], [133, 194], [78, 178], [104, 232]
];

const layer = (cls, d, name) => s('path', { class: `part ${cls}`, d, 'data-layer': name });

export function toothSVG() {
  const svg = s('svg', {
    class: 'tooth', viewBox: '0 0 240 276', role: 'img',
    'aria-label': '유치 송곳니 단면 그림. 치아 머리 겉은 법랑질, 치아 뿌리 겉은 시멘트질, 그 안쪽은 상아질, 가운데는 치수(신경)입니다.'
  },
    // 잇몸은 치아 뒤에 그려서 양옆으로만 보이게 합니다.
    s('rect', { class: 'gum', x: 40, y: 124, width: 128, height: 28, rx: 10 }),
    layer('cementum', OUTLINE.root, 'cementum'),
    layer('dentin-root', OUTLINE.rootInner, 'dentin'),
    layer('enamel', OUTLINE.crown, 'enamel'),
    layer('dentin-crown', OUTLINE.crownInner, 'dentin'),
    layer('pulp', OUTLINE.pulp, 'pulp'),
    s('ellipse', { class: 'glint', cx: 88, cy: 78, rx: 7, ry: 16, transform: 'rotate(-18 88 78)' }),
    s('g', { class: 'pores part', 'data-layer': 'cementum' },
      PORES.map(([cx, cy]) => s('circle', { cx, cy, r: 1.7 }))),
    // 안내선과 이름표
    s('g', { class: 'labels', 'aria-hidden': 'true' },
      s('path', { class: 'lead', d: 'M54,62 L66,68' }), s('text', { class: 'lb2', x: 52, y: 66, 'text-anchor': 'end' }, '치아 머리'),
      s('path', { class: 'lead', d: 'M42,116 L48,127' }), s('text', { class: 'lb2', x: 40, y: 114, 'text-anchor': 'end' }, '잇몸'),
      s('path', { class: 'lead', d: 'M54,204 L76,196' }), s('text', { class: 'lb2', x: 52, y: 204, 'text-anchor': 'end' }, '치아 뿌리'),
      s('path', { class: 'lead', d: 'M168,60 L141,70' }), s('text', { class: 'lb', x: 170, y: 63 }, '법랑질'),
      s('path', { class: 'lead', d: 'M168,96 L118,102' }), s('text', { class: 'lb', x: 170, y: 99 }, '상아질'),
      s('path', { class: 'lead', d: 'M168,174 L136,184' }), s('text', { class: 'lb', x: 170, y: 177 }, '시멘트질'),
      s('path', { class: 'lead', d: 'M168,212 L108,206' }), s('text', { class: 'lb', x: 170, y: 215 }, '치수 (신경)'),
      s('text', { class: 'lb2 cola-only', x: 10, y: 246 }, '콜라 색소·산이'),
      s('text', { class: 'lb2 cola-only', x: 10, y: 260 }, '뿌리로 스며들어요')));
  // 화면에서는 손가락으로 층을 눌러 설명을 볼 수 있습니다.
  svg.addEventListener('click', e => {
    const part = e.target.closest?.('[data-layer]');
    if (!part) return;
    svg.dispatchEvent(new CustomEvent('tooth:pick', { bubbles: true, detail: part.dataset.layer }));
  });
  return svg;
}
