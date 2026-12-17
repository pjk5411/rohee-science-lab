// 사진 원본과 미리보기는 연결한 구글 드라이브에 저장합니다.
// drive.file 권한: 이 앱이 만든 파일만 다룹니다.
// 접속 토큰(약 1시간)은 다시 열 때 재사용하려고 이 기기에만 두고, 만료·해제 때 지웁니다.
import { googleClientId } from './firebase-config.js';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
// openid·email 은 같은 인증 1번으로 Firestore 접근(가족 계정 확인)까지 하기 위한 것입니다.
const SCOPE = 'openid email profile ' + DRIVE_SCOPE;
const KEY = 'sciencelab.drive';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = 'SCIENCE LAB 관찰사진';

let client, token = '', expires = 0, folderId = '', email = '', pending, onToken;
try { ({ token, expires, email } = JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* 저장소를 못 쓰면 다시 연결합니다 */ }
export const setSignIn = fn => (onToken = fn);
export const connected = () => !!token && Date.now() < expires - 60000;
export const account = () => email;

export function loadDrive() {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => {
      client = google.accounts.oauth2.initTokenClient({
        client_id: googleClientId, scope: SCOPE,
        callback: r => {
          if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE_SCOPE)) return pending?.no(new Error('드라이브 권한을 허용하지 않았어요'));
          token = r.access_token; expires = Date.now() + r.expires_in * 1000; folderId = '';
          pending?.ok();
        },
        error_callback: () => pending?.no(new Error('구글 연결 창이 닫혔거나 차단됐어요'))
      });
      ok();
    };
    s.onerror = () => no(new Error('구글 연결 도구를 불러오지 못했어요'));
    document.head.append(s);
  });
}

// 반드시 버튼을 누른 순간에 불러야 팝업이 열립니다.
export async function connect(choose) {
  if (!client) throw new Error('잠시 뒤 다시 눌러 주세요');
  await new Promise((ok, no) => {
    pending = { ok, no };
    client.requestAccessToken(choose ? { prompt: 'select_account' } : { prompt: '', ...(email ? { login_hint: email } : {}) });
  });
  const r = await call(`${API}/about?fields=user(emailAddress)`);
  email = (await r.json()).user?.emailAddress || '';
  try { await onToken?.(token); } catch (e) { disconnect(); throw e; }
  try { localStorage.setItem(KEY, JSON.stringify({ token, expires, email })); } catch { /* 이번 실행에서만 유지 */ }
}

export function disconnect() {
  token = ''; expires = 0; folderId = ''; email = '';
  try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
}
// 토큰만 버립니다(계정 힌트는 남겨 다시 연결을 쉽게).
function expire() {
  token = ''; expires = 0;
  try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
}

async function call(url, opt = {}) {
  if (!connected()) throw new Error('구글 드라이브를 먼저 연결해 주세요');
  const r = await fetch(url, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + token } });
  if (r.status === 401) { expire(); throw new Error('드라이브 연결이 만료됐어요. 다시 연결해 주세요'); }
  if (r.status === 404) throw new Error('파일이 없어요. 사진을 저장한 구글 계정인지 확인해 주세요');
  if (!r.ok) {
    const msg = (await r.json().catch(() => null))?.error?.message;
    throw new Error(`드라이브 오류 ${r.status}${msg ? ': ' + msg : ''}`);
  }
  return r;
}

async function folder() {
  if (folderId) return folderId;
  const q = encodeURIComponent(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const found = (await (await call(`${API}/files?q=${q}&fields=files(id)&orderBy=createdTime`)).json()).files;
  if (found.length) return (folderId = found[0].id);
  const r = await call(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) });
  return (folderId = (await r.json()).id);
}

// 파일 바이트를 그대로 올립니다(항상 새 파일, 덮어쓰기 없음).
export async function upload(blob, name, type) {
  const parent = await folder();
  const start = await call(`${UPLOAD}?uploadType=resumable&fields=id,size`, { method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type },
    body: JSON.stringify({ name, parents: [parent], mimeType: type }) });
  const r = await call(start.headers.get('Location'), { method: 'PUT', headers: { 'Content-Type': type }, body: blob });
  const file = await r.json();
  if (+file.size !== blob.size) throw new Error('올라간 파일 크기가 달라요. 다시 저장해 주세요');
  return file.id;
}

export const download = async id => (await call(`${API}/files/${encodeURIComponent(id)}?alt=media`)).blob();
export const trash = id => call(`${API}/files/${encodeURIComponent(id)}`, { method: 'PATCH',
  headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' });
