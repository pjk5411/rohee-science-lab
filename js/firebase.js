import { firebaseConfig, googleClientId } from './firebase-config.js';

const CDN = 'https://www.gstatic.com/firebasejs/13.5.1';
export const configured = ['apiKey', 'authDomain', 'projectId', 'appId']
  .every(k => firebaseConfig[k]) && !!googleClientId;

export let A, F, auth, db;

export async function initFirebase() {
  const [app, a, f] = await Promise.all(
    ['app', 'auth', 'firestore'].map(n => import(`${CDN}/firebase-${n}.js`)));
  const inst = app.initializeApp(firebaseConfig);
  A = a; F = f;
  auth = a.getAuth(inst);
  db = f.getFirestore(inst);
}
