---
title: "Space_Alone 워게임 1~7장 풀이"
date: 2026-11-26
category: ctf
tags: [pwnable, bof, got-overwrite, ret2libc, ret2dlresolve, pwntools]
summary: 스택 BOF에서 시작해 셸코드, ROP, GOT 덮어쓰기, ret2dlresolve까지 Space_Alone 1~7장 기록.
links:
  - label: "문제: hspace-io/Space_Alone"
    href: https://github.com/hspace-io/Space_Alone
  - label: "네이버 블로그: reversing 공부 4 - 호출 규약 기반 함수 호출/리턴"
    href: https://blog.naver.com/suj050611/224084008697
  - label: "네이버 블로그: 컴퓨터 구조 실습 (.c 파일 → 기계어, PLT/GOT)"
    href: https://blog.naver.com/suj050611/224329655630
---

Space_Alone은 VirtualBox VM에서 푸는 단계형 워게임으로, 장마다 setuid 바이너리가 하나 있고 이걸 익스플로잇하면 다음 장 계정의 셸을 얻는다. 2026년 11월 14일에 시작해 지금 7장까지 풀었다. 시스템 해킹은 이 워게임이 처음이라 앞 장들은 개념을 먼저 익히면서 풀었다.

장별 비밀번호와 완성된 익스플로잇은 적지 않고, 보호 기법과 쓴 방법만 정리했다.

## 앞 장들

| 단계 | 핵심 개념 |
|---|---|
| 시작 | 입력 길이 검사가 없어 옆 변수까지 덮이는 기본 BOF |
| 1장 | 32비트, NX 꺼짐. `gets` BOF로 리턴 주소를 덮고 스택에 올린 셸코드로 점프 |
| 2장 | 바이너리 안에 있는 함수로 리턴 주소를 돌리는 ret2win |
| 3장 | 64비트, NX 켜짐. `pop rdi` 가젯으로 인자를 넣고 libc 주소를 구해 `system`을 부르는 ROP |

1장은 주소 때문에 오래 걸렸다. gdb 안에서는 되는데 밖에서 실행하면 segmentation fault가 났다. gdb는 환경변수를 더 얹어서 실행하기 때문에 실제 실행과 스택 주소가 조금씩 다르다. 주소 하나에 딱 맞추지 않고 NOP sled로 여유를 두는 이유를 이때 알았다.

리턴 주소까지 거리는 `aaaabbbbcccc...` 패턴 문자열을 넣고 크래시가 난 EIP 값으로 구했다. 64비트로 넘어간 3장에서는 `system`을 부르기 전에 스택을 16바이트로 맞추느라 `ret` 가젯을 하나 더 넣어야 했다.

## 5장 `ips`: strncmp@got를 system으로 덮기

2026년 11월 17일에 풀었다.

| 보호 기법 | 상태 |
|---|---|
| PIE | 꺼짐 |
| Canary | 켜짐 |
| 쓸 만한 가젯 | `pop rdi` 없음, csu 없음 |
| 바이너리 안에 있는 것 | `system@plt`, `"/bin/sh"` |

canary는 `printf("Your account: %s", username)`로 뽑았다. `username`을 꽉 채우고 `passwd`로 canary 첫 바이트(항상 `\x00`)만 덮으면 `%s`가 멈추지 않고 canary까지 출력해서, 나온 7바이트 앞에 `\x00`을 붙이면 된다.

`system("/bin/sh")`를 부르려면 rdi에 인자를 넣어야 하는데, 쓸 가젯이 없었다. 대신 프로그램이 원래 부르는 `strncmp(passwd, ...)`를 이용했다. `strncmp@got`를 `system@plt`로 덮으면 이 호출이 `system(passwd)`가 되고, `passwd`는 내가 넣는 값이다.

GOT에 쓰는 건 `read`를 한 번 더 부르는 방식으로 했다. saved rbp는 `strncmp@got + 0x80`으로, 리턴 주소는 `read` 호출 지점으로 덮었다. 이러면 `leave` 뒤에 rbp가 GOT 근처로 옮겨 가고, 다시 실행되는 `read`가 `rbp-0x80` 위치인 `strncmp@got`에 값을 쓴다.

중간에 `read` 한 번이 두 번 보낸 값을 같이 받아 버리는 문제가 있었다. 특정 출력 문구가 나온 뒤에 GOT 값을 보내도록 바꿔서 해결했다.

## 6장 `prob`: ret2libc

일기장 프로그램의 BOF로, canary와 libc 주소를 누출해 base를 구한 뒤 ret2libc로 셸을 얻었다.

## 7장 `got`: ret2dlresolve

2026년 11월 26일에 풀었다.

| 보호 기법 | 상태 |
|---|---|
| PIE | 꺼짐 |
| RELRO | Partial |
| Canary, NX | 켜짐 |
| libc 누출 경로 | 없음 |

쓸 수 있는 건 두 가지였다.

1. `wire[select] = val`: 인덱스 검사가 없는 signed 인덱스 쓰기. `.bss`의 `wire` 배열 기준 앞뒤 어디든 8바이트씩 쓰기 가능
2. `startup()`의 BOF. canary 있음

`wire`에 음수 인덱스를 주면 GOT에 닿아서, `__stack_chk_fail@got`를 `leave; ret` 가젯으로 덮었다. 이러면 canary가 틀려도 프로그램이 죽지 않고 `leave; ret`이 실행되면서 저장된 리턴 주소로 넘어가 ROP가 돈다.

libc 주소는 알 수 없어서 ret2dlresolve를 썼다. 동적 링커가 함수 이름으로 주소를 찾는 과정을 흉내 내는 기법이다. pwntools의 `Ret2dlresolvePayload`로 가짜 구조체를 만들고, 첫 번째 쓰기로 `.bss`에 8바이트씩 넣었다. 그다음 BOF로 `rop.ret2dlresolve(...)`를 실행하니 링커가 `system`을 찾아서 `system("/bin/sh")`를 불렀다.

## 정리

- 보호 기법, 가젯, 누출 경로를 먼저 확인하고 방법 선택
- 5장과 7장 모두 GOT를 덮어 원래 부르던 함수를 바꾸는 방식 (5장은 `system`, 7장은 `leave; ret`)
- canary는 누출 말고도 검사 실패 시 가는 경로를 바꿔서 넘길 수 있음
