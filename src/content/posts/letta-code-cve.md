---
title: "Letta Code 경로 검사 우회 CVE"
date: 2026-12-03
category: bugbounty
tags: [cve, ai-security, path-traversal, letta, open-source]
summary: Letta Code 0.34.39에서 권한 검사와 파일 도구가 경로를 다르게 해석해 작업 폴더 밖 파일을 읽고 쓸 수 있는 취약점. CVE-2026-142485.
links:
  - label: "VulDB: VDB-447951 (CVE-2026-142485)"
    href: https://vuldb.com/vuln/447951
  - label: "Letta Code 저장소"
    href: https://github.com/letta-ai/letta-code
  - label: "관련 글: Continue VS Code 확장 CVE 5건"
    href: https://mallangmollangquokka.github.io/posts/continue-cve/
---

오픈소스 AI 코딩 에이전트 [Letta Code](https://github.com/letta-ai/letta-code)(`@letta-ai/letta-code`) 0.34.39에서 찾은 경로 검사 우회 취약점이다. 제조사에 먼저 알렸지만 응답이 없어서 VulDB에 제보했고, CVE-2026-142485(VDB-447951)를 받았다.

| 항목 | 내용 |
|---|---|
| 대상 | Letta Code 0.34.39 (commit `df234ac`) |
| 유형 | Path Traversal (CWE-22), 권한 검사 우회 (CWE-863) |
| 영향 | 작업 폴더 밖 파일 읽기, 심볼릭 링크를 통한 바깥 파일 덮어쓰기 |
| CVE | [CVE-2026-142485](https://vuldb.com/vuln/447951) |
| 공식 심각도 | CVSS 3.1 4.3 Medium, CVSS 4.0 5.3 Medium (VulDB 부여) |
| 영향 버전 | 0.34.77 이하 (VulDB 기준) |

## 1. 타겟 선정

Continue에서 경로 검사와 실제 파일 접근이 어긋나는 문제를 찾은 뒤, 같은 종류의 AI 코딩 에이전트에도 비슷한 문제가 있는지 보고 싶었다. Letta Code는 소스가 공개돼 있고, 도구 실행 전에 허용 여부를 판단하는 권한 엔진을 자체 구현하고 있어서 같은 지점을 확인하기 좋았다.

SECURITY.md를 보니 예전 Python 서버(`letta`)는 지원이 끝나 범위 밖이었다. 그래서 현재 지원하는 TypeScript 구현인 `letta-code`만 대상으로 잡았다.

## 2. 분석 방법

AI 에이전트의 파일 도구는 사용자가 허락한 작업 폴더 안에서만 동작해야 한다. 그래서 다음 두 가지를 먼저 비교했다.

1. 권한 검사가 경로를 어떻게 해석하는지 (`src/permissions/*`)
2. 파일 도구(`read`, `write`, `edit`)가 경로를 어떻게 해석하는지 (`src/tools/impl/*`)

두 쪽이 같은 경로를 같은 파일로 보지 않으면, 검사를 통과한 경로가 다른 파일을 가리키게 된다. Continue에서도 이 차이가 원인이었기 때문에 이 부분을 먼저 봤다.

도구 호출 흐름은 아래 순서로 따라갔다.

```
tools/manager.ts:1067   checkPermissionWithHooks(toolName, rawArgs)   ← 원본 경로로 검사
  permissions/checker.ts:251   buildPermissionQuery → extractFilePath (가공 없이 반환)
  permissions/checker.ts:642   isWithinAllowedDirectories = resolve(cwd, raw) + isPathWithin
  permissions/matcher.ts:101   resolveFilePathForMatching = normalize(resolve(cwd, raw))
tools/impl/read.ts:244   expandFilePath(file_path) → fs 읽기       ← 경로를 펼친 뒤 접근
tools/impl/write.ts:20, edit.ts:144   expandFilePath → fs 쓰기
```

## 3. 취약점 분석

권한 검사와 파일 도구가 같은 경로를 서로 다르게 해석한다.

| | 권한 검사 | 파일 도구 |
|---|---|---|
| `~` | 풀지 않음 | 홈 디렉터리로 바꿈 |
| `$HOME`, `${VAR}` | 풀지 않음 | 환경 변수 값으로 바꿈 |
| 심볼릭 링크 | 따라가지 않음 (`realpath` 없음) | `fs`가 따라감 |
| 경로를 바꾼 뒤 재검사 | 해당 없음 | 없음 |

예를 들어 `$HOME/.ssh/id_rsa`를 읽으라고 하면 권한 검사는 이 경로를 `<작업 폴더>/$HOME/.ssh/id_rsa`로 보고 작업 폴더 안이라고 판단한다. 파일 도구는 `$HOME`을 실제 홈 디렉터리로 바꿔서 진짜 SSH 키를 읽는다.

읽기와 쓰기는 검사 방식이 달라서 영향도 다르다.

- 읽기: 기본 모드(`standard`)에서 작업 폴더 안 읽기는 규칙 없이 자동 허용된다(`checker.ts:525`). 경로만으로 판단하므로 `.ssh` 같은 점 파일도 통과
- 쓰기: 사용자가 `Write(<cwd>/**)` 같은 허용 규칙을 둬야 하고, 이 규칙은 `minimatch` 기본 옵션이라 점 파일에는 맞지 않음. `$HOME/evil` 같은 일반 파일은 쓸 수 있지만 `~/.bashrc`는 막힘
- 심볼릭 링크: 작업 폴더 안의 `docs`가 바깥 `.ssh`를 가리키면 규칙은 `docs/authorized_keys`라는 이름만 보고 허용하므로 점 파일도 덮어쓰기 가능
- 차단 규칙: `deny Read(~/.ssh/**)`를 걸어도 검사 쪽 경로가 `<작업 폴더>/$HOME/...`라서 규칙이 적용되지 않음

Discord, Slack 같은 채널 봇도 기본 모드로 동작해서, 봇과 대화할 수 있는 사용자라면 봇이 돌아가는 서버의 파일을 읽어 오게 할 수 있다. 봇은 허용된 사용자와만 대화하도록 설정돼 있어서 아무나 공격할 수 있는 건 아니다.

## 4. 익스플로잇

저장소의 권한 검사 함수와 경로 처리 함수를 commit `df234ac` 원본에서 복사해서, 가짜 홈 디렉터리와 가짜 키 파일만 있는 임시 환경에서 실행하는 PoC를 두 개 만들었다.

첫 번째 PoC는 `$HOME`, `~`, `${HOME}` 경로로 읽기와 쓰기, 차단 규칙을 시험한다.

![경로 검사 우회 PoC 결과](/images/posts/letta-poc-read.png)
*읽기 3건 우회 성공, 점 파일이 아닌 경로 쓰기 우회, `~/.bashrc` 쓰기는 차단, deny 규칙 2건 우회*

`~/.bashrc`처럼 막힌 경우도 결과에 같이 나오게 했다.

두 번째 PoC는 신뢰할 수 없는 저장소 안에 바깥 `.ssh`를 가리키는 심볼릭 링크 `docs`를 만들고, 그 링크를 통해 읽고 쓴다.

![심볼릭 링크 PoC 결과](/images/posts/letta-poc-symlink.png)
*`docs/id_rsa`로 바깥 키를 읽고, `docs/authorized_keys`로 바깥 `authorized_keys`를 공격자 키로 덮어씀*

`authorized_keys`가 `LEGIT-owner-key`에서 `ATTACKER-KEY`로 바뀐 것을 확인했다. 실제 홈 디렉터리라면 공격자가 그 키로 SSH 접속을 할 수 있다.

PoC는 함수 단위로 재현한 것이고, 실행 중인 Letta 인스턴스에 연결해서 끝까지 돌린 것은 아니다. 보고서에도 이 점을 적고 최종 확인 방법을 같이 넣었다.

## 5. 수정 방향

권한 검사 전에 파일 도구와 똑같이 `~`, `$HOME`, `${VAR}`를 풀고 `fs.realpath`로 실제 경로를 구한 뒤, 그 경로로 작업 폴더 안인지 판단해야 한다. 아직 없는 파일을 만들 때는 존재하는 가장 가까운 상위 폴더를 `realpath`로 구하면 된다. 저장소의 `sandbox-policy.ts`에 이미 이 방식이 있다. 파일 도구 안에서도 경로를 바꾼 뒤 한 번 더 검사하면 좋다.

## 6. 제보

- SECURITY.md에 적힌 support@letta.com으로 비공개 제보, 응답 없음
- 2026년 12월 3일: VulDB에 제보, CVE-2026-142485 배정 ("vendor was contacted early … did not respond")

CVSS는 보고서에서 읽기 7.7(`AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:N/A:N`), 쓰기 8.3으로 제시했다. VulDB는 읽기 영향만 반영해 CVSS 3.1 4.3(`AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:N/A:N`), CVSS 4.0 5.3으로 Medium을 부여했다.

Continue 때와 원인이 비슷한데, 둘 다 경로를 검사하는 쪽과 파일을 여는 쪽의 기준이 달라서 생긴 문제다.
