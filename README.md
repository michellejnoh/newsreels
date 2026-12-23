# Newsreels

매일 새벽 4시 43분(서울)에 다섯 분야의 새 기사를 모으고 점수를 매겨, 분야마다 두 편씩 고릅니다.

- 결과: `data/latest.json` (그날의 목록), `data/2026-12-23.json` 같은 날짜별 기록
- 보기 좋은 화면: `finder.html`
- 출처 바꾸기: `finder/sources.json`
- 바로 다시 찾기: GitHub의 Actions 탭, Find articles, Run workflow

점수는 화제성 55점(최신성 20, 여러 언론의 보도 15, Hacker News 10, 위키백과 조회 7, Mastodon 3)과 품질 45점(출처 신뢰도 18, 글의 깊이 12, 근거 8, 주제 적합도 7)을 더한 값입니다. 기사 본문은 저장하지 않습니다.
