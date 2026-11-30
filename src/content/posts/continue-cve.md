---
title: "Continue VS Code 확장 CVE 5건"
date: 2026-11-25
category: bugbounty
tags: [cve, ai-security, vscode, continue]
summary: Continue 2.0.0 ~ 2.1.0에서 찾은 취약점 5건과 제보 과정.
repo: https://github.com/mallangmollangquokka/continue-cve-2026
links:
  - label: "GitHub: continue-cve-2026 (취약점별 분석)"
    href: https://github.com/mallangmollangquokka/continue-cve-2026
  - label: "Continue 저장소"
    href: https://github.com/continuedev/continue
---

[Continue](https://github.com/continuedev/continue) VS Code 확장 2.0.0 ~ 2.1.0에서 찾은 취약점 다섯 건이다.

| CVE | 내용 | CVSS 3.1 |
|---|---|---|
| [CVE-2026-133694](https://github.com/mallangmollangquokka/continue-cve-2026/blob/main/CVE-2026-133694.md) | 채팅에 뜬 Mermaid 다이어그램 노드를 한 번 클릭하면 명령 실행 (`command:` URI) | 6.3 |
| [CVE-2026-133695](https://github.com/mallangmollangquokka/continue-cve-2026/blob/main/CVE-2026-133695.md) | 워크스페이스 `@docs` 설정을 통한 SSRF | 5.0 |
| [CVE-2026-133696](https://github.com/mallangmollangquokka/continue-cve-2026/blob/main/CVE-2026-133696.md) | 워크스페이스 `data` 블록이 코드와 프롬프트를 외부 주소로 전송 | 4.3 |
| [CVE-2026-133693](https://github.com/mallangmollangquokka/continue-cve-2026/blob/main/CVE-2026-133693.md) | 편집 도구가 `../`나 심볼릭 링크로 워크스페이스 밖 파일 수정 | 3.3 |
| [CVE-2026-133697](https://github.com/mallangmollangquokka/continue-cve-2026/blob/main/CVE-2026-133697.md) | 워크스페이스 모델 블록이 전역 API 키를 읽음 | 2.8 |

CVSS 점수는 CNA가 부여한 공식 점수다.

## 공통 원인

대부분 원인이 같은데, `.continue/` 설정 블록이나 파일 경로, 모델이 렌더링하는 Markdown처럼 저장소 쪽에서 정할 수 있는 값이 사용자 본인 설정과 똑같이 신뢰받는다. 그래서 악성 저장소를 열거나 그 안에서 AI에게 작업을 시키기만 해도 공격이 된다.

## 제보 과정

- 2026년 10월: security@continue.dev로 비공개 제보, 응답 없음
- 2026년 11월 20일: CVE 공개
- 2026년 11월 25일: 분석 글 공개

전체 PoC 코드는 수정 버전이 나온 뒤에 올릴 예정이고, 취약점별 분석은 [저장소](https://github.com/mallangmollangquokka/continue-cve-2026)에 있다.
