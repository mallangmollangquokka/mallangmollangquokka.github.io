---
title: "필터 우회 인코딩 정리와 MongoDB 정규식 워게임 풀이"
date: 2026-05-07
category: ctf
tags: [web, nosql, mongodb, regex, filter-bypass, dreamhack]
summary: 필터와 디코딩 순서에 따라 통하는 인코딩이 다르다는 정리, 그리고 그걸로 푼 MongoDB 문제.
links:
  - label: "네이버 블로그: 워게임 write up (MongoDB 정규식)"
    href: https://blog.naver.com/suj050611/224277208556
  - label: "네이버 블로그: 웹해킹 - 이스케이프 방법 정리"
    href: https://blog.naver.com/suj050611/224277222155
---

Dreamhack의 MongoDB 문제를 풀다가 이스케이프 개념이 잘 안 잡혀 있어서 한참 헤맸고, 다 풀고 나서 이스케이프 방법을 따로 정리했다.

## 문제

```js
// flag is in db, {'uid': 'admin', 'upw': 'DH{32alphanumeric}'}
const BAN = ['admin', 'dh', 'admi'];
filter = function(data){
  const dump = JSON.stringify(data).toLowerCase();
  ...
}
db.collection('user').findOne({ 'uid': uid, 'upw': upw }, ...)
```

쿼리스트링을 그대로 `findOne`에 넣기 때문에 `uid[$regex]=...` 같은 MongoDB 연산자를 쓸 수 있다. 대신 쿼리 전체를 소문자 JSON으로 바꿔서 `admin`, `dh`, `admi`가 들어 있으면 막는다.

### 막혔던 것

- 처음에는 `uid[$regex]=^adm`을 썼는데, `admin` 문자열이 없어서 필터는 통과했다. 그런데 이건 `adm`으로 시작하는 유저를 전부 찾는 거라 우연히 맞은 것이었고, `upw`를 같이 맞추려 하자 `dh` 필터에 걸렸다.
- `DH`를 빼고 `{`부터 맞추려고 `%7B`를 넣었는데 계속 `undefined`가 나왔다. MongoDB에는 `{`가 아니라 `%7b`라는 문자열이 도착하고 있었다.
- Python으로 짠 브루트포스도 처음엔 안 됐다. 같은 연산자를 브라우저 주소창에 넣으면 동작해서 여기서 시간을 많이 썼다.

### 풀이

정규식 헥스 이스케이프로 풀었다. `\x61`은 `a`, `\x7b`는 `{`를 뜻한다. 필터는 이걸 `\x61`이라는 글자로만 봐서 `admin`도 `dh`도 찾지 못하지만, MongoDB 정규식 엔진은 원래 문자로 해석한다. 이 차이를 이용해 한 글자씩 브루트포스했다.

## 이스케이프와 인코딩 정리

필터가 디코딩 전에 검사하는지, 디코딩 후에 검사하는지에 따라 통하는 방법이 다르다.

| 방법 | 예 (`a`) | 통하는 조건 |
|---|---|---|
| URL 인코딩 | `%61` | 필터 → 디코딩 순서. 디코딩 → 필터 순서면 필터가 결국 `admin`을 보게 됨 |
| 이중 URL 인코딩 | `%2561` | 서버가 두 번 디코딩할 때 (앞단에 프록시나 WAF, 웹서버 뒤에 앱서버가 있는 구조) |
| 정규식 헥스 | `\x61` | 정규식 엔진이 있는 곳 (MongoDB, MySQL, Java, Python `re`) |
| 유니코드 이스케이프 | `a` | JS 엔진이 해석하는 맥락에서만 |
| HTML 엔티티 | `&#97;`, `&#x61;` | 브라우저가 렌더링할 때 디코딩. XSS에서 자주 씀 |
| Base64 | `YWRtaW4=` | 디코딩 → 필터 순서 |
| 대소문자 혼용 | `AdMiN` | 필터가 `toLowerCase()`를 안 쓸 때 |
| 널바이트 | `admi\x00n` | 널바이트를 문자열 끝으로 보는 언어가 섞여 있을 때 |
| 유니코드 정규화 | `ａｄｍｉｎ` (전각) | 서버가 정규화하면서 `a`로 바꿀 때 |

정규식 헥스, 유니코드, 8진수 이스케이프는 필터도 서버도 못 읽고 DB나 정규식 엔진만 해석하는 형태라서, 필터 위치와 상관없이 통하는 경우가 많다. 이번 문제도 그랬다.
