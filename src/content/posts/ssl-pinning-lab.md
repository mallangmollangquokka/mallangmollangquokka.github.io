---
title: "SSL Pinning 구현과 Frida 우회"
date: 2026-05-13
category: dev
tags: [android, ssl-pinning, frida, burp-suite, openssl, mitm]
summary: HTTPS 서버, 인증서, Pinning 앱을 만들고 Frida와 Burp Suite로 우회했다.
links:
  - label: "네이버 블로그: SSLPinningTest 1 (구글, 학교 서버로 시도)"
    href: https://blog.naver.com/suj050611/224109608606
  - label: "네이버 블로그: SSLPinningTest 2 (서버 구축, 인증서 발급, Pinning 구현)"
    href: https://blog.naver.com/suj050611/224277261918
  - label: "네이버 블로그: SSL PinningTest 3 (Frida + Burp Suite MITM)"
    href: https://blog.naver.com/suj050611/224283570026
---

사이버보안개론 수업에서 HTTPS가 공개 CA를 믿는다는 전제로 동작해서, 공격자가 가짜 CA 인증서를 기기에 설치하면 앱이 가짜 서버를 진짜로 믿게 된다는 걸 배웠다. 이걸 막는 방법이 SSL Pinning인데, 앱 안에 서버 공개키 해시(pin)를 넣어 두고 받은 인증서가 이 값과 다르면 연결을 끊는다.

Pinning이 실제로 막히는지 확인하고 다시 우회해 보는 게 목표였다. 2025년 11월 30일에 시작해서 2026년 5월 11일에 끝났다. 생각보다 오래 걸렸다.

## 1단계: 실제 서버로 시도

Android Studio 에뮬레이터에 Java로 앱을 만들고, 구글 인증서의 공개키를 SHA-256으로 해시해 Base64로 바꾼 값을 `network_security_config.xml`에 넣었다.

```xml
<domain-config>
  <domain includeSubdomains="true">ewha.ac.kr</domain>
  <pin-set expiration="2027-12-31">
    <pin digest="SHA-256">...</pin>
  </pin-set>
</domain-config>
```

구글, 네이버, 학교 서버 모두 실패했다. pin을 빼고 학교 서버에 붙였을 때는 네트워크 에러만 남아서 pin 불일치가 원인이라고 봤다. 큰 서비스는 인증서 체인이 복잡하고 자주 바뀌어서 이런 실험에 맞지 않았다. 인증서가 바뀔 때마다 앱도 업데이트해야 한다는 Pinning의 운영 부담도 이때 알았다.

pin 값을 내가 정하려면 서버를 먼저 만들어야 했다.

## 2단계: 서버, 인증서, 앱 구현

| 구성 | 도구 |
|---|---|
| 서버 | VS Code, Node.js `https` 모듈, 포트 8443 |
| 인증서 | OpenSSL 자체 서명 |
| 클라이언트 | Android Studio, Java |

에뮬레이터에서 호스트 PC 주소는 `10.0.2.2`인데, Android가 CN보다 SAN을 먼저 보기 때문에 이 IP를 인증서 CN과 SAN 양쪽에 넣었다.

pin 값은 OpenSSL로 뽑았다.

```bash
openssl x509 -in cert.pem -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64
```

### 막혔던 곳

- Node.js 서버에 문제가 많아 Python `http.server`와 `ssl`로 다시 만들었는데, Windows OpenSSL DLL 경로 문제까지 겹쳐서 Node.js로 돌아왔다.
- 에뮬레이터에서 같은 에러가 계속 났다. Logcat을 보다가 `Failed to connect`는 서버가 꺼져 있을 때, `Trust anchor not found`는 신뢰 설정 문제일 때 나온다는 걸 알게 됐다.
- 원인은 세 가지였다.
  1. `trust-anchors`가 `base-config`에만 있어서 `domain-config` 안으로 이동
  2. 서버 `cert.pem`과 다른 `res/raw/cert`를 같은 파일로 교체
  3. 웹사이트에서 Hex를 Base64로 손으로 바꾼 잘못된 pin 값을 OpenSSL로 다시 뽑은 값으로 교체
- 네트워크 통신은 메인 스레드 대신 별도 스레드에서 돌게 고쳤다.

이렇게 고치자 서버 공개키 해시가 앱의 pin과 일치하면서 `https://10.0.2.2:8443` 연결에 성공했다.

## 3단계: Frida로 Pinning 우회

`앱 → Burp Suite(복호화) → 서버`로 트래픽을 보는 게 목표였다. Burp CA를 기기에 설치하면 CA 단계는 통과하지만, Pinning은 pin 값을 따로 확인하기 때문에 여전히 막힌다. 이 검증을 Frida로 앱 실행 중에 끄는 방식이다. 메모리에 올라간 검증 코드를 바꾸는 방식이라 root 권한이 필요하다.

```powershell
# Burp CA: DER → PEM 변환 후 사용자 인증서 저장소에 넣기 (/system이 read-only라서)
certutil -encode CA.crt burp.pem
adb push burp.pem /data/local/tmp/9a5ba575.0
adb shell "cp /data/local/tmp/9a5ba575.0 /data/misc/user/0/cacerts-added/"

# 에뮬레이터 프록시를 Burp로
adb shell "settings put global http_proxy 10.0.2.2:8080"

# frida-server 실행
adb push frida-server-17.9.7-android-x86_64 /data/local/tmp/frida-server
adb shell "chmod 755 /data/local/tmp/frida-server"
adb shell "/data/local/tmp/frida-server &"

# 공개 우회 스크립트 적용
frida --codeshare pcipolloni/universal-android-ssl-pinning-bypass-with-frida -U ...
```

![Logcat의 연결 실패 로그](/images/posts/ssl-pinning-blocked.png)
*우회 전: Pinning이 Burp 인증서를 거부해 연결 실패*

`-f`로 앱을 띄우면서 붙이면 에러가 나서, 앱을 먼저 실행해 두고 붙였다. 그러자 Burp HTTP History에 `10.0.2.2:8443`으로 가는 GET 요청이 200으로 잡혔다. 우회 전에는 아무것도 안 잡혔으니 우회에 성공한 것이다.

![Burp HTTP History](/images/posts/ssl-pinning-burp-history.png)
*우회 후: 10.0.2.2:8443 요청이 Burp에 잡힌 화면*

### 에뮬레이터 선택

| 시도 | 결과 |
|---|---|
| API 36.1 Google Play | `su` 없음, frida-server 실행 시 SELinux 에러 |
| API 36.1 + rootAVD(Magisk) | Cold Boot 후 15분 넘게 부팅 안 됨, C 드라이브 7GB 남음, 메모리 85% |
| API 34 Google APIs | Android Studio가 `Not in GZIP format` 에러를 내며 이미지 인식 실패 |
| API 33 Google APIs | `adb root`만으로 root 획득, 성공 |

빌드할 때 `compileSdk`는 34 이상, `targetSdk`는 33으로 맞춰야 API 33 에뮬레이터에서 실행됐다.

## 느낀 점

Frida가 앱을 수정하거나 다시 컴파일하지 않고도 실행 중에 검증 로직을 꺼 버리는 게 신기했다. 코드에서 보안을 잘 짜 놔도 root 환경에서는 무력화될 수 있다는 걸 배웠다. HTTPS만으로는 MITM을 막기 부족하고 Pinning도 완전하지 않아서, 보안은 여러 겹으로 쌓아야 한다.
