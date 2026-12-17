import { configured, initFirebase, A, auth } from './firebase.js';
import * as store from './store.js';
import * as drive from './drive.js';
import { h, toast } from './util.js';
import { views, setDirty, isDirty } from './views.js';

const view = document.getElementById('view');
const top_ = document.getElementById('top');
const tabs = document.getElementById('tabs');

export const state = { guardian: false, user: null };

function header() {
  top_.replaceChildren(
    h('a', { href: '#/home', class: 'brand' }, h('small', {}, 'SCIENCE LAB'), h('b', { id: 'brandName' }, '어린이 과학 연구 일지')),
    state.user && h('button', {
      class: 'mode' + (state.guardian ? ' on' : ''), type: 'button',
      onclick: () => {
        if (isDirty() && !confirm('저장하지 않은 내용이 있어요. 버릴까요?')) return;
        setDirty(false);
        if (!state.guardian && !confirm('보호자 모드를 켤까요?\n(기록 고치기·숨기기 버튼이 나타납니다)')) return;
        state.guardian = !state.guardian;
        header(); render();
      }
    }, state.guardian ? '보호자 모드 켜짐' : '보호자'));
}

function nav(route) {
  const items = [['home', '연구실', '🔬'], ['plan', '계획서', '🧭'], ['journal', '관찰 일지', '📓']];
  if (state.guardian) items.push(['guardian', '보호자', '🔑']);
  tabs.hidden = false;
  tabs.replaceChildren(...items.map(([r, label, icon]) =>
    h('a', { href: '#/' + r, class: route === r || (r === 'journal' && route === 'obs') ? 'on' : '' }, h('i', { 'aria-hidden': 'true' }, icon), label)));
}

let seq = 0, lastHash = '';
async function render() {
  const my = ++seq;
  lastHash = location.hash;
  const [route = 'home', a, b] = location.hash.replace(/^#\//, '').split('?')[0].split('/').filter(Boolean);
  const query = new URLSearchParams(location.hash.split('?')[1] || '');
  nav(route);
  view.replaceChildren(h('p', { class: 'loading' }, '기록을 불러오는 중…'));
  try {
    const [project, observations] = await Promise.all([store.loadProject(), store.loadObservations()]);
    if (my !== seq) return;
    // 이름은 코드에 넣지 않고, 로그인 뒤 저장된 계획서에서 읽습니다.
    document.getElementById('brandName').textContent = project?.researcher ? `${project.researcher}의 과학 연구 일지` : '어린이 과학 연구 일지';
    const fn = views[route] || views.home;
    const el = fn({ project, observations, state, a, b, query, rerender: render, signOut: () => A.signOut(auth) });
    view.replaceChildren(el);
    scrollTo(0, 0);
  } catch (e) {
    if (my !== seq) return;
    console.error(e);
    if (e.code === 'permission-denied') return denied();
    view.replaceChildren(h('section', { class: 'card' }, h('h2', {}, '기록을 불러오지 못했어요'),
      h('p', {}, e.message), h('button', { class: 'btn', onclick: render }, '다시 시도')));
  }
}

function denied() {
  tabs.hidden = true;
  const id = state.user.uid;
  view.replaceChildren(h('section', { class: 'card' },
    h('h2', {}, '아직 열람 권한이 없어요'),
    h('p', {}, '아래 사용자 UID를 firestore.rules 의 YOUR_UID 자리에 넣고 게시하세요.'),
    h('code', { class: 'uid' }, id),
    h('button', { class: 'btn', onclick: () => navigator.clipboard.writeText(id).then(() => toast('UID를 복사했어요'), () => toast('길게 눌러 복사해 주세요', true)) }, 'UID 복사'),
    h('button', { class: 'btn ghost', onclick: render }, '다시 확인'),
    h('button', { class: 'btn ghost', onclick: () => A.signOut(auth) }, '로그아웃')));
}

function login() {
  tabs.hidden = true;
  const email = h('input', { type: 'email', autocomplete: 'username', required: true });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', required: true });
  const btn = h('button', { class: 'btn', type: 'submit' }, '연구실 들어가기');
  view.replaceChildren(h('form', { class: 'card', onsubmit: async e => {
    e.preventDefault(); btn.disabled = true;
    try { await A.signInWithEmailAndPassword(auth, email.value.trim(), pw.value); }
    catch (err) { toast('로그인하지 못했어요. 이메일·비밀번호를 확인해 주세요. (' + (err.code || '') + ')', true); btn.disabled = false; }
  } }, h('h2', {}, '보호자 로그인'), h('p', { class: 'hint' }, 'Firebase 콘솔에서 만든 계정으로 들어갑니다. 이 기기에서는 로그인이 유지됩니다.'),
    h('label', {}, '이메일', email), h('label', {}, '비밀번호', pw), btn));
}

function setupGuide() {
  view.replaceChildren(h('section', { class: 'card' },
    h('h2', {}, 'Firebase 설정이 필요해요'),
    h('p', {}, '설정 전에는 아무것도 저장되지 않아서 기록 화면을 열지 않습니다.'),
    h('ol', {}, ['Firebase 프로젝트 만들기 (무료 Spark 요금제 그대로)', 'Authentication에서 이메일/비밀번호를 켜고 보호자 계정 1개 만들기',
      'Firestore 만들기, Google Drive API 켜고 OAuth 클라이언트 ID 만들기', 'js/firebase-config.js 에 웹 앱 설정값 넣기', 'firestore.rules 에 UID를 넣고 게시하기'].map(t => h('li', {}, t))),
    h('p', { class: 'hint' }, '자세한 순서는 README.md 에 있습니다.')));
}

addEventListener('hashchange', () => {
  if (location.hash === lastHash) return;
  if (isDirty() && !confirm('저장하지 않은 내용이 있어요. 이 화면을 나갈까요?')) { location.hash = lastHash; return; }
  setDirty(false);
  if (state.user) render();
});
addEventListener('beforeunload', e => { if (isDirty()) e.preventDefault(); });

header();
if (!configured) setupGuide();
else Promise.all([initFirebase(), drive.loadDrive()]).then(() => {
  A.onAuthStateChanged(auth, user => {
    state.user = user; state.guardian = false; setDirty(false); store.clearCache();
    if (!user) drive.disconnect();
    header();
    if (user) render(); else { seq++; login(); }
  });
}).catch(e => {
  console.error(e);
  view.replaceChildren(h('section', { class: 'card' }, h('h2', {}, '연결하지 못했어요'), h('p', {}, '인터넷 연결을 확인하고 새로고침해 주세요.'), h('p', { class: 'hint' }, e.message)));
});
