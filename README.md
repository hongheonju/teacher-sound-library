# Teacher Sound Library

교수학습 웹앱 여러 개에서 공통으로 사용하는 효과음 라이브러리입니다.
정적 웹사이트로 구성되어 GitHub + Vercel에 배포할 수 있습니다.

## 폴더 구조

```text
public/
  admin/
    index.html          # 관리자 대시보드
  sounds/
    manifest.json       # 30개 기본 효과음 슬롯
    (업로드한 음원 파일)
  sound.js              # 공통 재생 라이브러리
vercel.json             # 외부 프로그램에서 라이브러리를 불러오기 위한 CORS 헤더
```

## 1. GitHub 저장소 만들기 및 업로드

1. GitHub에서 새 저장소를 만듭니다. 예: `teacher-sound-library`
2. 이 프로젝트의 파일과 폴더를 저장소 루트에 업로드합니다.
3. 기본 브랜치가 `main`인지 확인합니다.

## 2. Vercel 배포

1. https://vercel.com/dashboard 에 접속합니다.
2. Add New → Project를 선택하고 GitHub 저장소를 가져옵니다.
3. Framework Preset은 Other, Build Command는 비워 두고 Output Directory는 `public`으로 지정합니다.
4. Deploy를 누릅니다.

배포 후 예시:
- 관리자: `https://프로젝트주소.vercel.app/admin/`
- 라이브러리 모듈: `https://프로젝트주소.vercel.app/sound.js`
- 음원 목록: `https://프로젝트주소.vercel.app/sounds/manifest.json`

## 3. GitHub 업로드 권한 설정

관리자 페이지에서 음원을 저장소로 직접 올리려면 Fine-grained Personal Access Token을 만듭니다.

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens
2. Repository access에서 이 저장소만 선택
3. Repository permissions에서 Contents를 Read and write로 설정
4. 생성한 토큰을 관리자 페이지에 입력합니다.

토큰은 페이지 메모리에만 보관하고 저장하지 않습니다. 작업이 끝나면 토큰 입력란의 '토큰 지우기'를 누르세요. 토큰을 공개 저장소, 소스 코드, 다른 사람에게 공유하지 마세요. 가능하면 작업 후 토큰을 폐기하세요.

## 4. 음원 등록

1. `/admin/`에 접속합니다.
2. GitHub 사용자명, 저장소 이름, 브랜치, 토큰을 입력합니다.
3. '저장소 연결 확인'을 누릅니다.
4. 각 슬롯에서 MP3/WAV/OGG/M4A 파일을 선택하고 '파일 업로드'를 누릅니다.
5. 음원 파일과 `manifest.json`이 GitHub에 커밋됩니다.
6. Vercel 자동 배포가 완료될 때까지 기다립니다.

관리자 대시보드의 현재 목록은 배포된 `manifest.json`을 읽습니다. GitHub 커밋 직후 Vercel 배포가 끝나기 전에는 새 파일이 공개 URL에서 바로 재생되지 않을 수 있습니다.

## 5. 다른 웹앱에서 사용하기

```html
<script type="module">
  import { createTeacherSound } from "https://프로젝트주소.vercel.app/sound.js";

  const TeacherSound = createTeacherSound({
    baseUrl: "https://프로젝트주소.vercel.app/",
    programId: "math-quiz"
  });

  await TeacherSound.init();

  // 실제로 등록된 ID를 재생
  TeacherSound.play("correct-01");

  // '정답' 카테고리에서 등록된 음원 하나를 무작위 재생
  TeacherSound.playRandom("정답");

  // 음량 70%, 음소거
  TeacherSound.setVolume(0.7);
  TeacherSound.mute(true);
</script>
```

`TeacherSound.play()`는 사용자가 버튼을 누른 이벤트 안에서 호출하는 것을 권장합니다. 브라우저는 사용자 조작 전 오디오 재생을 제한할 수 있습니다.

### API

- `await TeacherSound.init()` — 목록 불러오기
- `TeacherSound.play(id, { volume: 1 })` — 특정 효과음 재생
- `TeacherSound.playRandom(category)` — 카테고리에서 무작위 재생
- `TeacherSound.setVolume(0.7)` — 전체 음량 설정 (0~1)
- `TeacherSound.getVolume()` — 전체 음량 확인
- `TeacherSound.mute(true)` / `mute(false)` — 음소거 설정
- `TeacherSound.toggleMute()` — 음소거 전환
- `TeacherSound.isMuted()` — 음소거 여부
- `await TeacherSound.list()` — 효과음 목록
- `await TeacherSound.categories()` — 카테고리 목록
- `TeacherSound.stop(id)` / `stopAll()` — 재생 중지

설정은 `programId`별로 브라우저 localStorage에 저장됩니다. 즉, 각 프로그램에서 설정한 음량과 음소거 상태가 서로 섞이지 않습니다.

## 보안 및 운영 메모

- 이 프로젝트는 정적 호스팅이며, 관리자 로그인 서버를 제공하지 않습니다. 관리자 페이지는 주소를 아는 누구나 볼 수 있지만 GitHub 쓰기 토큰이 없으면 업로드할 수 없습니다.
- Fine-grained token은 최소 권한으로 만들고, 작업 후 지우거나 폐기하세요. 더 강한 보안이 필요하면 별도 서버리스 API와 인증을 추가해야 합니다.
- 공개 저장소에 업로드한 음원은 공개적으로 접근할 수 있습니다. 직접 만든 음원이라도 타인의 목소리·개인정보가 포함되지 않았는지 확인하세요.
- 외부 앱에서 라이브러리를 사용하도록 CORS를 허용합니다. 음원은 공개 파일이므로 비밀 자료를 올리지 마세요.
- Vercel 무료 요금제의 사용량 및 파일 크기 제한은 계정 정책에 따릅니다. 큰 음원은 압축하거나 짧게 편집하는 편이 좋습니다.
