# Newsreels

여섯 분야(정치, 수학, 언어학, 밈, 음악, 문학)의 그날 소식을 릴스처럼 넘겨 보는 작은 신문. 날짜를 누르면 지난 호를 모두 볼 수 있다.

- 사이트: https://michellejnoh.github.io/newsreels/
- 기사 후보와 점수: https://michellejnoh.github.io/newsreels/finder.html

## 매일 일어나는 일
1. 전날 밤 11시 7분쯤 GitHub가 다음 날 신문에 쓸 새 기사를 모아 점수를 매긴다 (`finder/find.py`, 결과는 `data/latest.json`).
2. 아침에 Claude 예약 작업이 그중 새롭고 좋은 것을 읽고 영어와 한국어로 요약해 올린다 (`GUIDE.md`, 결과는 `editions/`).

## 바꾸고 싶을 때
- 출처: `finder/sources.json`
- 요약 방식: `GUIDE.md`
- 색과 글자: `style.css` 맨 위

점수는 화제성 55점(최신성 20, 여러 언론의 보도 15, Hacker News 10, 위키백과 조회 7, Mastodon 3)과 품질 45점(출처 신뢰도 18, 글의 깊이 12, 근거 8, 주제 적합도 7)을 더한 값이다. 기사 본문과 사진은 저장하지 않는다. 그림은 이 사이트를 위해 직접 그린 것이다.
