import { F } from './firebase.js';
import * as store from './store.js';
import * as drive from './drive.js';
import { h, toast, toLocalInput, fmt, elapsed } from './util.js';
import { exifDate } from './image.js';

let dirty = false;
export const isDirty = () => dirty;
export const setDirty = v => (dirty = v);

const date = ts => (ts ? ts.toDate() : null);
const ts = s => (s ? F.Timestamp.fromDate(new Date(s)) : null);
const CONDITIONS = ['', '콜라에 담그기 전 (마른 상태)', '콜라에서 꺼내서', '콜라에 담긴 채로', '기타'];

// 명세서에 정해진 내용만 미리 채웁니다. 나머지는 직접 씁니다.
const PLAN = [
  ['researcher', '연구자 이름', '이름이나 별명 (로그인한 사람에게만 보여요)'],
  ['topic', '탐구 주제', '', '콜라에 담근 유치는 시간에 따라 어떻게 변할까?'],
  ['motive', '탐구 동기', '왜 궁금해졌나요? 그때 있었던 일을 떠올려 봐요.'],
  ['question', '탐구 질문', '', '콜라에 담근 유치는 시간에 따라 어떻게 변할까?'],
  ['prediction', '나의 예상', '아이가 말한 그대로 적어요. 고치지 않아요.'],
  ['materials', '준비물', '실제로 사용한 것만 적어요.'],
  ['independent', '독립변인 (바꾸는 것)', '', '콜라에 담근 시간'],
  ['dependent', '종속변인 (살펴보는 것)', '', '유치의 겉모습 (색깔, 표면 등)'],
  ['controlled', '통제변인 (똑같이 하는 것)', '매번 똑같이 한 것은 무엇인가요?'],
  ['conditions', '실험 조건', '콜라 종류, 양, 용기, 놓아둔 곳 등 실제 조건'],
  ['toothInfo', '유치 정보', '어느 치아인지, 언제 어떻게 빠졌는지(저절로 / 치과에서), 담그기 전 보관 방법']
];

const photoList = o => (o.photos || []).filter(p => !p.hidden);
const visible = list => list.filter(o => !o.deleted);

function img(p, cls) {
  const el = h('img', { class: cls, alt: drive.connected() ? '사진 불러오는 중' : '드라이브를 연결하면 사진이 보여요' });
  if (drive.connected()) store.thumbURL(p).then(u => { el.src = u; el.alt = '관찰 사진'; }, e => (el.alt = e.message));
  return el;
}

export function driveBar(after) {
  if (drive.connected()) return null;
  return h('div', { class: 'card notice' }, h('b', {}, '사진을 보거나 올리려면 구글 드라이브를 한 번 더 확인해요'),
    h('button', { class: 'btn', type: 'button', onclick: e => {
      const bar = e.target.parentNode;
      drive.connect().then(() => { bar.remove(); toast(`드라이브 연결: ${drive.account()}`); after?.(); }, err => toast(err.message, true));
    } }, '구글 드라이브 연결'));
}

const badge = d => h('span', { class: 'badge' }, `${d}일차`);

function obsCard(o, project) {
  const photos = photoList(o);
  return h('a', { class: 'card obs' + (o.deleted ? ' gone' : ''), href: '#/obs/' + o.id },
    h('div', { class: 'row' }, badge(o.dayNumber), h('span', { class: 'when' }, fmt(date(o.observedAt)))),
    h('p', { class: 'hint' }, elapsed(date(project?.startAt), date(o.observedAt)) + (o.deleted ? ' · 숨긴 기록' : '')),
    h('div', { class: 'strip' }, photos.slice(0, 3).map(p => img(p))),
    o.childNote && h('blockquote', {}, o.childNote));
}

function home({ project, observations, rerender }) {
  const list = visible(observations);
  const days = [...new Set(list.map(o => o.dayNumber))];
  const latest = [...list].reverse().find(o => photoList(o).length);
  const start = date(project?.startAt);
  const slot = d => {
    const rec = list.filter(o => o.dayNumber === d);
    const n = rec.reduce((s, o) => s + photoList(o).length, 0);
    return h('a', { class: 'slot' + (n ? ' done' : ''), href: n ? '#/obs/' + rec[0].id : (rec.length ? `#/obs/${rec[0].id}` : `#/obs/new?day=${d}`) },
      h('b', {}, `${d}일차`), h('span', {}, rec.length ? `사진 ${n}장 저장됨` : '아직 기록이 없어요 · 등록하기'));
  };
  return h('div', {},
    h('section', { class: 'hero' },
      h('p', { class: 'eyebrow' }, 'PROJECT 001'),
      h('h1', {}, project?.topic || '콜라에 담근 유치는 시간에 따라 어떻게 변할까?'),
      latest
        ? h('figure', {}, img(photoList(latest)[0], 'specimen'), h('figcaption', {}, `가장 최근 사진 · ${latest.dayNumber}일차`))
        : null,
      h('div', { class: 'stats' },
        h('div', {}, h('b', {}, start && Date.now() >= start ? elapsed(start, new Date()).replace(' 지남', '').split(' ')[0] : '–'), h('span', {}, '담근 뒤 지금까지')),
        h('div', {}, h('b', {}, days.length), h('span', {}, '기록한 일차')),
        h('div', {}, h('b', {}, list.reduce((s, o) => s + photoList(o).length, 0)), h('span', {}, '저장한 사진')))),
    list.length > 0 && driveBar(rerender),
    h('a', { class: 'btn big', href: '#/obs/new' }, '📷 오늘의 관찰 기록하기'),
    h('h2', {}, '처음 기록'), h('div', { class: 'slots' }, slot(0), slot(1)),
    !project && h('a', { class: 'card notice', href: '#/plan' }, h('b', {}, '탐구 계획서가 아직 저장되지 않았어요'), h('span', {}, '콜라에 담근 시각을 적어야 지난 시간이 계산돼요 →')),
    list.length > 0 && [h('h2', {}, '최근 관찰'), obsCard(list[list.length - 1], project)]);
}

function field(label, input, hint) {
  return h('label', {}, label, hint && h('small', {}, hint), input);
}
const area = (value, placeholder, rows = 3) => h('textarea', { rows, placeholder, value: value || '' });

async function submit(btn, fn) {
  const text = btn.textContent;
  btn.disabled = true; btn.textContent = '저장 중…';
  try { await fn(); }
  catch (e) {
    console.error(e);
    toast(e.code === 'permission-denied' ? '저장 권한이 없어요. 규칙 설정을 확인해 주세요.' : '저장하지 못했어요: ' + e.message, true);
  }
  btn.disabled = false; btn.textContent = text;
}

function plan(ctx) {
  const { project: p, state, a } = ctx;
  const limits = h('section', { class: 'card limits' }, h('h3', {}, '이 탐구의 한계 (보고서에 꼭 써요)'),
    h('ul', {}, h('li', {}, '유치 1개만 관찰해요.'), h('li', {}, '물에 담근 치아 같은 대조군이 없어요.'), h('li', {}, '눈과 사진으로 본 겉모습만으로는 치아가 녹았는지(탈회) 확정할 수 없어요.')));
  if (a !== 'edit') {
    return h('div', {}, h('h1', {}, '탐구 계획서'),
      !p && h('p', { class: 'card notice' }, '아직 저장 전이에요. 흐린 글씨는 저장되지 않은 초안입니다.'),
      h('dl', { class: 'card' },
        PLAN.map(([k, label, , preset]) => [h('dt', {}, label), h('dd', { class: p?.[k] ? '' : 'empty' }, p?.[k] || (!p && preset) || '아직 안 적었어요')]),
        h('dt', {}, '콜라에 담근 시각'), h('dd', { class: p?.startAt ? '' : 'empty' }, p?.startAt ? fmt(date(p.startAt)) : '아직 안 적었어요'),
        h('dt', {}, '탐구 기간'), h('dd', {}, '2~4주')),
      h('section', { class: 'card' }, h('h3', {}, '콜라 교체 이력'),
        p?.colaHistory?.length ? h('ul', {}, p.colaHistory.map(c => h('li', {}, fmt(date(c.at)) + (c.memo ? ' — ' + c.memo : '')))) : h('p', { class: 'empty' }, '적은 교체 기록이 없어요')),
      limits,
      h('a', { class: 'btn big', href: '#/plan/edit' }, p ? '계획서 고치기' : '계획서 쓰기'),
      p && state.guardian && history(null, d => [d.topic, d.prediction && '예상: ' + d.prediction]));
  }
  const inputs = Object.fromEntries(PLAN.map(([k, , ph, preset]) => [k, area(p ? p[k] : preset, ph, k === 'topic' ? 2 : 3)]));
  const startAt = h('input', { type: 'datetime-local', value: toLocalInput(date(p?.startAt)) });
  const colaAt = h('input', { type: 'datetime-local' });
  const colaMemo = h('input', { type: 'text', placeholder: '예: 새 콜라로 바꿈' });
  // 아이의 예상은 처음 저장한 말을 보존합니다.
  if (p?.prediction && !state.guardian) inputs.prediction.readOnly = true;
  const btn = h('button', { class: 'btn big', type: 'submit' }, '계획서 저장하기');
  return h('form', { oninput: () => setDirty(true), onsubmit: e => {
    e.preventDefault();
    submit(btn, async () => {
      if (colaMemo.value && !colaAt.value) throw new Error('콜라 교체 날짜와 시각도 적어 주세요.');
      const data = Object.fromEntries(PLAN.map(([k]) => [k, inputs[k].value]));
      data.startAt = ts(startAt.value);
      data.colaHistory = [...(p?.colaHistory || []), ...(colaAt.value ? [{ at: ts(colaAt.value), memo: colaMemo.value }] : [])];
      await store.saveProject(data, p?.version || 0);
      setDirty(false); toast('계획서를 저장했어요'); location.hash = '#/plan';
    });
  } }, h('h1', {}, p ? '계획서 고치기' : '계획서 쓰기'),
    h('div', { class: 'card' },
      PLAN.map(([k, label]) => field(label, inputs[k], k === 'prediction' && inputs[k].readOnly ? '처음 말한 예상은 그대로 둬요 (고치려면 보호자 모드)' : null)),
      field('콜라에 처음 담근 날짜와 시각', startAt, '정확히 모르면 비워 두세요')),
    h('div', { class: 'card' }, h('h3', {}, '콜라를 바꿨다면 (추가)'), field('바꾼 시각', colaAt), field('메모', colaMemo)),
    btn, h('a', { class: 'btn ghost', href: '#/plan' }, '취소'));
}

function history(obsId, summary) {
  const box = h('div', {});
  const btn = h('button', { class: 'btn ghost', type: 'button', onclick: async () => {
    btn.disabled = true;
    try {
      const revs = await store.loadRevisions(obsId);
      box.replaceChildren(...(revs.length ? revs.map(r => h('div', { class: 'card rev' },
        h('b', {}, fmt(date(r.savedAt)) + ' 에 고치기 전 내용 (' + r.data.version + '판)'),
        summary(r.data).filter(Boolean).map(t => h('p', {}, t)))) : [h('p', { class: 'hint' }, '고친 적이 없어요')]));
    } catch (e) { toast('이력을 불러오지 못했어요: ' + e.message, true); }
    btn.disabled = false;
  } }, '수정 이력 보기');
  return h('div', {}, btn, box);
}

function journal({ project, observations, state, rerender }) {
  const list = state.guardian ? observations : visible(observations);
  return h('div', {}, h('h1', {}, '관찰 일지'),
    list.length > 0 && driveBar(rerender),
    h('a', { class: 'btn big', href: '#/obs/new' }, '＋ 새 관찰 기록'),
    list.length ? h('div', { class: 'timeline' }, list.map(o => obsCard(o, project)))
      : h('p', { class: 'card empty' }, '아직 저장한 기록이 없어요. 0일차 사진부터 올려 볼까요?'));
}

const summaryObs = d => [`${d.dayNumber}일차 · ${fmt(date(d.observedAt))}`, d.color && '색깔: ' + d.color, d.surface && '표면: ' + d.surface,
  d.bubbles && '기포: ' + d.bubbles, d.solution && '용액: ' + d.solution, d.childNote && '나의 말: ' + d.childNote,
  d.parentNote && '보호자: ' + d.parentNote, `사진 ${photoList(d).length}장`, d.deleted && '(숨긴 상태)'];

function obs(ctx) {
  const { a, b, observations, project, state, query, rerender } = ctx;
  if (a === 'new') return obsForm(ctx, null, query.get('day'));
  const o = observations.find(x => x.id === a);
  if (!o || (o.deleted && !state.guardian)) return h('p', { class: 'card' }, '기록을 찾을 수 없어요.');
  if (b === 'edit' && state.guardian) return obsForm(ctx, o);
  const rows = [['색깔', o.color], ['표면', o.surface], ['기포', o.bubbles], ['콜라(용액) 모습', o.solution], ['사진 찍은 조건', o.condition]];
  return h('div', {},
    h('div', { class: 'row' }, badge(o.dayNumber), h('h1', {}, '관찰 기록')),
    h('p', {}, fmt(date(o.observedAt)), h('br'), h('span', { class: 'hint' }, elapsed(date(project?.startAt), date(o.observedAt)))),
    driveBar(rerender),
    h('div', { class: 'gallery' }, photoList(o).map((p, i) => h('figure', {},
      h('button', { type: 'button', class: 'zoom', 'aria-label': `사진 ${i + 1} 크게 보기`, onclick: () => lightbox(p) }, img(p)),
      h('figcaption', {}, `${i + 1}번 · ` + (p.capturedAt ? fmt(new Date(p.capturedAt)) : '촬영 정보 없음'))))),
    h('section', { class: 'card child' }, h('h3', {}, '나의 말'), o.childNote ? h('blockquote', {}, o.childNote) : h('p', { class: 'empty' }, '적지 않았어요')),
    h('dl', { class: 'card' }, rows.map(([k, v]) => [h('dt', {}, k), h('dd', { class: v ? '' : 'empty' }, v || '적지 않았어요')])),
    o.parentNote && h('section', { class: 'card' }, h('h3', {}, '보호자 추가 기록'), h('p', { class: 'pre' }, o.parentNote)),
    state.guardian ? [
      h('a', { class: 'btn', href: `#/obs/${o.id}/edit` }, '기록 고치기'),
      h('button', { class: 'btn ghost', onclick: e => {
        if (!confirm(o.deleted ? '이 기록을 다시 보이게 할까요?' : '이 기록을 숨길까요?\n사진과 내용은 지워지지 않고, 보호자 모드에서 되살릴 수 있어요.')) return;
        const { id, version, createdAt, updatedAt, lastRevisionId, ...data } = o;
        submit(e.target, async () => { await store.saveObservation(id, { ...data, deleted: !o.deleted }, version); toast('바꿨어요'); rerender(); });
      } }, o.deleted ? '숨긴 기록 되살리기' : '기록 숨기기'),
      history(o.id, summaryObs)
    ] : h('p', { class: 'hint' }, '고치려면 오른쪽 위 "보호자"를 눌러 주세요.'));
}

function lightbox(p) {
  const pic = h('img', { alt: '확대한 관찰 사진' });
  let z = 1;
  const stage = h('div', { class: 'stage' }, pic);
  const set = v => { z = Math.min(6, Math.max(1, v)); pic.style.width = z * 100 + '%'; };
  const d = h('dialog', { class: 'light' },
    h('div', { class: 'tools' },
      h('button', { type: 'button', onclick: () => set(z - 1) }, '작게'),
      h('button', { type: 'button', onclick: () => set(z + 1) }, '크게'),
      h('button', { type: 'button', onclick: () => d.close() }, '닫기')), stage);
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  store.originalURL(p).then(u => (pic.src = u), e => toast('원본을 불러오지 못했어요: ' + e.message, true));
}

function obsForm({ observations, project, state }, o, presetDay) {
  const id = o?.id || store.newObservationId();
  const start = date(project?.startAt);
  const day = h('input', { type: 'number', min: 0, max: 60, step: 1, required: true, inputmode: 'numeric', value: o ? o.dayNumber : (presetDay ?? '') });
  const when = h('input', { type: 'datetime-local', required: true, value: o ? toLocalInput(date(o.observedAt)) : '' });
  const whenHint = h('small', {}, '사진에 촬영 시각이 있으면 자동으로 넣어 드려요. 확인해 주세요.');
  const picked = []; // {file, capturedAt, url, done}
  const previews = h('div', { class: 'strip pick' });
  const draw = () => previews.replaceChildren(...picked.map((x, i) => h('figure', {},
    h('img', { src: x.url, alt: '고른 사진' }),
    h('button', { type: 'button', 'aria-label': '이 사진 빼기', onclick: () => { picked.splice(i, 1); draw(); } }, '빼기'))));
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, onchange: async () => {
    for (const f of [...file.files]) {
      if (picked.some(x => x.file.name === f.name && x.file.size === f.size)) continue;
      picked.push({ file: f, capturedAt: await exifDate(f), url: URL.createObjectURL(f) });
    }
    file.value = ''; setDirty(true); draw();
    const first = picked.find(x => x.capturedAt)?.capturedAt;
    if (first && !when.value) { when.value = toLocalInput(first); whenHint.textContent = '사진의 촬영 시각을 넣었어요. 맞는지 확인해 주세요.'; suggestDay(); }
    else if (!when.value) whenHint.textContent = '이 사진에는 촬영 시각이 없어요. 갤러리의 사진 정보를 보고 직접 적어 주세요.';
  } });
  function suggestDay() {
    if (day.value !== '' || !start || !when.value) return;
    const mid = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const n = Math.round((mid(new Date(when.value)) - mid(start)) / 864e5);
    if (n >= 0) day.value = n;
  }
  when.addEventListener('change', suggestDay);
  const color = area(o?.color, '어떤 색이 보이나요? 어느 부분이 그런가요?', 2);
  const surface = area(o?.surface, '매끈한가요, 거친가요? 무엇이 보이나요?', 2);
  const bubbles = area(o?.bubbles, '기포가 있었나요? 어디에 있었나요?', 2);
  const solution = area(o?.solution, '콜라는 어떻게 보이나요?', 2);
  const condition = h('select', { value: o?.condition || '' }, CONDITIONS.map(c => h('option', { value: c }, c || '고르기')));
  const child = area(o?.childNote, '아이가 말한 그대로 적어요', 3);
  const parent = area(o?.parentNote, '보호자가 따로 남길 내용', 3);
  const keep = o ? photoList(o).map(p => ({ p, box: h('input', { type: 'checkbox' }), pic: img(p, 'mini') })) : [];
  const bar = driveBar(() => keep.forEach(k => { const n = img(k.p, 'mini'); k.pic.replaceWith(n); k.pic = n; }));
  const status = h('p', { class: 'hint', role: 'status' });
  const btn = h('button', { class: 'btn big', type: 'submit' }, '저장하기');
  return h('form', { oninput: () => setDirty(true), onsubmit: e => {
    e.preventDefault();
    const hide = new Set(keep.filter(k => k.box.checked).map(k => k.p.id));
    const count = picked.length + keep.length - hide.size;
    if (!count && !confirm('사진 없이 저장할까요?')) return;
    if (!o && observations.some(x => !x.deleted && x.dayNumber === +day.value) && !confirm(`${day.value}일차 기록이 이미 있어요. 하나 더 만들까요?`)) return;
    if (hide.size && !confirm(`사진 ${hide.size}장을 이 기록에서 숨길까요? 원본은 지워지지 않아요.`)) return;
    // 팝업은 버튼을 누른 순간에만 열리므로 여기에서 먼저 연결합니다.
    const ready = picked.some(x => !x.done) && !drive.connected() ? drive.connect() : Promise.resolve();
    submit(btn, async () => {
      await ready;
      bar?.remove();
      for (let i = 0; i < picked.length; i++) {
        const x = picked[i];
        // 다시 저장할 때 이미 올라간 사진은 또 올리지 않습니다.
        x.done ||= await store.uploadPhoto(id, x.file, x.capturedAt, m => (status.textContent = `${i + 1}/${picked.length} ${m}…`));
      }
      status.textContent = '기록을 저장하는 중…';
      await store.saveObservation(id, {
        dayNumber: +day.value, observedAt: ts(when.value), condition: condition.value,
        color: color.value, surface: surface.value, bubbles: bubbles.value, solution: solution.value,
        childNote: child.value, parentNote: parent.value, deleted: o?.deleted || false,
        photos: [...(o?.photos || []).map(p => hide.has(p.id) ? { ...p, hidden: true } : p), ...picked.map(x => x.done)]
      }, o?.version || 0);
      picked.forEach(x => URL.revokeObjectURL(x.url));
      setDirty(false); toast('저장했어요'); location.hash = '#/obs/' + id;
    }).then(() => (status.textContent = ''));
  } }, h('h1', {}, o ? '기록 고치기' : '새 관찰 기록'),
    bar,
    h('div', { class: 'card' }, h('h3', {}, '1. 사진'),
      keep.map((k, i) => h('div', { class: 'row keep' }, k.pic, h('label', { class: 'check' }, k.box, `${i + 1}번 사진 숨기기`))),
      h('label', { class: 'btn ghost filebtn' }, '📷 사진 고르기 / 찍기', file), previews),
    h('div', { class: 'card' }, h('h3', {}, '2. 언제'), field('며칠째 (담근 날 사진 전이면 0)', day), h('label', {}, '관찰한 날짜와 시각', whenHint, when), field('사진 찍은 조건', condition)),
    h('div', { class: 'card child' }, h('h3', {}, '3. 나의 관찰'), h('p', { class: 'hint' }, '눈으로 본 것만 적어요. 모르면 비워 둬도 괜찮아요.'),
      field('색깔', color), field('표면', surface), field('기포', bubbles), field('콜라(용액) 모습', solution), field('나의 한 줄 소감', child)),
    h('div', { class: 'card' }, h('h3', {}, '4. 보호자 추가 기록'), field('메모', parent)),
    status, btn, h('a', { class: 'btn ghost', href: o ? '#/obs/' + o.id : '#/journal' }, '취소'));
}

function guardian(ctx) {
  if (!ctx.state.guardian) return home(ctx);
  const results = h('ul', { class: 'checks' });
  return h('div', {}, h('h1', {}, '보호자 관리'),
    h('section', { class: 'card' }, h('h3', {}, 'Firebase 연결 점검'),
      h('p', { class: 'hint' }, '데이터베이스와 드라이브에 작은 점검 자료를 만들어 확인합니다. 먼저 드라이브를 연결해 주세요.'),
      h('button', { class: 'btn', onclick: e => { results.replaceChildren(); submit(e.target, () => store.selfCheck((ok, m) => results.append(h('li', { class: ok ? 'ok' : 'no' }, (ok ? '✔ ' : '✖ ') + m)))); } }, '점검 시작'),
      results),
    h('section', { class: 'card' }, h('h3', {}, '사진 저장 드라이브'),
      h('p', {}, drive.connected() ? drive.account() : '연결되어 있지 않아요'),
      h('button', { class: 'btn ghost', onclick: () => drive.connect(true).then(() => { store.clearCache(); ctx.rerender(); }, e => toast(e.message, true)) }, '구글 계정 골라 연결'),
      h('p', { class: 'hint' }, '사진은 항상 같은 구글 계정에 저장해 주세요. 드라이브에서 직접 지우거나 공유를 켜지 마세요.')),
    h('section', { class: 'card' }, h('h3', {}, '이 기기 연결'), h('p', {}, ctx.state.user.email),
      h('button', { class: 'btn ghost', onclick: () => confirm('이 기기의 연결을 해제할까요? 저장한 기록은 지워지지 않아요.') && ctx.signOut() }, '이 기기 연결 해제')),
    h('p', { class: 'hint' }, '보호자 모드는 실수를 막는 화면 구분입니다. 자료 보안은 구글 계정과 Firebase 규칙이 담당합니다.'));
}

// 비교 화면에서 고른 기록·사진을 기억합니다(저장하지 않는 화면 상태).
const pick = [{}, {}];

function compare({ project, observations, rerender }) {
  const list = visible(observations).filter(o => photoList(o).length);
  const head = h('h1', {}, '사진 비교');
  if (!list.length) return h('div', {}, head, h('p', { class: 'card empty' }, '비교할 사진이 아직 없어요.'),
    h('a', { class: 'btn big', href: '#/obs/new' }, '📷 관찰 기록하기'));
  const start = date(project?.startAt);
  // 좁은 선택 칸에서 잘리지 않게 짧게 씁니다. 같은 일차가 여러 개면 시각으로 구분합니다.
  const title = o => {
    const d = date(o.observedAt);
    const same = list.filter(x => x.dayNumber === o.dayNumber).length > 1;
    return `${o.dayNumber}일차 · ` + (same ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getMonth() + 1}/${d.getDate()}`);
  };
  const rec = i => list.find(o => o.id === pick[i].id) || list[i ? list.length - 1 : 0];
  const cols = h('div', { class: 'compare' });
  const notes = h('div', {});
  let shown = false;

  function column(i) {
    const o = rec(i), photos = photoList(o);
    const p = photos.find(x => x.id === pick[i].photo) || photos[0];
    const select = h('select', { 'aria-label': i ? '나중 기록' : '처음 기록', onchange: () => { pick[i] = { id: select.value }; shown = false; draw(); } },
      list.map(x => h('option', { value: x.id }, title(x))));
    select.value = o.id;
    return h('section', {},
      h('p', { class: 'side' }, i ? '나중' : '처음'), select,
      h('button', { type: 'button', class: 'zoom', 'aria-label': `${o.dayNumber}일차 사진 크게 보기`, onclick: () => lightbox(p) }, img(p, 'big')),
      photos.length > 1 && h('div', { class: 'choose' }, photos.map((x, n) => h('button', { type: 'button', class: x === p ? 'on' : '', 'aria-label': `${n + 1}번 사진`,
        onclick: () => { pick[i] = { id: o.id, photo: x.id }; draw(); } }, img(x)))),
      h('p', { class: 'hint' }, fmt(date(o.observedAt)), h('br'), elapsed(start, date(o.observedAt))));
  }

  function draw() {
    cols.replaceChildren(column(0), column(1));
    const rows = [['색깔', 'color'], ['표면', 'surface'], ['기포', 'bubbles'], ['콜라 모습', 'solution'], ['찍은 조건', 'condition'], ['나의 말', 'childNote']];
    notes.replaceChildren(shown
      ? h('section', { class: 'card' }, h('h3', {}, '그때 적어 둔 기록'),
          rows.map(([label, k]) => [rec(0), rec(1)].some(o => o[k]) && h('div', { class: 'pair' }, h('b', {}, label),
            [rec(0), rec(1)].map(o => h('p', { class: o[k] ? 'pre' : 'empty' }, o[k] || '적지 않았어요')))))
      : h('button', { class: 'btn', type: 'button', onclick: () => { shown = true; draw(); } }, '그때 적은 말 보기'));
  }
  draw();
  return h('div', {}, head, driveBar(rerender),
    h('section', { class: 'card child' }, h('h3', {}, '먼저 눈으로 찾아봐요'), h('p', {}, '두 사진에서 달라 보이는 곳은 어디일까요? 찾았으면 손가락으로 가리키며 말해 봐요.')),
    cols, notes,
    h('p', { class: 'hint' }, '빛, 거리, 각도가 다르면 색과 크기가 다르게 보일 수 있어요. 사진을 누르면 크게 볼 수 있어요.'));
}

export const views = { home, plan, journal, compare, obs, guardian };
