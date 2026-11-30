---
title: "중고거래 플랫폼 보안 재구현 (secure-coding)"
date: 2026-07-24
category: dev
tags: [flask, socket-io, sqlite, owasp, secure-coding]
summary: Flask로 중고거래 플랫폼을 만들고 OWASP Top 10 기준으로 기능마다 보안 점검을 했다.
repo: https://github.com/mallangmollangquokka/secure-coding
links:
  - label: "배포 사이트 (Render 무료 티어, 첫 접속 최대 1분)"
    href: https://secure-coding-second-market.onrender.com
  - label: "GitHub 저장소"
    href: https://github.com/mallangmollangquokka/secure-coding
---

2026년 6월부터 7월까지 만든 중고거래 플랫폼이다. Python, Flask, Socket.IO, SQLite로 만들었고 Render에 배포해 뒀다.

## 기능

- 회원가입, 로그인
- 상품 등록과 거래
- 송금
- 1:1 채팅, 전체 채팅
- 신고 누적 시 자동 조치
- 관리자 기능

## 만든 과정

AI에게 코드를 바로 짜게 하지 않고 설계 문서를 먼저 썼다.

1. 설계 문서 작성. DB 구조와 기능별 요구사항 정리
2. 설계 문서대로 구현
3. OWASP Top 10 기준 보안 체크리스트 작성, 기능마다 대조
4. 새 환경에서 처음부터 다시 실행해 보며 설정 누락 수정

## 적용한 방어

- 기능마다 서버에서 로그인 여부와 권한 확인
- CSRF, XSS 방어
- 세션 관리
- Rate limiting, audit log
- 비밀번호 재사용 방지

## 배포

Render 무료 티어라서 15분 동안 요청이 없으면 서버가 잠든다. 그래서 처음 접속할 때는 1분 정도 걸릴 수 있다.
