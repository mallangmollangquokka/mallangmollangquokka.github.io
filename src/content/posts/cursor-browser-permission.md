---
title: "Cursor 내장 브라우저 권한 자동 허용 분석"
date: 2026-10-08
category: bugbounty
tags: [cursor, electron, closed-source, privacy, ai-security]
summary: 소스가 공개되지 않은 Cursor 3.23.23 데스크톱 앱에서 내장 브라우저가 모든 사이트에 카메라, 마이크, 위치 권한을 확인 없이 주는 문제를 분석하고 제보했다. 결과는 duplicate.
links:
  - label: "Cursor 포럼: 2.0.69 내장 브라우저 마이크 차단 (회귀 근거)"
    href: https://forum.cursor.com/t/cursor-integrated-browser-does-not-grant-microphone-access/142237
  - label: "Electron 보안 체크리스트 #5 (권한 요청 처리)"
    href: https://www.electronjs.org/docs/latest/tutorial/security#5-handle-session-permission-requests-from-remote-content
  - label: "관련 글: Letta Code 경로 검사 우회 CVE"
    href: https://mallangmollangquokka.github.io/posts/letta-code-cve/
---

AI 코드 편집기 Cursor의 데스크톱 앱 3.23.23에서, 내장 브라우저가 어떤 사이트에든 카메라, 마이크, 위치, 알림 권한을 확인 창 없이 주는 문제를 찾았다. HackerOne의 Cursor 프로그램에 제보했고, 먼저 접수된 제보와 같은 건이라 duplicate로 끝났다.

| 항목 | 내용 |
|---|---|
| 대상 | Cursor 데스크톱 3.23.23 (VS Code 1.128.0 기반), Windows 11 |
| 구성 요소 | 에이전트 창의 내장 브라우저 (Electron) |
| 유형 | 권한 요청 처리에서 출처 검사 누락 |
| 제보 | HackerOne #4094452, duplicate (#3872671) |

## 1. 타겟 선정

Cursor는 소스가 공개되지 않은 상용 프로그램이지만, Electron 앱이라 설치 파일 안의 JavaScript 번들을 읽을 수 있다. 바이너리 전체를 IDA로 보는 것보다 내 수준에서 분석 범위를 정하기 쉬웠다.

Cursor 에이전트는 작업 중에 내장 브라우저로 웹 페이지를 연다. 에이전트가 신뢰할 수 없는 페이지를 열게 되는 경우(프롬프트 인젝션 등) 그 페이지가 무엇을 할 수 있는지가 중요하다고 보고, 내장 브라우저를 분석 대상으로 정했다.

Cursor 포럼에서 2.0.69 버전의 내장 브라우저가 마이크 접근을 막는다는 글을 찾았는데, Cursor 팀원이 프롬프트 인젝션 피해를 줄이려고 일부러 막은 것이라고 답해 두었다. 최신 버전에서도 이 제한이 유지되는지 확인하는 것부터 시작했다.

## 2. 분석 방법

정적 분석과 동적 분석을 같이 했다.

- 정적 분석: 설치된 앱의 `resources/app/out/main.js`에서 Electron 권한 처리 함수(`setPermissionRequestHandler`, `setPermissionCheckHandler`)를 검색해 어떤 조건으로 허용하는지 확인
- 동적 분석: 권한을 요청하는 테스트 페이지를 로컬 서버로 띄우고 Cursor 내장 브라우저와 Edge에서 각각 열어 결과 비교

Electron 앱에서 웹 페이지의 권한 요청은 결국 이 두 함수가 결정한다. 그래서 번들 전체를 읽는 대신 이 함수가 등록되는 부분을 먼저 찾았다.

## 3. 취약점 분석

번들에서 찾은 권한 처리 코드는 아래와 같다.

```js
KE = new Set(["pointerLock","clipboard-sanitized-write",
              "media","geolocation","notifications","fullscreen",
              "local-network","loopback-network","local-network-access"]);
g.setPermissionRequestHandler((_, v, k) => k(KE.has(v)));
g.setPermissionCheckHandler((_, v) => KE.has(v));
```

권한 이름이 목록에 있으면 무조건 허용한다. 요청한 페이지의 주소(`requestingUrl`)와 최상위 프레임인지(`isMainFrame`)를 담은 `details` 인자는 읽지 않는다. 그래서 다음 문제가 생긴다.

- 어떤 사이트든 같은 권한을 받음
- 신뢰하는 페이지 안에 들어간 광고나 위젯 `<iframe>`도 같은 권한을 받음
- 사용자에게 확인 창이 뜨지 않음

Electron 보안 가이드는 이 함수에서 요청한 출처를 확인하라고 권장한다. 같은 번들 안의 preload 스크립트에는 Okta, Microsoft 같은 로그인 서비스 도메인 목록이 있어서, 출처별로 권한을 다르게 다루려는 코드는 있었다. 하지만 권한을 주는 메인 프로세스에서는 출처를 보지 않는다.

## 4. 익스플로잇

테스트 페이지는 열리자마자 `navigator.permissions.query`로 권한 상태를 확인하고, 알림 권한 요청과 위치 조회를 한다. 카메라와 마이크(`getUserMedia`)는 안전을 위해 버튼을 눌렀을 때만 요청하게 했다.

Cursor 내장 브라우저에서 `127.0.0.1:8799`를 열었다.

![Cursor 내장 브라우저에서 테스트 페이지를 연 화면](/images/posts/cursor-browser-full.png)
*Cursor 에이전트 창 오른쪽의 내장 브라우저. 확인 창 없이 모든 항목이 granted*

![권한 확인 결과](/images/posts/cursor-browser-granted.png)
*위치, 카메라, 마이크, 알림, 로컬 네트워크 모두 granted. 위치 조회 성공, 버튼을 누르자 카메라와 마이크도 확인 없이 열림*

카메라가 켜질 때 웹캠 LED도 켜져서 카메라가 동작한 것을 확인했다.

같은 주소를 Edge에서 열면 카메라, 마이크, 알림은 `prompt` 상태이고, 버튼을 누르면 허용 여부를 묻는 창이 뜬다.

![Edge에서 같은 페이지를 연 화면](/images/posts/cursor-edge-prompt.png)
*Edge는 카메라와 마이크 사용 전에 확인 창을 띄움*

Edge에서 한 번 허용했기 때문에 Cursor도 이전 결정을 기억한 것일 수 있다는 반론이 나올 수 있다. 그래서 한 번도 연 적 없는 다른 포트(`8801`)로 다시 시험했다.

![새 출처에서 다시 시험한 결과](/images/posts/cursor-new-origin.png)
*처음 여는 `127.0.0.1:8801`에서도 모든 권한이 확인 없이 허용됨*

권한 처리 함수에는 사이트별 결정을 저장하는 부분이 없어서, 요청할 때마다 이름만 보고 허용한다는 정적 분석 결과와 맞았다.

## 5. 영향과 한계

- 내장 브라우저에서 열린 페이지가 확인 없이 카메라, 마이크로 녹화하고 정확한 위치를 읽을 수 있음
- 에이전트가 프롬프트 인젝션으로 악성 페이지를 열면 2.0에서 막으려던 상황이 다시 생김
- 에이전트가 페이지를 여는 것을 사용자가 승인해도, 그 승인은 카메라 사용 승인이 아님

한계도 같이 적었다. 페이지가 내장 브라우저에서 열려야 하고, 카메라와 마이크는 운영체제가 Cursor에 장치 권한을 줬을 때만 동작한다. 위치와 알림은 이 제한이 없다. 로컬 네트워크 권한은 SSO 로그인 때문에 의도한 것일 수 있어서 제보 근거에서는 뺐다.

CVSS는 6.5(`AV:N/AC:L/PR:N/UI:R/S:U/C:H/I:N/A:N`)로 제시했다.

## 6. 수정 방향

- 두 권한 처리 함수에서 `details.requestingUrl`, `details.isMainFrame`을 확인하고 하위 프레임은 기본 거부
- 일반 웹 페이지의 `media`, `geolocation`, `notifications`는 거부하거나 출처별로 확인 창 표시
- SSO 때문에 로컬 네트워크 접근이 필요하면 로그인 서비스 출처로 제한

## 7. 제보

- 2026년 10월 7일: HackerOne의 Cursor 프로그램에 보고서, PoC 서버 코드, 영상 3개(Cursor 8799, Edge 비교, Cursor 8801) 제출 (#4094452)
- 같은 날 50분 뒤: 먼저 접수된 #3872671과 같은 문제라며 duplicate로 종료

![HackerOne duplicate 처리 답변](/images/posts/cursor-hackerone-duplicate.png)
*카메라, 마이크, 위치, 알림 권한을 출처별 확인 없이 허용한다는 내용과 PoC 동작이 이전 제보와 같다는 답변*

답변에 내 PoC의 `getUserMedia()`, 위치 조회, 카메라 LED 내용이 이전 제보와 같다고 적혀 있어서, 분석한 내용 자체는 맞았다. 다른 사람이 먼저 찾은 건이었다.
