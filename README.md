# Quokka's Nest

mallangquokka의 공부 기록장. Astro로 만들고 GitHub Actions로 GitHub Pages에 배포합니다.

## 글 쓰기

`src/content/posts/`에 Markdown 파일을 추가합니다.

```yaml
---
title: "글 제목"
date: 2026-11-26
category: ctf   # dev, ctf, bugbounty, docs, paper, cert
tags: [pwnable]
summary: 목록에 보일 한 줄 요약
---
```

## 로컬에서 보기

```bash
npm install
npm run dev
```
