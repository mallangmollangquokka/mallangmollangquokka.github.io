# Quokka's Nest

신유진(mallangquokka)의 GitHub Pages 블로그. Astro 정적 사이트이고, `main`에 push하면 `.github/workflows/deploy.yml`이 빌드해서 배포한다.
저장소: `mallangmollangquokka/mallangmollangquokka.github.io` (Settings → Pages → Source는 `GitHub Actions`여야 한다)

## 명령

```bash
npm install
npm run dev      # 로컬 미리보기
npm run build    # dist/ 생성, 스키마 오류도 여기서 잡힌다
```

## 구조

| 경로 | 역할 |
|---|---|
| `src/pages/index.astro` | 메인: ASCII 히어로 + 소개 + 카테고리 별자리 |
| `src/components/AsciiFog.astro` | 히어로 캔버스. 노이즈로 만든 언덕/안개를 ASCII로 그림, 마우스로 흩어짐, 커서 좌표 표시 |
| `src/components/IndexMap.astro` | 카테고리 6개를 흐물거리는 3D 와이어프레임 점 구름으로 그림. 글이 많을수록 먼지가 빽빽함. 마우스로 흩어지고, hover 시 빨리 돌며 커짐. JS 없으면 일반 목록 |
| `src/components/PostList.astro` | 카테고리 페이지의 글 목록 |
| `src/pages/category/[slug].astro` | 카테고리 페이지 |
| `src/pages/posts/[...slug].astro` | 글 페이지 (`repo` 머리말이 있으면 저장소 링크 표시) |
| `src/pages/about.astro` | 소개 페이지 (메인의 이름 "신유진"과 푸터 "소개"에서 연결) |
| `src/data/site.ts` | 카테고리 목록, 외부 링크(GitHub, 포트폴리오, 네이버 블로그) |
| `src/content.config.ts` | 글 머리말 스키마 |
| `src/content/posts/*.md` | 글 |
| `src/styles/global.css` | 색, 폰트, 필름 그레인 |

카테고리 slug: `dev`(개발), `ctf`(CTF/Wargame), `bugbounty`(Bug Bounty), `docs`(블로그/기술문서), `paper`(논문/컨퍼런스), `cert`(공모전/자격증)

## 디자인 결정 (사용자가 고른 것)

- 전체 배경은 짙은 청록 `#16292d` 하나. 본문 `#c7d5d2`, 강조와 링크 `#e4e8bf`.
- 히어로는 ASCII 언덕 + 이탤릭 Instrument Serif "Quokka's Nest". 비트맵(네모 점 하프톤) 버전은 시도했다가 사용자가 거절했다.
- 히어로 오른쪽 아래 소개: 신유진 / 이화여자대학교 사이버보안학과 / 정보보안 연구, 취약점 분석, CTF, AI 프로젝트 / AI CVE 6건(Continue 5, Letta Code 1), 논문 1편 집필. 이름 폰트는 IBM Plex Sans KR (명조는 사용자가 싫어함).
- 카테고리 표시는 박스 없는 흐물흐물한 점 구름. 서랍/폴더 모양, 네모 테두리는 사용자가 거절했다.
- 메인에 "최근 기록" 목록은 두지 않는다. 외부 링크는 푸터에 작게.
- 소개 페이지에는 인사말, 긴 자기소개 문장, 쓰는 도구, "만든 것" 섹션을 넣지 않는다. 프로젝트는 각 카테고리 글로 정리한다.
- 감성적이고 AI가 만든 티가 나지 않게: 이모지 아이콘, 대문자 라벨, 똑같은 카드 그리드를 피한다.

## 글 내용 원칙

- 글은 사용자의 GitHub 저장소, 네이버 블로그(blog.naver.com/suj050611), D: 드라이브의 본인 보고서·과제·포트폴리오에 있는 사실만 옮긴다. 날짜는 네이버 글 날짜나 본인 커밋 날짜를 쓴다.
- 글마다 머리말 `links`로 관련 네이버 글, 저장소, 배포 주소를 붙인다.
- 제목과 요약은 네이버 글처럼 담백한 주제명으로 쓴다 ("Semgrep 커스텀 룰 튜닝"). 문장형 제목, 후킹 문구는 사용자가 "AI틱하다"고 거절했다. 본문 소제목은 문장형도 괜찮다.
- 비유, 문학적 표현, 원문에 없는 해석이나 교훈 문장은 쓰지 않는다. 사실을 담백하게 쓴다. 글 페이지에 읽기 시간("N분 분량")은 표시하지 않는다.
- AI 티 나는 문체 금지: 25자 미만 "~다." 문장 연달아 쓰기, 문장 앞 "그래서/다만", 부사 "직접/그대로/하나씩/실제로", 동사 "잡았다/돌아가게/남긴다", 굵은 글씨 문장, "A가 아니라 B" 대비. 원인과 결과는 한 문장으로 잇고, 목록 항목은 명사형으로 끝낸다. 네이버 원문이 있으면 그 말투를 따른다. 점검 스크립트 기준은 scratchpad aiscan.py와 같다.
- 심사 중이거나 미공개인 취약점은 대상, 경로, PoC를 쓰지 않는다. 워게임 플래그, Space_Alone 비밀번호는 적지 않는다.
- 너무 얇은 글(홍미 노트 루팅, C 컴파일 과정, 스택 프레임 정리, Kleopatra 실습, 운동 추천, 포렌식 기초, Astro 이전, MCP Tool Poisoning 학술대회 논문 — 대신 C트랙 Word 보고서를 씀)과 학생회 활동은 넣지 않는다.
- 지어낸 내용을 넣지 않는다.

## 남은 일

- 논문 심사 결과가 나오면 `agentic-coding-trust-boundary.md`에 게재 정보와 링크를 추가한다.
- 자격증은 없다. 공모전/자격증 카테고리는 화이트햇스쿨 기록만 있다.
