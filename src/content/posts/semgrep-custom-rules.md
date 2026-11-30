---
title: "Semgrep 커스텀 룰 튜닝"
date: 2026-03-22
category: docs
tags: [semgrep, sast, wordpress, php]
summary: WordPress 플러그인 분석용으로 만든 Semgrep 룰 10개와 각 룰의 한계.
links:
  - label: "네이버 블로그: Semgrep 튜닝 (전체 yml과 실행 화면)"
    href: https://blog.naver.com/suj050611/224225887077
  - label: "이어지는 글: WordPress 플러그인 분석과 제보"
    href: https://mallangmollangquokka.github.io/posts/wordpress-plugin-bac/
---

[WordPress 플러그인을 분석하다가](/posts/wordpress-plugin-bac/) 무료 Semgrep이 탐지를 너무 못 하는 것 같았다. 취약한 코드를 찾아도 입력 필터링이 철저해서 PoC까지 가지 못하는 경우가 많았다. 그래서 2026년 2월 10일부터 20일까지 필터링에 덜 걸릴 만한 유형을 잡는 룰을 추가했다.

룰 초안은 AI의 도움을 받았고, 룰마다 무엇을 잡고 어디서 놓치는지 공부하면서 정리했다.

## taint 모드 기본 구조

```yaml
- id: wp-eval-user-input
  mode: taint
  pattern-sources:
    - pattern: $_GET
    - pattern: $_POST
    - pattern: $_REQUEST
    - pattern: $_COOKIE
  pattern-sinks:
    - pattern: eval($X)
```

source(사용자 입력)에서 sink(위험한 함수)까지 데이터 흐름이 이어지면 매칭되는 방식이다. `$cmd = $_GET['cmd']; eval($cmd);`는 잡히지만 `eval(base64_decode($_GET['cmd']))`처럼 중간에 함수가 끼면 놓칠 수 있다.

## 룰 10개

| # | 룰 | 잡는 것 | 한계 |
|---|---|---|---|
| 1 | `wp-eval-user-input` | 입력 → `eval()` (RCE) | 중간 함수가 끼면 놓침 |
| 2 | `wp-assert-user-input` | 입력 → `assert()` | `assert`도 `eval`처럼 동작 |
| 3 | `wp-preg-replace-e` | `/e` 수정자가 붙은 `preg_replace` | 동적으로 만든 정규식은 못 잡음 |
| 4 | `wp-unserialize-user-input` | 입력 → `unserialize()` (객체 주입) | gadget chain 여부는 모름 |
| 5 | `wp-file-inclusion-user-input` | 입력 → `include`/`require` (LFI/RFI) | |
| 6 | `wp-rest-no-permission-callback` | `permission_callback` 없는 REST 라우트 | `'__return_true'`는 사실상 취약한데 통과 |
| 7 | `wp-ajax-no-auth-check` | 권한·nonce 검사 없는 `wp_ajax_` 핸들러 | 익명 함수, 클래스 메서드는 놓칠 수 있음 |
| 8 | `wp-ajax-nopriv-exposed` | `wp_ajax_nopriv_` 등록 | 단독으로는 취약점이 아니고 sink와 같이 봐야 함 |
| 9 | `wp-missing-nonce-check` | nonce 검증 없이 `$_POST`를 쓰는 함수 (CSRF) | |
| 10 | `wp-sql-query-user-input` | 입력 → `$wpdb->query`/`get_results` | 안전한 코드도 걸리고, 문자열 결합 방식이 다양해 놓치기도 함 |

1~5번은 PHP 일반 룰, 6~10번은 WordPress 전용 룰이다.

## 룰별 메모

`preg_replace`의 `/e`는 taint 없이 무조건 경고하게 했다. 문자열 치환처럼 보여도 치환 결과를 코드로 실행해서 `eval`과 다를 게 없기 때문이다.

`unserialize`는 안에 든 데이터가 믿을 만하면 괜찮은데, 룰은 그런 경우까지 다 잡는다. 사용자 입력이 들어가면 공격자가 객체를 만들고 `__wakeup`, `__destruct` 같은 매직 메서드를 실행할 수 있어서 RCE로 이어질 수 있다.

실제 분석에서는 권한 룰(6~9번)이 특히 쓸모 있었다. 7번 룰은 함수 안에 권한 확인이나 nonce 검증이 하나도 없는 `wp_ajax_` 핸들러를 찾는다. 나중에 WP Easy Pay에서 제보한 문제도 `wp_ajax_nopriv_` 등록과 nonce 누락이 겹친 곳이었다.

```yaml
- id: wp-ajax-no-auth-check
  patterns:
    - pattern: add_action('wp_ajax_$X', $FUNC)
    - pattern-not-inside: |
        function $FUNC(...) { ... current_user_can(...); ... }
    - pattern-not-inside: |
        function $FUNC(...) { ... check_admin_referer(...); ... }
    - pattern-not-inside: |
        function $FUNC(...) { ... wp_verify_nonce(...); ... }
```

전체 yml과 실행 결과 화면은 네이버 글에 있다.
