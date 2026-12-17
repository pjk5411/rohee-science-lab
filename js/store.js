import { F, auth, db } from './firebase.js';
import * as drive from './drive.js';
import { uid4 } from './util.js';
import { makeThumb, sha256 } from './image.js';

export const PID = '001';
// 가족이 함께 쓰는 하나의 연구실
const base = () => ['labs', 'family', 'projects', PID];
const projectRef = () => F.doc(db, ...base());
const obsCol = () => F.collection(db, ...base(), 'observations');
const obsRef = id => F.doc(db, ...base(), 'observations', id);

function online() {
  if (!navigator.onLine) throw new Error('인터넷 연결이 없어 저장할 수 없어요. 연결한 뒤 다시 눌러 주세요.');
}

export async function loadProject() {
  const s = await F.getDoc(projectRef());
  return s.exists() ? s.data() : null;
}

export async function loadObservations() {
  const s = await F.getDocs(obsCol());
  const t = o => o.observedAt.toMillis();
  return s.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => a.dayNumber - b.dayNumber || t(a) - t(b));
}

// 만들기 또는 고치기. 고칠 때는 이전 내용을 revisions 에 남깁니다.
async function saveVersioned(ref, data, expectedVersion) {
  online();
  const revId = uid4();
  await F.runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    const now = F.serverTimestamp();
    if (!snap.exists()) {
      if (expectedVersion) throw new Error('기록을 찾을 수 없어요.');
      tx.set(ref, { ...data, version: 1, lastRevisionId: '', createdAt: now, updatedAt: now });
      return;
    }
    const prev = snap.data();
    if (prev.version !== expectedVersion) throw new Error('다른 기기에서 먼저 고쳤어요. 새로고침한 뒤 다시 고쳐 주세요.');
    tx.set(F.doc(ref, 'revisions', revId), { data: prev, savedAt: now });
    tx.update(ref, { ...data, version: prev.version + 1, lastRevisionId: revId, updatedAt: now });
  });
}

export const saveProject = (data, version) => saveVersioned(projectRef(), data, version);
export const saveObservation = (id, data, version) => saveVersioned(obsRef(id), data, version);
export const newObservationId = () => F.doc(obsCol()).id;

export async function loadRevisions(obsId) {
  const s = await F.getDocs(F.collection(db, ...base(), ...(obsId ? ['observations', obsId] : []), 'revisions'));
  return s.docs.map(d => d.data()).sort((a, b) => b.savedAt.toMillis() - a.savedAt.toMillis());
}

// 사진 파일은 구글 드라이브에, Firestore에는 파일 ID 등 정보만 저장합니다.
export async function uploadPhoto(obsId, file, capturedAt, progress) {
  online();
  if (drive.account() !== auth.currentUser?.email) throw new Error('드라이브 계정과 기록 계정이 달라요. 다시 연결해 주세요.');
  if (!/^image\//.test(file.type)) throw new Error(`${file.name}: 사진 파일이 아니에요.`);
  if (file.size >= 20 * 1024 * 1024) throw new Error(`${file.name}: 20MB보다 커요.`);
  progress('사진 준비 중');
  const [thumb, hash] = await Promise.all([makeThumb(file), sha256(file)]);
  const id = uid4();
  const ext = (file.name.match(/\.[a-z0-9]{2,5}$/i) || ['.jpg'])[0].toLowerCase();
  progress('원본 올리는 중');
  const fileId = await drive.upload(file, `${obsId}_${id}_original${ext}`, file.type);
  const thumbId = await drive.upload(thumb.blob, `${obsId}_${id}_thumb.jpg`, 'image/jpeg');
  return { id, fileId, thumbId, name: file.name, type: file.type, size: file.size, width: thumb.width, height: thumb.height,
    capturedAt: capturedAt ? capturedAt.toISOString() : '', sha256: hash, hidden: false };
}

const urls = new Map();
function cached(key, make) {
  if (!urls.has(key)) urls.set(key, make().catch(e => { urls.delete(key); throw e; }));
  return urls.get(key);
}
export const thumbURL = p => cached(p.thumbId, async () => URL.createObjectURL(await drive.download(p.thumbId)));
export const originalURL = p => cached(p.fileId, async () => {
  const blob = await drive.download(p.fileId);
  if (await sha256(blob) !== p.sha256) throw new Error('원본이 저장할 때와 달라요');
  return URL.createObjectURL(new Blob([blob], { type: p.type }));
});
export function clearCache() {
  for (const v of urls.values()) v.then(u => URL.revokeObjectURL(u), () => {});
  urls.clear();
}

// 실제 설정이 제대로 됐는지 확인합니다. 점검 문서 1개를 남기고, 드라이브 점검 파일은 휴지통에 넣습니다.
export async function selfCheck(report) {
  online();
  const step = async (name, fn) => {
    try { await fn(); report(true, name); return true; }
    catch (e) { report(false, `${name} — ${e.code || e.message}`); return false; }
  };
  await step('Firestore에서 내 자료 읽기', () => F.getDoc(projectRef()));
  const ref = F.doc(db, 'labs', 'family', 'checks', uid4());
  if (await step('Firestore에 점검 문서 저장', () => F.setDoc(ref, { at: F.serverTimestamp() }))) {
    await step('점검 문서 덮어쓰기 차단', async () => {
      try { await F.setDoc(ref, { at: F.serverTimestamp() }); } catch (e) { if (e.code === 'permission-denied') return; throw e; }
      throw new Error('덮어쓰기가 허용됐어요. firestore.rules 를 다시 확인하세요');
    });
  }
  let id;
  if (!await step('드라이브에 파일 올리기', async () => { id = await drive.upload(new Blob(['check']), 'check.txt', 'text/plain'); })) return;
  await step('드라이브에서 다시 불러오기', async () => {
    if (await (await drive.download(id)).text() !== 'check') throw new Error('내용이 달라요');
  });
  await step('점검 파일 휴지통으로 옮기기', () => drive.trash(id));
}
