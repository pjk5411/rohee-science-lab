// 실제 firestore.rules 파일을 Firestore 에뮬레이터에 올려 검사합니다. UID는 시험용 가짜 값입니다.
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp } from 'firebase/firestore';

const source = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
if (!source.includes("['YOUR_UID']")) throw new Error('자리표시자가 없습니다');
let env, raw;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-lab', firestore: { rules: source.replace("['YOUR_UID']", "['guardian']") } });
  raw = await initializeTestEnvironment({ projectId: 'demo-lab-raw', firestore: { rules: source } });
});
after(async () => { await env.cleanup(); await raw.cleanup(); });

const P = 'labs/family/projects/001';
const O = P + '/observations/o1';
const C = 'labs/family/checks/c1';
const fresh = extra => ({ ...extra, version: 1, lastRevisionId: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
const as = uid => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();

// 이전 내용을 이력에 남기면서 고치기 (앱의 저장 방식과 같음)
async function edit(db, path, rev, extra, old) {
  const prev = old || (await getDoc(doc(db, path))).data();
  const b = writeBatch(db);
  b.set(doc(db, path, 'revisions', rev), { data: prev, savedAt: serverTimestamp() });
  b.update(doc(db, path), { ...extra, version: prev.version + 1, lastRevisionId: rev, updatedAt: serverTimestamp() });
  return b.commit();
}

test('보호자: 만들기·읽기·이력 남기며 고치기 가능', async () => {
  const db = as('guardian');
  for (const p of [P, O]) {
    await assertSucceeds(setDoc(doc(db, p), fresh({ memo: 'a' })));
    await assertSucceeds(getDoc(doc(db, p)));
    await assertSucceeds(edit(db, p, 'r1', { memo: 'b' }));
    await assertSucceeds(getDocs(collection(db, p, 'revisions')));
  }
  await assertSucceeds(getDocs(collection(db, P, 'observations')));
  await assertSucceeds(setDoc(doc(db, C), { at: serverTimestamp() }));
});

test('보호자도 이력 없는 수정, 이력 변조, 삭제는 불가', async () => {
  const db = as('guardian');
  for (const p of [P, O]) {
    await assertFails(updateDoc(doc(db, p), { memo: 'x' }));
    await assertFails(setDoc(doc(db, p), fresh({ memo: 'x' })));
    await assertFails(updateDoc(doc(db, p, 'revisions', 'r1'), { data: {} }));
    await assertFails(deleteDoc(doc(db, p, 'revisions', 'r1')));
    await assertFails(edit(db, p, 'r2', { memo: 'x' }, { version: 2, memo: '가짜 이전 내용' }));
    await assertFails(deleteDoc(doc(db, p)));
  }
  await assertFails(deleteDoc(doc(db, C)));
});

for (const [who, uid] of [['다른 구글 계정', 'stranger'], ['로그아웃 상태', null]]) {
  test(who + ': 읽기·쓰기·수정·삭제 모두 차단', async () => {
    const db = as(uid);
    for (const p of [P, O, P + '/revisions/r1', O + '/revisions/r1', C]) {
      await assertFails(getDoc(doc(db, p)));
      await assertFails(updateDoc(doc(db, p), { memo: 'x' }));
      await assertFails(deleteDoc(doc(db, p)));
    }
    await assertFails(getDocs(collection(db, P, 'observations')));
    await assertFails(setDoc(doc(db, P + '/observations/new'), fresh({})));
    await assertFails(setDoc(doc(db, 'labs/family/checks/new'), {}));
    await assertFails(setDoc(doc(db, 'other/x'), {}));
  });
}

test('UID를 넣기 전의 공개 파일 그대로면 아무도 접근 불가', async () => {
  const db = raw.authenticatedContext('guardian').firestore();
  await assertFails(getDoc(doc(db, P)));
  await assertFails(setDoc(doc(db, P), fresh({})));
});
