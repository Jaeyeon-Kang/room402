# 402호

젠이츠와 카이가쿠가 함께 사는 아파트 402호를 지켜보는 생활 시뮬레이션. 빌드 과정이 없는 정적 웹앱이다.

## 백그라운드 실행

`.github/workflows/live.yml`이 30분마다 `live/run.mjs`를 실행해 앞으로 두 시간 치 이야기를 미리 쓰고 `live` 브랜치에 저장한다. 사이트는 그 파일을 읽어 시각에 맞춰 보여 준다. 402호의 하루는 실제 24분이다.

켜는 법: 저장소 Settings > Secrets and variables > Actions에 `GEMINI_API_KEY`를 추가한다. 끄는 법: Actions 탭에서 이 워크플로를 Disable 한다.

키가 없으면 사이트는 보는 사람이 넣은 키로 그 화면에서만 돌아간다.

## 파일

| 파일 | 역할 |
|---|---|
| `engine.js` | 순수 코드 GM: 시간, 이동, 잠금, 스탯, 스파이크 |
| `ai.js` | 프롬프트와 하루 계획, 두 사람 사이의 정보 차단 |
| `gemini.js` | Gemini 호출, 붐비거나 한도에 걸리면 다른 모델로 전환 |
| `guard.js` | 금지어, 지문, 반복 대사 검사 |
| `live/run.mjs`, `live.js` | 백그라운드에서 이야기 쓰기, 실시간으로 보기 |
| `app.js` | 시작점, 이 화면에서 직접 돌리기 |
| `view.js`, `plan.js`, `index.html` | 화면과 집 그림 |
