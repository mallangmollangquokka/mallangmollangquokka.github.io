---
title: "리버싱 입문 워게임 풀이"
date: 2026-04-06
category: ctf
tags: [reversing, ida, x32dbg, dreamhack, evision]
summary: Dreamhack 입문 문제와 동아리 과제 풀이 과정.
links:
  - label: "네이버 블로그: Reversing공부 (낙서, 시리얼, rev-basic-2)"
    href: https://blog.naver.com/suj050611/224066153745
  - label: "네이버 블로그: reversing 공부 2 (strcmp, 상수 비교)"
    href: https://blog.naver.com/suj050611/224075641961
  - label: "네이버 블로그: 리버싱 워게임 write up (동아리 과제)"
    href: https://blog.naver.com/suj050611/224242812065
  - label: "Dreamhack: rev-basic-2"
    href: https://dreamhack.io/wargame/challenges/16
---

보안 동아리 EVI$ION 리버싱 스터디를 하면서 2025년 11월부터 2026년 4월까지 푼 문제들로, 대부분 Dreamhack 입문 문제다. 정답 문자열은 빼고 어디를 보고 답을 찾았는지만 적었다.

## 1. 그림 위 낙서 지우기

창에 그려진 낙서를 지우면 비밀 코드가 보이는 문제다([Dreamhack #49](https://dreamhack.io/wargame/challenges/49)).

- Import 창에서 Gdip(GDI+)를 따라가니 `BeginPaint → GdipCreateFromHDC → call sub_140002C40 → GdipDeleteGraphics/GdipFree → EndPaint` 순서로 호출하고 있었다.
- 처음엔 이름만 보고 `GdipDeleteGraphics`가 낙서를 그린다고 생각해서 그 앞의 `jz`를 `jmp`로 바꿨는데 변화가 없었다. 그리기가 끝난 뒤 도구를 해제하는 부분이었다.
- 실제로 그리는 함수는 `sub_140002C40`이었고, 안에서 글자 하나씩 그리는 서브콜이 계속 이어졌다. 답답해서 블록을 통째로 밀었더니 정상 코드까지 날아가서, 진짜 코드와 쓰레기가 섞여 있다는 걸 알았다.
- Hex View에서 지울 구간의 처음과 끝을 확인하고 `90`(NOP)으로 덮으니 답이 나왔다.

## 2. 시리얼 맞추기

`Well done`, `You entered a correct serial!`로 가는 분기 위에서 `lstrcmpiA`로 두 문자열을 비교하고 있었다. 옆에 하드코딩된 문자열을 넣어 봤지만 틀렸다. `GetVolumeInformation` 쪽에서 문자열을 한 번 바꾸는 연산이 있었다.

IDA에서 Dump가 열리지 않아서 x32dbg로 `bpx lstrcmpiA`를 걸고, 멈췄을 때 스택을 봤다.

```
[ESP+0] 반환 주소
[ESP+4] lpString1 → 0x00402000 (정답 시리얼)
[ESP+8] lpString2 (내 입력)
```

비교하기 직전에 멈춰서 인자를 보면 연산을 거꾸로 계산하지 않아도 된다.

## 3. rev-basic-2

`call sub_140001000` 다음에 `test eax, eax`, `jz`가 오고 거기서 Correct와 Wrong으로 갈린다. 함수 안에서는 반복할 때마다 `aC`에서 4바이트씩 꺼내 입력 문자와 비교해서, `aC`가 정답 테이블이었다.

함수로 바로 점프가 안 돼서 `View → Open subviews → Functions`에서 검색해 들어갔다.

## 4. strcmp 비교와 상수 비교

한 문제는 `_strcmp` 결과로 분기가 갈려서 따라가자마자 답이 나왔고, 다른 문제는 성공 분기 직전에 부르는 `sub_401AD5`를 디컴파일하니 `if (v9 == 322376503)`가 보였다.

## 5. 동아리 과제: 브릭스 계산기

몇 브릭스인지 입력받아 등급을 주는 프로그램으로, 소스 없이 실행 파일만 있었다. IDA로 열었는데 main을 찾기 어렵고 함수 이름에도 힌트가 없었다. 그래서 문자열 검색으로 flag 출력 부분을 찾아 거꾸로 올라갔다.

```asm
loc_401567:
cmp     [esp+0A0h+var_4], 0
jz      loc_401610
```

`var_4`가 1일 때 성공이고, 위로 올라가니 `var_8`을 인덱스로 도는 루프가 있었다. `movzx`로 입력을 1바이트씩 int로 늘린 뒤 테이블 `unk_404020`의 i번째 값과 XOR해서 비교하는 구조라, 테이블 값을 꺼내 Python으로 XOR을 되돌려 풀었다.
