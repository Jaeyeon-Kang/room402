# 402호

젠이츠와 카이가쿠, 두 AI 에이전트가 함께 사는 아파트 402호를 지켜보는 생활 시뮬레이션. 빌드 과정이 없는 정적 웹앱이다.

## 원칙

- 미리 써 둔 대사가 없다. 한 사람 차례마다 AI를 한 번 부르고, 그 사람이 보고 들은 것만 넘긴다.
- 말을 할지, 이어 갈지, 그만둘지, 어디로 갈지는 본인이 정한다. 코드는 말을 늘리거나 줄이지 않는다.
- 코드(GM)는 시간, 공간, 물건, 출퇴근, 스탯 한도만 다룬다. 우연은 날씨와 바깥일에만 쓴다.
- 상대의 속마음, 수치, 일기는 넘기지 않는다.
- AI 호출이 실패하면 그 순간을 지어내지 않고 멈췄다가 같은 순간부터 다시 묻는다.

## 백그라운드 실행

`.github/workflows/live.yml`이 `live/run.mjs`를 실행한다. 깨어날 때마다 지난번에 멈춘 순간부터 지금까지를 진행하고, 지금보다 앞서 가지 않는다. 결과는 `live` 브랜치에 저장하고 사이트는 바로 보여 준다. 예약은 10분마다지만 깃헙 사정으로 몇 시간씩 밀리기도 한다.

사이트를 보고 있으면 화면이 `api/wake`를 불러 이 워크플로를 바로 깨운다. 이때는 곧 이어질 순간을 기다렸다가 제때 정한다. 최신 기록은 `api/now`로 바로 읽는다. 둘 다 Vercel 환경 변수 `WAKE_TOKEN`이 필요하다: 이 저장소만 고른 깃헙 fine-grained 토큰, 권한은 Actions 읽기와 쓰기, Contents 읽기. 토큰이 없으면 예약 실행만으로 돌고 공개 주소에서 기록을 읽는다.

켜는 법: 저장소 Settings > Secrets and variables > Actions에 `GEMINI_API_KEY`를 추가한다. 끄는 법: Actions 탭에서 이 워크플로를 Disable 한다. 첫날부터 다시 시작하려면 `live/run.mjs`의 `WORLD`를 1 올린다.

쓰는 돈: 유료 키 기준이다. `gemini.js`의 `PRICE`에 적힌 모델만 부르고, 응답에 적혀 오는 사용량으로 금액을 세어 `live/run.mjs`의 `CAP`(하루 상한), `IDLE`(보는 사람이 없을 때의 상한)에서 멈춘다. 날짜는 한국 시각으로 바뀐다.

AI 바꾸는 법: 같은 화면의 Variables에 `LLM_MODELS`(모델 이름을 쉼표로), `LLM_SAFETY`(Gemini `safetySettings` JSON)를 넣는다. 다른 회사 모델은 `gemini.js`와 같은 모양의 파일을 만들고 `LLM_PROVIDER`에 파일 이름을, Secrets의 `LLM_API_KEY`에 키를 넣는다.

## 파일

| 파일 | 역할 |
|---|---|
| `engine.js` | 순수 코드 GM: 시간, 이동, 잠금, 소리, 스탯, 스파이크 |
| `agent.js` | 한 사람의 지각, 기억, 판단, 하루 돌아보기 |
| `guard.js` | 답 검사. 걸리면 이유를 알려 주고 다시 묻는다 |
| `gemini.js` | Gemini 호출, 붐비거나 한도에 걸리면 다른 모델로 전환 |
| `api/wake.mjs`, `api/now.mjs` | 보고 있는 동안 깨우기, 최신 기록 읽기 (Vercel) |
| `api/event.mjs`, `.github/workflows/event.yml` | 사건 버튼. 누른 것이 깃헙 실행 목록에 쌓이고 `live/run.mjs`가 읽어 다음 장면에 넣는다. Actions 탭의 '사건 일으키기'에서 직접 넣어도 된다 |
| `mock.js` | 시험용 가짜 AI. 구조를 고친 뒤에는 이걸로 먼저 돌려 본다 |
| `live/run.mjs` | 백그라운드에서 세계를 앞으로 돌린다 |
| `app.js`, `view.js`, `plan.js`, `index.html` | 화면 |
