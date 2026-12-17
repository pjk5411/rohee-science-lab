# SCIENCE LAB · 어린이 과학 연구 일지 (1단계)

GitHub Pages에서 도는 모바일 웹앱입니다. **유료 결제 없이** 씁니다(Firebase Spark + Google Drive 무료 용량).
- 로그인·기록: Firebase Authentication, Firestore
- 사진 원본·미리보기: 연결한 구글 계정의 Drive (`drive.file` 권한, 이 앱이 만든 파일만 접근)

## 설정 (노트북에서 한 번만, 결제 카드 등록 금지)
1. console.firebase.google.com → 프로젝트 만들기. 요금제는 **Spark** 그대로.
2. Authentication → **이메일/비밀번호** 켜기 → 보호자 사용자 1명 추가 → **사용자 UID** 복사.
3. Authentication → 설정 → 사용자 작업 → **가입 허용 끄기**. 승인된 도메인에 `<GitHub 아이디>.github.io` 추가.
4. Firestore Database → 만들기 → 프로덕션 모드, 위치 asia-northeast3(서울).
5. 프로젝트 설정 → 내 앱 → 웹 → `firebaseConfig` 값을 `js/firebase-config.js`에 넣기.
6. Firestore 규칙 탭에 `firestore.rules`를 붙여 넣고 `YOUR_UID`를 바꿔 **게시**.
7. console.cloud.google.com (같은 프로젝트) → API 및 서비스 → **Google Drive API** 사용 설정.
8. Google 인증 플랫폼 → 브랜딩 입력 → 대상 **외부** → 데이터 액세스에 `.../auth/drive.file` 추가 → **앱 게시(프로덕션)**.
9. 클라이언트 → 만들기 → **웹 애플리케이션** → 승인된 JavaScript 원본 `https://<GitHub 아이디>.github.io` → 클라이언트 ID를 `js/firebase-config.js`의 `googleClientId`에 넣기.

## 스마트폰 테스트
1. 게시 주소를 크롬으로 열고 로그인.
2. **보호자** 켜기 → 보호자 탭 → 드라이브 연결 → **점검 시작** → 6줄 모두 ✔.
3. 계획서 저장(담근 시각 포함) → 0일차·1일차에 갤러리 원본 사진 등록.
4. 앱을 껐다 켠 뒤 드라이브를 다시 연결해 사진과 원본 확대 확인.
5. 보호자 모드: 고치기 → 수정 이력 → 숨기기 → 되살리기.
6. 비행기 모드에서 저장하면 실패 안내가 나와야 합니다.

## 알아둘 점
- 드라이브 연결은 보통 1시간 뒤 만료되어 버튼을 다시 눌러야 합니다.
- 사진은 늘 같은 구글 계정에 저장하세요. Drive 앱에서 직접 지우거나 공유를 켜지 마세요(앱이 막을 수 없습니다).
- 아이 계정이 Family Link 관리 계정이면 외부 앱 접근이 제한될 수 있습니다.
