---
title: "XSS, SQL Injection 재현과 방어 실습"
date: 2025-10-29
category: docs
tags: [xss, sqli, flask, php, mysql]
summary: Flask 방명록의 XSS, PHP 로그인의 SQL Injection을 재현하고 고쳤다.
repo: https://github.com/mallangmollangquokka/web-security-lab
links:
  - label: "네이버 블로그: Flask Guestbook 구현 - XSS 취약점 분석, 실습"
    href: https://blog.naver.com/suj050611/224019273050
  - label: "네이버 블로그: Login Project - SQL Injection 취약점 분석, 실습"
    href: https://blog.naver.com/suj050611/224058249639
---

보안 공부를 시작하고 처음 만든 실습이다. 요즘 서비스는 이런 기본 취약점을 다 막아 두었기 때문에, 취약한 코드를 일부러 만들어 공격해 보고 나서 고쳤다. 실습은 모두 로컬에서만 했다.

| 실습 | 기간 | 스택 | 취약점 | 방어 |
|---|---|---|---|---|
| flask-xss-lab | 2025년 9월 | Python, Flask, Jinja2, SQLite | Reflected / Stored XSS | 기본 이스케이프 유지, `safe` 필터 금지 |
| php-login-sqli | 2025.10.02 ~ 10.26 | XAMPP(Apache, PHP 8, MySQL 8) | 로그인 우회 SQLi | Prepared Statement |

## Flask 방명록의 XSS

Flask는 처음 써 봐서 2주 정도 공부하고 시작했다. 방명록에는 글 작성(POST), 목록 조회, 키워드 검색(GET) 기능을 넣었다.

- Reflected XSS: 요청으로 보낸 값이 저장되지 않고 응답 HTML에 반영돼 바로 실행되는 취약점. 검색어 `q`를 템플릿에서 `{{ q|safe }}`로 출력하니 바로 실행됐다.
- Stored XSS: DB에 저장된 스크립트가 다른 사람이 글을 볼 때 실행되는 취약점. 본문을 `{{ m.body|safe }}`로 출력하니 실행됐다.

![Stored XSS 실행 화면](/images/posts/xss-stored.png)
*방명록에 저장된 스크립트가 실행된 화면*

Jinja2는 기본으로 이스케이프를 하는데 `|safe`를 붙이면 그게 꺼지기 때문에, `|safe`를 지우는 게 방어다. 서식이 꼭 필요하면 화이트리스트나 마크다운 렌더러를 쓰면 된다. 그 밖에 `SECRET_KEY`는 환경변수로 빼고 `debug=True`는 개발할 때만 켜도록 정리했다.

## PHP 로그인의 SQL Injection

추석 연휴가 길어서 PHP와 MySQL로 로그인 페이지를 만들어 봤다. 작은 프로젝트 세 개를 이어 붙인 구조다.

```
form.html     ──► process.php        GET/POST 값이 서버에 도착하는 방식 확인
db_test.php   ──► MySQL              PHP와 DB 연결, SELECT 확인
login.html    ──► login_process.php ──► MySQL   실제 로그인
```

입력 흐름과 DB 연결을 따로 확인해 두니 에러가 어디서 나는지 훨씬 빨리 찾을 수 있었다.

문자열을 이어 붙여 쿼리를 만들면 아이디 칸에 `Shinquokka' -- `(뒤에 공백 한 칸)만 넣어도 쿼리가 이렇게 바뀐다.

```sql
SELECT * FROM users WHERE username = 'Shinquokka' -- ' AND password='...'
```

![SQL Injection 로그인 우회](/images/posts/sqli-login-bypass.png)
*비밀번호 조건이 주석 처리되어 로그인에 성공한 화면*

MySQL 주석 `-- `는 뒤에 공백이 있어야 주석으로 인정돼서, 공백까지 넣으면 비밀번호 조건이 통째로 주석이 된다. 고친 코드는 쿼리와 값을 분리한다.

```php
$stmt = $conn->prepare("SELECT * FROM users WHERE username = ? AND password = ?");
$stmt->bind_param('ss', $username, $password);
$stmt->execute();
```

이렇게 하면 `' OR 1=1 --`를 넣어도 SQL 문법이 되지 않고 값으로만 처리된다.

연습용 `process.php`는 `$_GET['username']`을 이스케이프 없이 `echo`하고 있어서 여기서도 XSS가 났다. 출력할 때 `htmlspecialchars($v, ENT_QUOTES, 'UTF-8')`로 감싸면 브라우저가 코드로 실행하지 않고 글자로 보여 준다.

## 느낀 점

Prepared Statement와 출력할 때 `htmlspecialchars()`를 꼭 써야 한다는 걸 배웠다. Flask와 SQLite로 같은 시나리오를 해 봤을 때도 그렇고, 스택이 달라도 보안 취약점은 늘 비슷한 곳에서 생기는 것 같다.
