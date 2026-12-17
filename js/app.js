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
  top_.replaceChildren(...[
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
    }, state.guardian ? '보호자 모드 켜짐' : '보호자')].filter(Boolean));
}

function nav(route) {
  // 390px 폰에서도 한 줄에 들어가도록 짧은 이름을 씁니다(아이콘과 함께 읽힙니다).
  const items = [['home', '연구실', '🔬'], ['plan', '계획서', '🧭'], ['journal', '일지', '📓'], ['compare', '비교', '🔍'], ['science', '원리', '🦷']];
  if (state.guardian) items.push(['guardian', '보호자', '🔑']);
  tabs.hidden = false;
  tabs.replaceChildren(...items.map(([r, label, icon]) =>
    h('a', { href: '#/' + r, class: route === r || (r === 'journal' && route === 'obs') ? 'on' : '' }, h('i', { 'aria-hidden': 'true' }, icon), label)));
}

let seq = 0, lastHash = '';
async function render() {
  if (!state.user) return welcome();
  const my = ++seq;
  lastHash = location.hash;
  const [route = 'home', a, b] = location.hash.replace(/^#\//, '').split('?')[0].split('/').filter(Boolean);
  const query = new URLSearchParams(location.hash.split('?')[1] || '');
  document.body.classList.toggle('wide', route === 'poster');
  nav(route);
  view.replaceChildren(h('p', { class: 'loading' }, '기록을 불러오는 중…'));
  try {
    const [project, observations] = await Promise.all([store.loadProject(), store.loadObservations()]);
    if (my !== seq) return;
    // 이름은 코드에 넣지 않고, 로그인 뒤 저장된 계획서에서 읽습니다.
    document.getElementById('brandName').textContent = project?.researcher ? `${project.researcher}의 과학 연구 일지` : '어린이 과학 연구 일지';
    const fn = views[route] || views.home;
    const el = fn({ project, observations, state, a, b, query, rerender: render, signOut: () => { drive.disconnect(); return A.signOut(auth); } });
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
  document.body.classList.remove('wide');
  tabs.hidden = true;
  const id = state.user.uid;
  view.replaceChildren(h('section', { class: 'card' },
    h('h2', {}, '아직 열람 권한이 없어요'),
    h('p', {}, '가족 계정이 맞다면, 아래 사용자 UID를 firestore.rules 의 YOUR_UID 자리에 넣고 게시하세요.'),
    h('code', { class: 'uid' }, id),
    h('button', { class: 'btn', onclick: () => navigator.clipboard.writeText(id).then(() => toast('UID를 복사했어요'), () => toast('길게 눌러 복사해 주세요', true)) }, 'UID 복사'),
    h('button', { class: 'btn ghost', onclick: render }, '다시 확인'),
    h('button', { class: 'btn ghost', onclick: () => { drive.disconnect(); A.signOut(auth); } }, '다른 계정으로 연결')));
}

// 처음 한 번(또는 연결을 해제한 뒤)만 보이는 홈. 별도 아이디·비밀번호는 없습니다.
function welcome() {
  document.body.classList.remove('wide');
  tabs.hidden = true;
  view.replaceChildren(h('div', {},
    h('section', { class: 'hero' }, h('p', { class: 'eyebrow' }, 'PROJECT 001'), h('h1', {}, '콜라에 담근 유치는 시간에 따라 어떻게 변할까?')),
    h('section', { class: 'card' }, h('h2', {}, '우리 가족 연구 기록 연결'),
      h('p', {}, '이 기기에서 처음 한 번만 누르면 됩니다. 기록과 사진은 가족 계정만 볼 수 있어요.'),
      h('button', { class: 'btn big', onclick: () => drive.connect(true).catch(e => toast(e.message, true)) }, '구글 계정으로 연결'))));
}

function setupGuide() {
  view.replaceChildren(h('section', { class: 'card' },
    h('h2', {}, 'Firebase 설정이 필요해요'),
    h('p', {}, '설정 전에는 아무것도 저장되지 않아서 기록 화면을 열지 않습니다.'),
    h('ol', {}, ['Firebase 프로젝트 만들기 (무료 Spark 요금제 그대로)', 'Authentication에서 Google 로그인 제공자 켜기',
      'Firestore 만들기, Google Drive API 켜고 OAuth 클라이언트 ID 만들기', 'js/firebase-config.js 에 웹 앱 설정값 넣기', 'firestore.rules 에 UID를 넣고 게시하기'].map(t => h('li', {}, t))),
    h('p', { class: 'hint' }, '자세한 순서는 README.md 에 있습니다.')));
}

addEventListener('hashchange', () => {
  if (location.hash === lastHash) return;
  if (isDirty() && !confirm('저장하지 않은 내용이 있어요. 이 화면을 나갈까요?')) { location.hash = lastHash; return; }
  setDirty(false);
  render();
});
addEventListener('beforeunload', e => { if (isDirty()) e.preventDefault(); });

header();
if (!configured) setupGuide();
else Promise.all([initFirebase(), drive.loadDrive()]).then(() => {
  drive.setSignIn(async token => {
    if (auth.currentUser?.email === drive.account()) return;
    await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(null, token));
  });
  A.onAuthStateChanged(auth, user => {
    // 로그아웃됐거나 계정이 다르면 저장해 둔 드라이브 토큰과 화면의 사진을 버립니다.
    if (!user || (drive.account() && drive.account() !== user.email)) drive.disconnect();
    document.querySelectorAll('dialog').forEach(d => d.remove());
    state.user = user; state.guardian = false; setDirty(false); store.clearCache();
    header();
    seq++; render();
  });
}).catch(e => {
  console.error(e);
  view.replaceChildren(h('section', { class: 'card' }, h('h2', {}, '연결하지 못했어요'), h('p', {}, '인터넷 연결을 확인하고 새로고침해 주세요.'), h('p', { class: 'hint' }, e.message)));
});
