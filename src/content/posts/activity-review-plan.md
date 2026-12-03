---
title: "활동 점검과 보완 계획"
date: 2026-12-03
category: docs
tags: [review, plan]
summary: 지금까지 정리한 활동에서 부족한 부분, 부족했던 이유, 앞으로 채울 방법.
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

이 블로그에 올린 글을 분야별로 다시 보면서 부족한 부분과 그 이유, 앞으로 채울 방법을 정리했다.

## 지금까지 한 것

| 분야 | 글 |
|---|---|
| 취약점 제보 | Continue CVE 5건, Letta Code CVE 1건, WordPress 플러그인 Patchstack 제보, Log4Shell 재현 |
| 워게임, CTF | Space_Alone 1~7장, 웹 워게임, 필터 우회, 리버싱 입문, KISIA 예선 |
| 개발 | 패킷 스니퍼, AST 복원기, SSL Pinning, 중고거래 플랫폼 보안 재구현 |
| 논문 | 에이전틱 코딩 도구 신뢰 경계 분석 (심사 중) |

## 1. 버그바운티 대상이 AI 코딩 도구에 몰림

### 부족한 부분

CVE가 나온 건과 제보한 건 대부분이 AI 코딩 도구 쪽에 몰려 있다. 웹 서비스나 다른 분야의 소프트웨어에서는 아직 성과가 적다.

### 부족했던 이유

논문 주제가 에이전틱 코딩 도구의 신뢰 경계여서 이 분야를 오래 들여다봤고, Continue에서 경로 검사 문제를 찾은 뒤에는 같은 유형을 다른 AI 코딩 도구에서 찾는 방식으로 이어 갔다. 이미 아는 공격면을 비슷한 대상에 반복해서 적용한 셈이라 분석 범위가 넓어지지 않았다.

### 채울 방법

- 웹 서비스, 일반 오픈소스 등 AI 코딩 도구 밖의 대상으로 분석 범위 확대
- 공개 전인 제보는 공개되면 건별로 글 작성

## 2. CTF 대회 문제가 어려움

### 부족한 부분

워게임은 꾸준히 풀고 있지만 대회 문제는 아직 어렵게 느껴진다. 정해진 시간 안에 처음 보는 유형을 푸는 경험이 부족하고, 대회 중에 끝까지 풀지 못한 문제도 있다.

### 부족했던 이유

지금까지 푼 문제는 입문 단계 워게임과 동아리 과제가 많았다. 워게임은 시간 제한이 없어서 막히면 검색하거나 풀이를 찾아보며 넘어갔고, 개념을 정확히 잡지 않은 채 문제부터 푸는 경우가 많았다. 그래서 처음 보는 유형을 만났을 때 어디서부터 볼지 스스로 정하는 연습이 덜 됐다.

KISIA 예선에서 함수 이름도 문자열 단서도 없는 정적 링크 바이너리를 만났을 때 이게 드러났다. 입문 문제에서 쓰던 문자열 검색 방식이 통하지 않았고, 도구 선택과 기본 상수 확인 같은 습관이 잡혀 있지 않아 시간을 많이 썼다.

### 채울 방법

- 대회에 꾸준히 참가하고, 풀지 못한 문제는 대회가 끝난 뒤 다시 풀어 기록
- 워게임도 시간을 정해 두고 풀어서 대회와 비슷한 조건으로 연습
- 풀이를 보기 전에 어디까지 확인했는지 먼저 정리하고, 풀이를 본 뒤 막힌 지점 기록
- stripped 바이너리는 함수 경계 분석 도구로 먼저 열고, 상수는 헤더에서 확인

## 3. 공모전, 자격증 기록이 적음

### 부족한 부분

자격증이 없고 공모전에 나간 기록도 별로 없다.

### 부족했던 이유

취약점 분석과 제보, 논문처럼 기간이 긴 프로젝트에 시간을 주로 써서 시험이나 공모전 일정을 따로 챙기지 않았다. 결과물이 블로그 글과 CVE로만 남다 보니 객관적으로 실력을 보여 줄 기록이 적다.

### 채울 방법

- 보안 관련 공모전 일정을 미리 정리해 두고 참가
- 지금 공부하는 분야와 겹치는 자격증부터 준비
