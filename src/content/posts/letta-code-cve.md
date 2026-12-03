---
title: "Letta Code 경로 검사 우회 CVE"
date: 2026-12-03
category: bugbounty
tags: [cve, ai-security, path-traversal, letta]
summary: Letta Code 0.34.39에서 권한 검사와 파일 도구가 경로를 다르게 해석해 작업 폴더 밖 파일을 읽고 쓸 수 있는 취약점. CVE-2026-142485.
links:
  - label: "VulDB: VDB-447951 (CVE-2026-142485)"
    href: https://vuldb.com/vuln/447951
  - label: "Letta Code 저장소"
    href: https://github.com/letta-ai/letta-code
  - label: "관련 글: Continue VS Code 확장 CVE 5건"
    href: https://mallangmollangquokka.github.io/posts/continue-cve/
---

[Letta Code](https://github.com/letta-ai/letta-code)(`@letta-ai/letta-code`) 0.34.39에서 찾은 경로 검사 우회 취약점이다. VulDB에 제보해서 CVE-2026-142485(VDB-447951)를 받았다.

| 항목 | 내용 |
|---|---|
| 대상 | Letta Code 0.34.39 (commit `df234ac`) |
| 유형 | Path Traversal (CWE-22), 권한 검사 우회 (CWE-863) |
| CVE | [CVE-2026-142485](https://vuldb.com/vuln/447951) |

## 원인

Letta Code는 파일 도구를 실행하기 전에 권한 검사에서 경로가 작업 폴더 안인지 확인한다. 그런데 권한 검사와 파일 도구가 같은 경로를 서로 다르게 해석한다.

- 권한 검사: 입력받은 경로를 작업 폴더 기준으로 이어 붙여서 판단하고, `~`, `$HOME` 같은 변수를 풀지 않으며 심볼릭 링크도 따라가지 않음
- 파일 도구: `~`, `$HOME`, `${VAR}`를 실제 경로로 바꾼 뒤 파일을 열고, 심볼릭 링크도 따라감

이 때문에 `$HOME/.ssh/id_rsa`는 권한 검사에서 `<작업 폴더>/$HOME/.ssh/id_rsa`로 보여 작업 폴더 안이라고 판단되지만, 파일 도구는 실제 홈 디렉터리의 키 파일을 읽는다. 작업 폴더 안에 바깥 파일을 가리키는 심볼릭 링크가 있을 때도 같은 방식으로 검사를 통과한다.

## 영향

- 기본 모드에서 별도 허용 규칙 없이 홈 디렉터리의 SSH 키, 클라우드 자격 증명 등 읽기 가능
- 작업 폴더 쓰기를 허용해 둔 경우 심볼릭 링크를 통해 `~/.ssh/authorized_keys` 같은 바깥 파일 덮어쓰기 가능
- 사용자가 걸어 둔 읽기 차단 규칙(`deny Read(~/.ssh/**)`)도 같은 이유로 적용되지 않음

Discord, Slack 같은 채널 봇도 기본 모드로 동작해서, 봇과 대화할 수 있는 사용자라면 봇이 돌아가는 서버의 파일을 읽어 오게 할 수 있다.

## 수정 방향

권한 검사 전에 파일 도구와 똑같이 변수를 풀고 `fs.realpath`로 실제 경로를 구한 뒤, 그 경로로 작업 폴더 안인지 판단해야 한다. 파일 도구 안에서도 경로를 바꾼 뒤 한 번 더 검사하면 좋다.

## 제보 과정

- SECURITY.md에 적힌 support@letta.com으로 먼저 비공개 제보, 응답 없음
- 2026년 12월 3일: VulDB에 제보, CVE-2026-142485 배정

Continue 때와 원인이 비슷한데, 둘 다 경로를 검사하는 쪽과 파일을 여는 쪽의 기준이 달라서 생긴 문제다.
