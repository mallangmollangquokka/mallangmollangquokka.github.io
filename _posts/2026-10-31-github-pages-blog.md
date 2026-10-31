---
title: "GitHub Pages + Jekyll로 블로그 만들기"
categories: [블로그/기술문서]
tags: [github-pages, jekyll, minimal-mistakes]
---

## GitHub Pages란?

GitHub Pages는 GitHub 저장소의 파일을 그대로 정적 웹사이트로 호스팅해 주는 무료 서비스입니다.
`<username>.github.io` 라는 이름으로 저장소를 만들면 `https://<username>.github.io` 주소로 바로 접속할 수 있습니다.

GitHub Pages는 **Jekyll**을 기본으로 지원해서, Markdown으로 글을 쓰고 push하면 GitHub가 알아서 HTML로 빌드해 줍니다.

## 구성

이 블로그는 [Minimal Mistakes](https://github.com/mmistakes/minimal-mistakes) 테마를 `remote_theme`으로 불러와 사용합니다.

```yaml
# _config.yml
remote_theme: "mmistakes/minimal-mistakes@4.26.2"
minimal_mistakes_skin: "dirt"
locale: "ko-KR"
plugins:
  - jekyll-remote-theme
  - jekyll-include-cache
  - jekyll-paginate
```

| 경로 | 역할 |
|---|---|
| `_config.yml` | 사이트 전역 설정 (제목, 작성자, 플러그인) |
| `_posts/` | 글 (`YYYY-MM-DD-제목.md`) |
| `_pages/` | About, 카테고리 페이지 |
| `_data/navigation.yml` | 상단 메뉴와 사이드바 카테고리 |
| `assets/css/main.scss` | 폰트(Pretendard)·색상 커스터마이징 |

## 카테고리 나누기

글 머리말(front matter)에 카테고리를 적고,

```yaml
---
title: "글 제목"
categories: [CTF/Wargame]
tags: [pwnable, bof]
---
```

카테고리마다 `layout: category` 페이지를 하나씩 만들어 사이드바에 연결했습니다.

```yaml
---
title: "🚩 CTF/Wargame"
layout: category
permalink: /categories/ctf/
taxonomy: "CTF/Wargame"
---
```

## 배포

```bash
git add .
git commit -m "post: 새 글"
git push
```

push 후 1~2분 정도 지나면 GitHub Actions의 `pages-build-deployment`가 끝나고 사이트에 반영됩니다.
