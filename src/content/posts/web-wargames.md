---
title: "웹 워게임 풀이: SSTI, DOM Clobbering, 인증 우회, JSP"
date: 2026-07-31
category: ctf
tags: [web, ssti, dom-clobbering, idor, sqli, path-traversal]
summary: 웹 워게임 문제 다섯 개의 취약점 분석, 페이로드, 대응 방안.
links:
  - label: "네이버 블로그: 워게임 write up (SSTI)"
    href: https://blog.naver.com/suj050611/224357662181
  - label: "네이버 블로그: 워게임 write up (DOM Clobbering, 은행 인증우회)"
    href: https://blog.naver.com/suj050611/224364173020
  - label: "네이버 블로그: 워게임 write up (JSP SQLi, Path Traversal)"
    href: https://blog.naver.com/suj050611/224364174398
  - label: "문제 소스: DOM Clobbering"
    href: https://github.com/JaewookYou/arang-edu-challs-collection/tree/main/challenges/client/domclobbering
  - label: "문제 소스: auth-bypass-basic"
    href: https://github.com/JaewookYou/whs1-ctf2-authbypass-chall/tree/main/auth-bypass-basic
---

2026년 7월에 푼 웹 워게임 문제들이다. 문제 서버가 아직 열려 있어서 플래그는 적지 않았다.

## SSTI

```python
@app.errorhandler(404)
def Error404(e):
    template = '''
    <div class="center"><h1>Page Not Found.</h1><h3>%s</h3></div>
    ''' % (request.path)
    return render_template_string(template), 404
```

`request.path`를 파이썬 `%s`로 템플릿 문자열에 끼워 넣고 렌더링하기 때문에, URL 경로에 `{{ 7*7 }}`을 넣으면 Jinja2가 이걸 템플릿 코드로 실행한다. Jinja2는 `{{ }}` 안의 파이썬 표현식을 평가한다.

`{{ ''.__class__.__mro__[1].__subclasses__() }}`로 `object`의 서브클래스 목록을 확인했다. 결과가 너무 길어서 플래그를 읽는 페이로드는 curl로 보냈다.

템플릿은 고정해 두고 값은 변수로 넘기면, 값 안에 `{{ }}`가 있어도 문자열로만 출력된다.

```python
return render_template_string('<h3>{{ path }}</h3>', path=request.path)
```

## DOM Clobbering

```js
window.onload = () => {
  if (!window.CLOB) { CLOB = { isAdmin: false }; }
  if (CLOB.isAdmin) { eval(new URLSearchParams(location.search).get("c")); }
};
```

`c` 파라미터를 PHP는 `waf()`를 거쳐 본문에 `echo`하고, JS는 같은 파라미터를 다시 읽어 `eval`한다. 처음엔 WAF를 통과하는 HTML이면서 따옴표 없이도 JS로 동작하는 문자열이 필요하다고 생각했다.

그런데 중복된 파라미터가 있으면 PHP `$_GET`은 마지막 값을, JS `URLSearchParams.get()`은 첫 번째 값을 쓴다. `?c=<JS>&c=<HTML>`로 보내면 두 값을 따로 쓸 수 있다.

- PHP는 두 번째 값 `<form id=CLOB><input id=isAdmin>`을 출력한다. WAF를 통과하고, `CLOB.isAdmin`이 input 엘리먼트를 가리키면서 참이 된다.
- JS는 WAF를 거치지 않은 첫 번째 값을 `eval`한다. 이 코드로 플래그가 든 div를 읽어 webhook으로 보냈다.

report 페이지로 봇이 이 주소를 방문하게 하고 결과는 OOB로 받았다.

막으려면 서버와 클라이언트의 중복 파라미터 처리 규칙을 먼저 맞춰야 한다. 사용자 HTML에서는 `id`와 `name`을 제거하고(DOMPurify의 `SANITIZE_DOM`), 중요한 전역 객체는 `Object.freeze`나 모듈 스코프로 감싸면 된다.

## 은행 인증 우회 (IDOR)

```python
@app.route("/register_simplepass", methods=["GET","POST"])
def register_simplepass():
    ...  # 세션의 2factor_success 확인
    userid = flask.request.form["userid"]   # 세션이 아닌 폼 값
    query = "update users set simplepass=%s, simplepass_key=%s where userid=%s"
```

2차 인증 통과 여부는 내 세션으로 확인하는데, 간편비밀번호를 등록할 계정은 폼의 `userid`로 정한다.

1. 내 계정으로 가입, 로그인
2. 내 번호로 OTP를 받아 SMS 인증 통과
3. `/register_simplepass`에 `userid=admin`을 넣어 admin 간편비밀번호를 내가 아는 값으로 변경
4. 응답에 있는 `simplepass_key`로 admin 로그인
5. 처음부터 잔액이 큰 admin 계정으로 `/getflag` 조건 충족

대상 계정은 서버 세션에서 가져와야 하고, 2FA도 지금 작업하려는 계정에 대해 인증했는지를 확인해야 한다.

## JSP SQL Injection

```java
String q = "SELECT userid FROM jsp_users WHERE userid='" + uid + "' AND userpw='" + upw + "'";
```

PHP, Flask 버전과 같은 SQLi를 JDBC `Statement`로 옮긴 문제다. `userid=admin'-- -`를 넣으면 비밀번호 조건이 주석 처리된다. `PreparedStatement`와 `setString`을 쓰면 막힌다.

## JSP Path Traversal

```java
File target = new File(application.getRealPath("/files/"), request.getParameter("file"));
```

경로 검증이 없어서 `?file=../WEB-INF/flag.txt`로 웹에서 직접 접근할 수 없는 `WEB-INF` 안의 파일을 읽을 수 있다. `getCanonicalPath()`로 정규화해서 기준 디렉터리 아래인지 확인하거나, 파일 경로 대신 ID로 매핑하면 막을 수 있다.
