---
title: "WordPress 플러그인 취약점 분석과 Patchstack 제보"
date: 2026-04-01
category: bugbounty
tags: [wordpress, php, bac, xss, sqli, patchstack, semgrep]
summary: File Manager, Quick Contact Form, Helpful, WP Easy Pay 분석 기록. WP Easy Pay의 BAC를 제보했고 reject됐다.
links:
  - label: "네이버 블로그: case study BAC (File Manager 6.8.5)"
    href: https://blog.naver.com/suj050611/224141684520
  - label: "네이버 블로그: 취약점 1 - XSS (Quick Contact Form)"
    href: https://blog.naver.com/suj050611/224148278411
  - label: "네이버 블로그: 취약점 분석 방법론 세워보기"
    href: https://blog.naver.com/suj050611/224165443001
  - label: "네이버 블로그: 취약점 2 - SQL injection (Helpful)"
    href: https://blog.naver.com/suj050611/224171614818
  - label: "네이버 블로그: 취약점 제보 - BAC (WP Easy Pay)"
    href: https://blog.naver.com/suj050611/224237272183
---

2026년 1월부터 3월까지 WordPress 플러그인 네 개를 화이트박스로 분석했고, 그중 하나를 Patchstack에 제보했다. 순서대로 정리했고, 스크린샷과 전체 코드는 위 네이버 글에 있다.

## 0. 알려진 취약점 먼저 읽기

새 취약점을 찾기 전에 RCE와 BAC가 같이 있는 File Manager 6.8.5를 먼저 열어 봤다.

WordPress에서 JS가 PHP를 부를 때는 `/wp-admin/admin-ajax.php` 하나만 쓰고, 훅은 두 종류가 있다.

| 훅 | 호출 가능한 사람 |
|---|---|
| `wp_ajax_액션명` | 로그인한 사용자 |
| `wp_ajax_nopriv_액션명` | 비로그인 사용자도 |

File Manager는 `add_action()`을 쓰지 않고 라우터로 한 번에 등록하고 있었다.

```php
// vendor/bitapps/wp-kit/src/Http/Router/AjaxRouter.php:44, 46
Hooks::addAction('wp_ajax_' . $action, [$route, 'handleRequest']);
Hooks::addAction('wp_ajax_nopriv_' . $action, [$route, 'handleRequest']);
```

이렇게 짜여 있으면 어떤 함수가 실행되는지 겉으로 안 보이고, nopriv 여부도 라우터 안에서 정해져서 라우트 정의까지 따라가야 외부 접근이 되는지 알 수 있다. 따라가 보니 이런 코드가 있었다.

```php
// backend/hooks/ajax.php:10, 13
Route::match(['get', 'post'], 'connector', [FileManagerController::class, 'connector'])
Route::noAuth()
```

`Route::noAuth()`는 nopriv를 허용한다는 뜻이라 파일 조작을 맡는 `connector()`를 누구나 부를 수 있다. API 라우트 쪽은 `middleware('cap:bitapps_fm_can_access_logs')`로 권한을 확인하고 있어서, 한 플러그인 안에서도 경로마다 권한 검사가 다를 수 있다는 걸 이때 봤다.

## 1. 플러그인 고르기

기준은 세 가지였다.

- 폼, 설문, 팝업처럼 DB에 쿼리를 보내는 기능
- 뜸한 업데이트 (보안 패치가 늦을 가능성)
- 다운로드 수 500 ~ 30,000

이 기준으로 User Feedback, Quick Contact Form, Helpful을 골랐고, 무료 Semgrep을 한 번 돌려 본 뒤 시작했다.

## 2. Quick Contact Form: 코드는 취약한데 PoC 실패

Semgrep이 `messages.php`의 `echo $dashboard;`가 문제라고 알려 줬는데, 그 앞에서 `$dashboard`를 만드는 코드는 이랬다.

```php
$dashboard .= '<input type="text" name="sendtoemail" value="'.$sendtoemail.'">';
$dashboard .= '<input ... onclick="return window.confirm(\'Are you sure ... '.$title.'?\');">';
```

POST로 받은 값이 `esc_attr()` 없이 HTML 속성에 들어가고 `$title`도 마찬가지라, 사용자 입력이 섞인 HTML을 이스케이프 없이 출력하는 구조였다.

막상 페이로드를 넣어 보니 하나도 통하지 않았다.

| 공격 대상 | 시도한 페이로드 | 결과 |
|---|---|---|
| Your Name | `<script>`, `<h1>` | `strip_tags()`가 태그를 지움 |
| Email | `admin@test.com%0d%0aBcc:...` | 줄바꿈 문자가 걸러짐 |
| Message | `" onmouseover="alert(1)` | 역슬래시가 자동으로 붙음 |
| Message | `<img src=x onerror=...>` | 출력할 때 빈칸이 됨 |
| 폼 전체 | F12로 `required`, `maxlength`, `type="email"` 제거 | 클라이언트 제약만 풀리고 서버 필터는 그대로 |

입력 단계에서 `strip_tags`와 `stripslashes`가 거의 다 걸러 내고 있어서 PoC는 포기했다. 그래도 출력 쪽에 `esc_*`가 하나도 없어서 입력 필터가 뚫리면 바로 터지는 구조다. 고친 코드는 따로 정리해 뒀다.

```php
$dashboard .= '<input type="text" name="sendtoemail" value="' . esc_attr($sendtoemail) . '">';
$dashboard .= '<input ... onclick="return window.confirm(\'' . esc_js($title) . '\');">';
```

PoC가 없으면 제보해도 의미가 없을 것 같아서 이 건은 제보하지 않았다.

## 3. 방법론 세우기

무작정 찾다가 시간을 많이 써서, 다음 분석부터 따를 순서를 정했다.

> 정보수집 → 공격면 식별 → 입력점 분석 → 로직 분석 → 취약점 가설 → 검증(PoC) → 영향도 평가

원칙도 몇 개 적어 뒀다.

- 기능보다 권한이 나뉘는 지점 먼저 보기
- 툴 결과는 증거가 아닌 힌트로만 쓰기
- 상태 변경과 권한 판단이 겹치는 곳을 고위험으로 보기
- 입력값이 DB, HTML, 메일, 파일 중 어디로 가는지, 필터링이 클라이언트와 서버 중 어디서 일어나는지 확인하기

## 4. Helpful: `prepare()` 밖에서 붙는 변수

이 순서대로 Helpful을 봤다. 먼저 `$_GET`, `$_POST`가 쓰인 입력점을 찾았다.

```php
$post_search_input = isset($_GET['s']) ? sanitize_text_field(wp_unslash($_GET['s'])) : null;
$action = isset($_GET['action']) ? sanitize_key($_GET['action']) : 'list';
```

다음은 `$wpdb`를 쓰는 곳이다.

```php
$results = $wpdb->get_results(
  "SELECT * FROM {$wpdb->prefix}daexthefu_$db_table $filter ORDER BY $db_primary_key DESC $query_limit",
  ARRAY_A
);
```

`ORDER BY` 뒤의 `$db_primary_key`와 테이블 이름이 `prepare()` 없이 들어간다. `prepare()`를 쓴 곳도 있었지만, `prepare()`는 `%d`, `%s` 자리에 들어가는 값만 보호한다. 쿼리 문자열에 이어 붙인 변수는 믿을 수 있는 텍스트로 보고 그대로 합친다.

입력 필터 때문에 PoC는 안 될 것 같았는데, 패킷이 오가는 걸 보고 싶어서 시도는 해 봤다.

- `%) OR (SELECT 1 FROM (SELECT(SLEEP(10)))a) OR (1=1`를 넣었더니 `sanitize_text_field`가 괄호와 따옴표를 처리해서 응답이 2초 만에 왔다.
- 콘솔에서 `fetch`로 REST API에 보내자 403이 났는데 nonce가 없어서였다. 콘솔에서 nonce를 찾아 다시 보냈지만 문법이 맞지 않아 실행은 안 됐다.

실패했지만 배운 건 있었다. 403이 나면 nonce를 먼저 의심해야 하고, `register_rest_route`나 `/wp-json/`, JSON 응답이 보이면 API 방식이다. `docker logs -f`로 로그를 보면 입력이 GET인지 POST인지, 어떤 이름으로 넘어가는지, 상태 코드가 뭔지 한눈에 보이는데, 500이 찍히는 곳을 더 파 보면 된다.

자주 쓰는 SQLi 페이로드는 서버 쿼리 구조별로 표를 만들어 네이버 글에 올려 뒀다.

## 5. Semgrep 룰 작성

무료 룰은 너무 적게 잡아서 필터에 덜 걸리는 유형을 잡는 룰 10개를 새로 썼다. 내용은 [Semgrep 커스텀 룰 튜닝](/posts/semgrep-custom-rules/)에 있다.

## 6. WP Easy Pay: 비로그인 카드 삭제 요청

2026년 1월 20일부터 2월 말까지 결제 플러그인 [WP Easy Pay](https://wordpress.org/plugins/wp-easy-pay/)를 봤다.

저장된 카드 목록을 그리는 `views/frontend/saved-cards.php`를 보면 카드 ID와 고객 ID가 `onclick` 인자로 HTML에 노출된다.

```php
echo "<span class='removeicon' onclick=wpep_delete_cof('"
     . esc_html($card['card_customer_id']) . "','"
     . esc_html($cof_changed) . "','" ...
```

삭제 요청을 만드는 JS(`assets/frontend/js/wpep_paymentform.js:2571-2588`)에는 nonce가 없다. 이 액션은 `wp_ajax_nopriv_wpep_delete_cof`로 등록돼 있어서 비로그인 사용자도 부를 수 있다.

```js
var data = {
  'action': 'wpep_delete_cof',
  'customer_id': customer_id,
  'card_on_file': card_on_file,
  'current_form_id': current_form_id
  // wp_global_nonce 없음
};
```

### 첫 번째 PoC: 계정 두 개로 재현

계정 A에서 계정 B의 `customer_id`를 넣어 B의 카드를 지우려고 했는데, 카드를 만드는 단계에서 막혔다.

- Square OAuth 리다이렉트가 `localhost:8080`으로 박혀 있었고 `Undefined variable $wpep_sandbox`, `headers already sent` 경고가 쏟아졌다. 설정값과 리다이렉트 목적지를 검증하지 않는다는 뜻이다.
- 결제 폼은 HTTPS가 아니면 프론트엔드에서 막혔다.
- ngrok으로 HTTPS를 붙이려고 사이트 주소를 바꾸다가 리다이렉트 루프에 빠져서 WordPress에 아예 못 들어가게 됐고, Docker 컨테이너 안에서 설정 파일을 고쳐 겨우 풀었다.

### 두 번째 PoC: 비로그인으로 요청 보내기

카드를 만들 수가 없어서, 로그인하지 않은 상태로 임의의 값을 넣어 요청을 보내 봤다.

```powershell
curl.exe -X POST "http://localhost:8080/wp-admin/admin-ajax.php" `
  -H "Content-Type: application/x-www-form-urlencoded" `
  -d "action=wpep_delete_cof&customer_id=TEST123&card_on_file=doc:TESTCARD&current_form_id=1"
```

![Square API 인증 오류 응답](/images/posts/wpep-square-error.png)
*비로그인 요청에 대한 Square API의 오류 응답*

돌아온 에러는 WordPress가 낸 게 아니라 Square API가 낸 것이었다. 보안 설계가 제대로 돼 있었다면 WordPress 단계에서 nonce 오류나 unauthorized로 끊겼어야 한다. 흐름을 정리하면 이렇다.

```
비로그인 요청
  → wp_ajax_nopriv_wpep_delete_cof
  → wpep_delete_cof() 진입
  → 사용자/소유권 검증 없음
  → deleteCustomerCard() 호출
  → Square가 인증 실패로 거절
```

인증도 소유권 검증도 없이 카드 삭제 API 호출까지 간다는 걸 근거로 Patchstack에 제보했다.

## 결과: reject

Patchstack은 설치 수 1,000 이상, 심각도 7.0 이상인 건만 받는다. 이 플러그인은 설치 수가 그보다 적었고 심각도도 medium 정도로 평가돼서 거절됐다. 좀 허무하고 억울했지만 Patchstack 기준으로는 약한 건이었다. 다음에는 accept될 만한 건을 찾아보려고 한다.

![Patchstack 거절 메일](/images/posts/wpep-patchstack-reject.png)
*Patchstack 거절 결과*

처음 Quick Contact Form을 볼 때는 코드를 덜 읽고 들어가서 오히려 더 헤맸는데, 방법론을 정해 두고 화이트박스로 보니 훨씬 빨랐다.
