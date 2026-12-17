// ▼▼▼ Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)에서 복사한 값을 붙여 넣는 곳 ▼▼▼
// 이 값들은 웹앱에 공개되어도 되는 식별값입니다. 자료 보호는 firestore.rules 가 합니다.
// 비밀번호나 "서비스 계정 키(JSON)"는 절대 여기에 넣지 마세요.
export const firebaseConfig = {
  apiKey: "AIzaSyArzXFlgzqW-z18LxCuPfH5S25LQyaKeio",
  authDomain: "rohee-science-lab.firebaseapp.com",
  projectId: "rohee-science-lab",
  messagingSenderId: "613682324407",
  appId: "1:613682324407:web:88cccebf29bd0144427e32"
};

// 구글 드라이브 연결용 OAuth 클라이언트 ID (웹 애플리케이션). 공개돼도 되는 값입니다.
// "클라이언트 보안 비밀(secret)"은 절대 넣지 마세요.
export const googleClientId = "613682324407-binglfka6g66vnfsdmntrr5ctdlvciag.apps.googleusercontent.com";
