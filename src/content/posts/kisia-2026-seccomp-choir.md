---
title: "2026 KISIA 정보보호 경진대회 예선: Seccomp Choir 분석 기록"
date: 2026-08-09
category: ctf
tags: [reversing, seccomp, static-binary, kisia, ctf]
links:
  - label: "관련 글: 리버싱 입문 워게임 풀이"
    href: https://mallangmollangquokka.github.io/posts/reversing-wargames/
summary: 예선 중 풀지 못한 리버싱 문제 Seccomp Choir에서 확인한 사실, 세운 가설, 틀렸던 판단.
---

2026 KISIA 정보보호 경진대회 예선에서 대회 중에 풀지 못한 리버싱 문제다. 분석하면서 정리해 둔 기록을 옮겼다.

## 문제

> Eight voices enter one at a time. The kernel decides whether each voice belongs in the choir.

`./choir '<flag>'`로 실행하면 맞을 때 `correct`, 틀리면 `nope`이 나오고, 아무 출력 없이 끝나거나 크래시가 날 때도 있다. 바이너리는 정적 링크에 stripped된 x86-64 ELF다.

## 확인한 사실

- 커스텀 섹션 `.choir` (0x405260, 11,112바이트)
  - 0~7바이트: 매직 `"CHOIRB01"`
  - 8~11바이트: `1` (버전으로 추정)
  - 12~15바이트: `8` (voice 개수로 추정, 문제 설명의 "eight voices"와 일치)
  - 24바이트부터: 엔트로피가 높은 페이로드 11,088바이트
- `.rodata`의 `"choir/next/v1"`, `"choir/tag/v1"`, `"choir/stream/v1"`, `"choir/master/v1"` 문자열. BLAKE3 계열 `derive_key`의 도메인 분리 문자열과 비슷한 형식
- `0x405180`부터 32바이트에 0~31이 한 번씩 나오는 순열. de Bruijn 기반 ctz 룩업 테이블로 추정

## 세웠던 가설

1. 문제 이름처럼 seccomp 필터가 입력 조각마다 맞는지 판정하는 오라클 구조
2. range coder나 BLAKE3 기반으로 페이로드를 디코딩하는 구조 (분석할수록 신뢰도가 떨어짐)
3. 64바이트 입력에서 나는 크래시에 단서가 있음

## 틀렸던 판단

- `objdump --start-address`로 임의 주소부터 잘라서 디스어셈블했다. x86은 명령어 길이가 가변이라 시작점이 어긋나면 전혀 다른 명령어로 읽히는데, 이런 일이 여러 번 있었다. radare2(`r2 -A`)로 함수 경계를 자동 분석하고 나서야 일부를 바로잡았다.
- `prctl` 두 번째 인자 `0x26`을 `PR_SET_SECCOMP`로 착각한 채 여러 턴을 진행했다. `0x26`(38)은 `PR_SET_NO_NEW_PRIVS`이고 `PR_SET_SECCOMP`는 `0x16`(22)이다.
- seccomp 전에 사전 관문이 있다고 보고 바이너리를 네 번 패치했다. strace를 다시 보니 그런 추가 syscall은 없어서 패치본은 다 버렸다.
- `0x403feb`가 strlen이라는 관찰과, 같은 주소가 길이 64에서 NULL로 튀는 공유 에필로그라는 관찰이 서로 맞지 않았다. 이 모순은 끝내 풀지 못했다.

## 다음에 할 것

- 패치본은 빼고 원본 `choir`로만 분석
- `0x403feb` 관찰 사이의 모순 먼저 해결
- 정적 stripped 바이너리는 처음부터 함수 경계 분석 도구로 열기
- `prctl` 같은 상수는 기억 말고 헤더에서 확인
