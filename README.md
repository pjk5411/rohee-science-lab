# SCIENCE LAB · 어린이 과학 연구 일지 (1단계)

GitHub Pages에서 도는 모바일 웹앱입니다. **유료 결제 없이** 씁니다(Firebase Spark + Google Drive 무료 용량).
- 로그인·기록: Firebase Authentication, Firestore
- 사진 원본·미리보기: 연결한 구글 계정의 Drive (`drive.file` 권한, 이 앱이 만든 파일만 접근)

## 설정 (노트북에서 한 번만, 결제 카드 등록 금지)
1. console.firebase.google.com → 프로젝트 만들기. 요금제는 **Spark** 그대로.
2. Authentication → 로그인 방법 → **Google** 사용 설정. (앱에는 아이디·비밀번호 화면이 없습니다)
3. Authentication → 설정 → 승인된 도메인에 `<GitHub 아이디>.github.io` 추가.
4. Firestore Database → 만들기 → 프로덕션 모드, 위치 asia-northeast3(서울).
5. 프로젝트 설정 → 내 앱 → 웹 → `firebaseConfig` 값을 `js/firebase-config.js`에 넣기.
6. Firestore 규칙 탭에 `firestore.rules`를 붙여 넣고 **게시**.
7. console.cloud.google.com (같은 프로젝트) → API 및 서비스 → **Google Drive API** 사용 설정.
8. Google 인증 플랫폼 → 브랜딩 입력 → 대상 **외부** → 데이터 액세스에 `.../auth/drive.file` 추가 → **앱 게시(프로덕션)**.
9. 클라이언트 → Firebase가 만든 **Web client (auto created by Google Service)** 선택 → 승인된 JavaScript 원본 `https://<GitHub 아이디>.github.io` → 클라이언트 ID를 `js/firebase-config.js`의 `googleClientId`에 넣기.
10. 게시된 앱에서 **구글 계정으로 연결**을 한 번 누르면 UID가 표시됩니다. 6번 규칙의 `YOUR_UID`에 넣고 게시한 뒤, Authentication → 설정 → 사용자 작업에서 **가입 허용을 끄기**.

## 화면
- `#/home` 연구실 · `#/plan` 계획서 · `#/journal` 관찰 일지 · `#/compare` 사진 비교
- `#/science` 🦷 치아 원리 — 유치 송곳니 단면 그림을 눌러 층(법랑질·상아질·시멘트질·치수)을 익히고, `원래 하얀 치아 ↔ 콜라에 담근 뒤(1일차)`로 바꿔 봅니다.
- `#/poster` 🏆 과학전람회 포스터 — 계획서와 관찰 기록을 모아 전람회 포스터로 보여 주고 인쇄·PDF 저장을 합니다(홈·계획서의 버튼으로 들어갑니다).

## 스마트폰 테스트
1. 게시 주소를 크롬으로 열고 처음 한 번만 연결.
2. **보호자** 켜기 → 보호자 탭 → 드라이브 연결 → **점검 시작** → 6줄 모두 ✔.
3. 계획서 저장(담근 시각 포함) → 0일차·1일차에 갤러리 원본 사진 등록.
4. 앱을 껐다 켜면 바로 홈이 나오고 사진이 보이는지 확인. 1시간이 지나면 '연결' 버튼을 한 번 누릅니다.
5. 보호자 모드: 고치기 → 수정 이력 → 숨기기 → 되살리기.
6. 비행기 모드에서 저장하면 실패 안내가 나와야 합니다.

## 보안 규칙 검증
GitHub에 올리면 Actions의 `firestore-rules`가 공식 에뮬레이터에서 `tests/rules.test.mjs`를 실행합니다. 초록색이어야 합니다.
콘솔에 게시한 규칙은 콘솔의 **규칙 플레이그라운드**에서 다른 UID로 읽기가 거부되는지 한 번 더 확인하세요.

## 알아둘 점
- 드라이브 연결은 보통 1시간 뒤 만료되어 버튼을 다시 눌러야 합니다.
- 사진은 늘 같은 구글 계정에 저장하세요. Drive 앱에서 직접 지우거나 공유를 켜지 마세요(앱이 막을 수 없습니다).
- 아이 계정이 Family Link 관리 계정이면 외부 앱 접근이 제한될 수 있습니다.
- 접속 토큰(약 1시간)은 이 기기 브라우저에만 저장됩니다. 남의 기기에서는 사용 후 '이 기기 연결 해제'를 누르세요.
