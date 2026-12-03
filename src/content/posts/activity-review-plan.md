---
title: "활동 점검과 보완 계획"
date: 2026-12-03
category: docs
tags: [review, plan]
summary: 지금까지 정리한 활동에서 부족한 부분과 앞으로 채울 방법.
links:
  - label: "관련 글: 2026 KISIA 정보보호 경진대회 예선: Seccomp Choir 분석 기록"
    href: https://mallangmollangquokka.github.io/posts/kisia-2026-seccomp-choir/
  - label: "관련 글: WordPress 플러그인 취약점 분석과 Patchstack 제보"
    href: https://mallangmollangquokka.github.io/posts/wordpress-plugin-bac/
  - label: "관련 글: Continue VS Code 확장 CVE 5건"
    href: https://mallangmollangquokka.github.io/posts/continue-cve/
  - label: "관련 글: Space_Alone 워게임 1~7장 풀이"
    href: https://mallangmollangquokka.github.io/posts/space-alone-wargame/
  - label: "관련 글: 논문 (에이전틱 코딩 도구 신뢰 경계)"
    href: https://mallangmollangquokka.github.io/posts/agentic-coding-trust-boundary/
---

이 블로그에 올린 글을 분야별로 다시 보면서 부족한 부분과 앞으로 채울 방법을 정리했다.

## 지금까지 한 것

| 분야 | 글 |
|---|---|
| 취약점 제보 | Continue CVE 5건, WordPress 플러그인 Patchstack 제보, Log4Shell 재현 |
| 워게임, CTF | Space_Alone 1~7장, 웹 워게임, 필터 우회, 리버싱 입문, KISIA 예선 |
| 개발 | 패킷 스니퍼, AST 복원기, SSL Pinning, 중고거래 플랫폼 보안 재구현 |
| 논문 | 에이전틱 코딩 도구 신뢰 경계 분석 (심사 중) |

## 부족한 부분

### 1. 리버싱

리버싱 글은 Dreamhack 입문 문제와 동아리 과제가 대부분이다. KISIA 예선의 Seccomp Choir는 정적 링크된 stripped 바이너리였는데, `objdump`로 임의 주소부터 잘라 읽다가 명령어를 잘못 해석하고 `prctl` 상수를 착각해서 시간을 많이 썼고 결국 풀지 못했다. 입문 문제에서는 문자열 검색으로 분기를 찾으면 됐지만 함수 이름도 문자열 단서도 없는 바이너리에서는 그 방법이 통하지 않았다.

### 2. 버그바운티 결과

WordPress 플러그인 제보는 Patchstack 기준(설치 수 1,000 이상, 심각도 7.0 이상)에 못 미쳐 reject됐다. CVE가 나온 건 Continue 5건이고, CVSS는 2.8~6.3으로 high 이상은 없다. 대상도 AI 코딩 도구 쪽에 몰려 있다.

### 3. 공개하지 못한 기록

Claude Code, Kilo Code, Codex에 제보한 건은 아직 공개 전이라 글로 쓰지 못했다. MCP Tool Poisoning 보고서도 링크를 붙이지 못한 상태다. 논문은 심사 중이라 초록 범위까지만 적었다.

### 4. 워게임 기록

Space_Alone은 12월 2일에 8장까지 풀었는데 글에는 7장까지만 있다. 9장은 아직 시작하지 않았다.

### 5. 자격증, 공모전

자격증이 없고 공모전/자격증 카테고리에는 글이 없다.

## 채울 방법

리버싱

- Seccomp Choir를 원본 바이너리로 다시 분석해서 풀이 글 작성
- stripped 바이너리는 radare2나 IDA로 함수 경계를 먼저 분석한 뒤 읽기
- `prctl` 같은 상수는 헤더 파일에서 확인
- 입문 다음 단계 문제를 풀고 리버싱 글에 추가

버그바운티

- Patchstack 기준에 맞는 설치 수 1,000 이상 플러그인을 대상으로 분석
- 인증 우회, 권한 상승처럼 심각도가 높은 유형 위주로 확인
- Claude Code, Kilo Code, Codex 제보가 공개되면 건별 글 작성
- MCP Tool Poisoning 보고서 링크 첨부

워게임

- Space_Alone 8장(포맷 스트링) 풀이를 기존 글에 추가
- 9장 이후도 풀 때마다 같은 형식으로 기록

논문, 자격증

- 심사 결과가 나오면 논문 글에 게재 정보와 링크 추가
- 자격증 취득과 공모전 참가 후 카테고리에 기록
